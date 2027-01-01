//! Opt-in events for My Turn. A received frame never dispatches a local board action.

use crate::{Phase, State};
use openvez_core::session::{Action, Adapter, Role};

pub struct Talk;

pub const REPLIES: [&str; 3] = ["bring", "understood", "repeat"];

impl Adapter for Talk {
    const PRODUCT: &'static str = "talk";
    const VERSION: u16 = 1;

    fn authorize(role: Role, event: &str, value: Option<&str>) -> Option<Action> {
        match (role, event, value) {
            (
                Role::Initiator,
                "phrase",
                Some("music" | "photos" | "water" | "rest" | "yes" | "no" | "something_else"),
            ) => Some(Action::Start),
            (Role::Initiator, "withdraw", None) => Some(Action::Withdraw),
            (Role::Partner, "reply", Some(reply)) if REPLIES.contains(&reply) => {
                Some(Action::Reply)
            }
            _ => None,
        }
    }
}

/// The send button must recheck the current state when activated.
pub fn confirmed(state: &State) -> Option<&str> {
    match state.phase() {
        Phase::Showing(id) if !state.is_paused() => {
            Talk::authorize(Role::Initiator, "phrase", Some(id.as_str())).map(|_| id.as_str())
        }
        _ => None,
    }
}
