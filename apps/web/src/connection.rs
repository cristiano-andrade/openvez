//! Product-independent pairing, receipts and the most recent shared turn.
use leptos::prelude::*;
use openvez_core::session::{Action, Adapter, Delivery, Frame, Role};
use serde::Deserialize;
use serde_json::json;
use wasm_bindgen::prelude::*;

#[wasm_bindgen(module = "/src/connection.js")]
extern "C" {
    #[wasm_bindgen(js_name = watchConnection)]
    fn watch_connection(callback: JsValue);
    fn connect(command: &str);
    fn send(command: &str);
    fn leave();
    pub fn scan(decode: JsValue);
    #[wasm_bindgen(js_name = stopCamera)]
    pub fn stop_camera();
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
enum Notice {
    Invite {
        code: String,
    },
    Consent {
        peer: String,
    },
    Waiting,
    Connected {
        session: String,
        role: Role,
        peer: String,
        seq: u32,
    },
    Data {
        frame: Frame,
    },
    Ack {
        turn: u32,
        seq: u32,
    },
    Failed {
        turn: u32,
        seq: u32,
    },
    Offline,
    Lost,
    Invalid,
    Unavailable,
    Ended,
    Expired,
    Reset,
    Scanned {
        code: String,
    },
    CameraOff,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Stage {
    Local,
    Setup,
    Opening,
    Invite,
    Consent,
    Waiting,
    Connected,
    Offline,
    Lost,
}

#[derive(Clone)]
pub struct Shared {
    pub turn: u32,
    pub local_id: u32,
    pub request: String,
    pub reply: Option<String>,
    pub withdrawn: bool,
    pub delivery: Delivery,
}

#[derive(Clone, Copy)]
pub struct Connection {
    pub stage: RwSignal<Stage>,
    pub role: RwSignal<Role>,
    pub code: RwSignal<String>,
    pub peer: RwSignal<String>,
    pub status: RwSignal<&'static str>,
    pub scanning: RwSignal<bool>,
    pub shared: RwSignal<Option<Shared>>,
    session: StoredValue<String>,
    sent: StoredValue<u32>,
    received: StoredValue<u32>,
    product: &'static str,
    version: u16,
    authorize: fn(Role, &str, Option<&str>) -> Option<Action>,
}

impl Connection {
    pub fn watch<A: Adapter>() -> Self {
        let link = Self {
            stage: RwSignal::new(Stage::Local),
            role: RwSignal::new(Role::Initiator),
            code: RwSignal::new(String::new()),
            peer: RwSignal::new(String::new()),
            status: RwSignal::new(""),
            scanning: RwSignal::new(false),
            shared: RwSignal::new(None),
            session: StoredValue::new(String::new()),
            sent: StoredValue::new(0),
            received: StoredValue::new(0),
            product: A::PRODUCT,
            version: A::VERSION,
            authorize: A::authorize,
        };
        let report = Closure::<dyn Fn(String)>::new(move |data: String| {
            if let Ok(notice) = serde_json::from_str(&data) {
                link.receive(notice)
            }
        });
        watch_connection(report.into_js_value());
        link
    }

    pub fn start(self, name: &str, create: bool) {
        let name = name.trim();
        if name.is_empty()
            || name.chars().count() > 24
            || !name
                .chars()
                .all(|c| c.is_alphanumeric() || matches!(c, ' ' | '-' | '.'))
        {
            self.status.set("bad_name");
            return;
        }
        let mut request = json!({"product":self.product,"version":self.version,"name":name});
        if create {
            request["op"] = "invite".into();
            self.role.set(Role::Initiator);
        } else {
            let code = self
                .code
                .get_untracked()
                .replace([' ', '-'], "")
                .to_ascii_uppercase();
            if !valid_code(&code) {
                self.status.set("bad_code");
                return;
            }
            request["op"] = "join".into();
            request["code"] = code.into();
            self.role.set(Role::Partner);
        }
        self.open(&request.to_string());
    }

    fn open(self, request: &str) {
        stop_camera();
        self.scanning.set(false);
        self.stage.set(Stage::Opening);
        self.code.set(String::new());
        self.status.set("connecting");
        connect(request);
    }

    pub fn resume(self) {
        self.open("");
    }

    pub fn accept(self) {
        send(r#"{"op":"accept"}"#);
    }

    pub fn end(self, reason: &'static str) {
        leave();
        self.stage.set(Stage::Local);
        self.session.set_value(String::new());
        self.code.set(String::new());
        self.peer.set(String::new());
        self.scanning.set(false);
        self.shared.set(None);
        self.received.set_value(0);
        self.sent.set_value(0);
        self.role.set(Role::Initiator);
        self.status.set(reason);
    }

    fn receive(self, notice: Notice) {
        use Notice::*;
        let status = match notice {
            Invite { code } if valid_code(&code) => {
                self.code.set(code);
                self.stage.set(Stage::Invite);
                "invited"
            }
            Consent { peer } => {
                self.code.set(String::new());
                self.peer.set(peer);
                self.stage.set(Stage::Consent);
                "consent"
            }
            Waiting => {
                self.stage.set(Stage::Waiting);
                "waiting"
            }
            Connected {
                session,
                role,
                peer,
                seq,
            } => {
                self.session.set_value(session);
                self.sent.set_value(seq);
                self.peer.set(peer);
                self.role.set(role);
                self.stage.set(Stage::Connected);
                "connected"
            }
            Data { frame } => return self.incoming(frame),
            Ack { turn, seq } => return self.receipt(turn, seq, false),
            Failed { turn, seq } => return self.receipt(turn, seq, true),
            Offline | Lost => {
                let pending = self.shared.with_untracked(|s| {
                    s.as_ref().is_some_and(|s| s.delivery == Delivery::Pending)
                });
                self.shared.set(None);
                self.stage.set(if matches!(notice, Offline) {
                    Stage::Offline
                } else {
                    Stage::Lost
                });
                if pending { "failed_offline" } else { "lost" }
            }
            Scanned { code } if valid_code(&code) => {
                self.code.set(code);
                self.scanning.set(false);
                "scanned"
            }
            CameraOff => {
                self.scanning.set(false);
                "camera_off"
            }
            Unavailable => return self.end("host_off"),
            Ended => return self.end("ended"),
            Expired => return self.end("expired"),
            Reset => return self.end(""),
            _ => return self.end("invalid"),
        };
        self.status.set(status);
    }

    // No product event can change the local board or invoke its actions.
    fn incoming(self, f: Frame) {
        if self.stage.get_untracked() != Stage::Connected
            || f.session != self.session.get_value()
            || f.product != self.product
            || f.version != self.version
            || f.seq <= self.received.get_value()
        {
            return;
        }
        let mut shared = self.shared.get_untracked();
        let current = shared.as_mut().filter(|s| s.turn == f.turn && !s.withdrawn);
        let status = match (self.authorize)(
            self.role.get_untracked().other(),
            &f.event,
            f.value.as_deref(),
        ) {
            Some(Action::Start) if f.turn == f.seq => {
                shared = Some(Shared {
                    turn: f.turn,
                    local_id: 0,
                    request: f.value.unwrap_or_default(),
                    reply: None,
                    withdrawn: false,
                    delivery: Delivery::Delivered,
                });
                "received"
            }
            Some(Action::Reply) => {
                let Some(current) = current else { return };
                if current.delivery != Delivery::Delivered {
                    return;
                }
                current.reply = f.value;
                current.delivery = Delivery::Answered;
                "answered"
            }
            Some(Action::Withdraw) => {
                let Some(current) = current else { return };
                current.withdrawn = true;
                current.reply = None;
                current.delivery = Delivery::Superseded;
                "withdrawn"
            }
            _ => return,
        };
        self.received.set_value(f.seq);
        self.shared.set(shared);
        self.status.set(status);
        send(&json!({"op":"ack","turn":f.turn,"seq":f.seq}).to_string());
    }

    fn receipt(self, turn: u32, seq: u32, failed: bool) {
        let Some(mut current) = self.shared.get_untracked() else {
            return;
        };
        if self.sent.get_value() != seq
            || current.turn != turn
            || current.delivery != Delivery::Pending
        {
            return;
        }
        let (state, key) = if failed {
            (Delivery::Failed, "failed")
        } else if current.withdrawn {
            (Delivery::Superseded, "withdrawn")
        } else {
            (Delivery::Delivered, "delivered")
        };
        current.delivery = state;
        self.shared.set(Some(current));
        self.status.set(key);
    }

    pub fn transmit(self, event: &str, value: Option<&str>, local_id: u32) {
        if self.stage.get_untracked() != Stage::Connected {
            return;
        }
        let Some(seq) = self.sent.get_value().checked_add(1) else {
            return;
        };
        let role = self.role.get_untracked();
        let current = self.shared.get_untracked();
        let shared = match (self.authorize)(role, event, value) {
            Some(Action::Start) => {
                if current.is_some_and(|s| s.local_id == local_id && s.delivery != Delivery::Failed)
                {
                    return;
                }
                Shared {
                    turn: seq,
                    local_id,
                    request: value.unwrap_or_default().into(),
                    reply: None,
                    withdrawn: false,
                    delivery: Delivery::Pending,
                }
            }
            Some(action) => {
                let Some(mut current) = current else { return };
                if current.withdrawn || current.delivery == Delivery::Pending {
                    return;
                }
                current.withdrawn = action == Action::Withdraw;
                if !current.withdrawn
                    && current.reply.is_some()
                    && current.delivery != Delivery::Failed
                {
                    return;
                }
                current.reply = value.map(str::to_owned);
                current.delivery = Delivery::Pending;
                current
            }
            None => return,
        };
        let frame = Frame {
            product: self.product.into(),
            version: self.version,
            session: self.session.get_value(),
            event: event.into(),
            turn: shared.turn,
            value: value.map(str::to_owned),
            seq,
        };
        self.sent.set_value(seq);
        self.shared.set(Some(shared));
        self.status.set("pending");
        send(&json!({"op":"send","frame":frame}).to_string());
    }
}

pub fn valid_code(code: &str) -> bool {
    code.len() == 16
        && code
            .bytes()
            .all(|c| b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789".contains(&c))
}
