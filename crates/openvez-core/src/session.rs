//! A short-lived two-person exchange. The host authenticates the connection,
//! supplies expiry events and forwards accepted frames. No message history.

use serde::{Deserialize, Serialize};
use std::marker::PhantomData;

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    Initiator,
    Partner,
}

impl Role {
    pub fn other(self) -> Self {
        match self {
            Self::Initiator => Self::Partner,
            Self::Partner => Self::Initiator,
        }
    }
}

/// The transport binds a participant to a role. A frame cannot choose its sender.
#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Frame {
    pub session: String,
    pub product: String,
    pub version: u16,
    pub seq: u32,
    pub turn: u32,
    pub event: String,
    pub value: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Action {
    Start,
    Reply,
    Withdraw,
}

pub trait Adapter {
    const PRODUCT: &'static str;
    const VERSION: u16;

    /// Reject unknown combinations of role, event and payload.
    fn authorize(role: Role, event: &str, value: Option<&str>) -> Option<Action>;
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Phase {
    Invited,
    AwaitingConsent,
    Connected,
    Disconnected,
    Revoked,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Delivery {
    Pending,
    Delivered,
    Answered,
    Superseded,
    Failed,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rejection {
    WrongScope,
    InvalidPhase,
    Unauthorized,
    Duplicate,
    Stale,
}

/// Only sequence numbers, consent and delivery metadata survive a send.
pub struct Session<A> {
    scope: String,
    phase: Phase,
    accepted: [bool; 2],
    last: [u32; 2],
    turn: Option<u32>,
    pending: Option<(Role, u32)>,
    delivery: Option<Delivery>,
    adapter: PhantomData<A>,
}

impl<A: Adapter> Session<A> {
    pub fn invite(scope: String) -> Self {
        Self {
            scope,
            phase: Phase::Invited,
            accepted: [false; 2],
            last: [0; 2],
            turn: None,
            pending: None,
            delivery: None,
            adapter: PhantomData,
        }
    }

    pub fn phase(&self) -> Phase {
        self.phase
    }

    pub fn delivery(&self) -> Option<Delivery> {
        self.delivery
    }

    pub fn last_sequence(&self, role: Role) -> u32 {
        self.last[role as usize]
    }

    pub fn claim(&mut self) -> Result<(), Rejection> {
        if self.phase != Phase::Invited {
            return Err(Rejection::InvalidPhase);
        }
        self.phase = Phase::AwaitingConsent;
        Ok(())
    }

    /// Expiry is a host input. It can never end a connected conversation.
    pub fn expire_invite(&mut self) {
        if matches!(self.phase, Phase::Invited | Phase::AwaitingConsent) {
            self.revoke();
        }
    }

    pub fn accept(&mut self, role: Role) -> Result<(), Rejection> {
        if self.phase != Phase::AwaitingConsent {
            return Err(Rejection::InvalidPhase);
        }
        if std::mem::replace(&mut self.accepted[role as usize], true) {
            return Err(Rejection::Duplicate);
        }
        if self.accepted == [true, true] {
            self.phase = Phase::Connected;
        }
        Ok(())
    }

    pub fn send(&mut self, role: Role, frame: &Frame) -> Result<Action, Rejection> {
        if self.phase != Phase::Connected {
            return Err(Rejection::InvalidPhase);
        }
        if self.scope != frame.session || frame.product != A::PRODUCT || frame.version != A::VERSION
        {
            return Err(Rejection::WrongScope);
        }
        if frame.seq <= self.last_sequence(role) {
            return Err(Rejection::Duplicate);
        }
        let action = A::authorize(role, &frame.event, frame.value.as_deref())
            .ok_or(Rejection::Unauthorized)?;
        let current = self.turn == Some(frame.turn);
        match (role, action) {
            (Role::Initiator, Action::Start) if frame.turn == frame.seq => {
                self.turn = Some(frame.turn);
                self.delivery = Some(Delivery::Pending);
            }
            (Role::Partner, Action::Reply)
                if current && self.delivery == Some(Delivery::Delivered) =>
            {
                self.delivery = Some(Delivery::Answered);
            }
            (Role::Initiator, Action::Withdraw)
                if current && self.delivery != Some(Delivery::Superseded) =>
            {
                self.delivery = Some(Delivery::Superseded);
            }
            _ => return Err(Rejection::Stale),
        }
        self.last[role as usize] = frame.seq;
        self.pending = Some((role, frame.seq));
        Ok(action)
    }

    /// A receipt comes from the other endpoint, never from the relay itself.
    pub fn acknowledge(&mut self, recipient: Role, turn: u32, seq: u32) -> Result<(), Rejection> {
        if self.phase != Phase::Connected
            || self.turn != Some(turn)
            || self.pending != Some((recipient.other(), seq))
        {
            return Err(Rejection::Stale);
        }
        self.pending = None;
        if self.delivery == Some(Delivery::Pending) {
            self.delivery = Some(Delivery::Delivered);
        }
        Ok(())
    }

    pub fn disconnect(&mut self) {
        if self.phase == Phase::Connected {
            self.phase = Phase::Disconnected;
            self.turn = None;
            self.delivery = self.pending.take().map(|_| Delivery::Failed);
        } else {
            self.expire_invite();
        }
    }

    /// The host must authenticate both endpoints again before resuming.
    pub fn reconnect(&mut self) -> Result<(), Rejection> {
        if self.phase != Phase::Disconnected {
            return Err(Rejection::InvalidPhase);
        }
        self.phase = Phase::Connected;
        self.delivery = None;
        Ok(())
    }

    pub fn revoke(&mut self) {
        self.phase = Phase::Revoked;
        self.scope.clear();
        self.turn = None;
        self.last = [0; 2];
        self.accepted = [false; 2];
        self.delivery = None;
        self.pending = None;
    }
}
