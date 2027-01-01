//! Board definitions and locale-independent message identifiers.

mod board;
pub mod editable;
pub mod session;

pub use board::{Board, BoardError, BoardErrorKind, BoardField, Card};
use serde::Serialize;
use std::fmt;

/// A message key whose spelling stays the same across languages.
///
/// Construction checks the spelling only. Membership in a particular board
/// is a separate check.
///
/// ```
/// use openvez_core::{MessageId, MessageIdError};
///
/// let id = MessageId::new("more_time")?;
/// assert_eq!(id.as_str(), "more_time");
/// assert_eq!(MessageId::new(" music"), Err(MessageIdError::SurroundingWhitespace));
/// # Ok::<(), MessageIdError>(())
/// ```
#[derive(Clone, PartialEq, Eq, Serialize)]
#[serde(transparent)]
pub struct MessageId(String);

impl MessageId {
    /// Keeps the exact input, including case and internal whitespace.
    ///
    /// # Errors
    ///
    /// Rejects empty or whitespace-only input and any leading or trailing
    /// Unicode whitespace. The caller must correct the input explicitly.
    pub fn new(value: &str) -> Result<Self, MessageIdError> {
        validate_id(value)?;
        Ok(Self(value.to_owned()))
    }

    /// Borrows the original, validated key.
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

fn validate_id(value: &str) -> Result<(), MessageIdError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(MessageIdError::Empty);
    }
    if trimmed != value {
        return Err(MessageIdError::SurroundingWhitespace);
    }
    Ok(())
}

// A message key can reveal a person's choice in diagnostic output.
impl fmt::Debug for MessageId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("MessageId(..)")
    }
}

/// The reason a message key was rejected, without the submitted value.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MessageIdError {
    /// The input was empty or entirely whitespace.
    Empty,
    /// The input contained text with whitespace at either end.
    SurroundingWhitespace,
}

impl fmt::Display for MessageIdError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Empty => f.write_str("message ID is empty or contains only whitespace"),
            Self::SurroundingWhitespace => {
                f.write_str("message ID has leading or trailing whitespace")
            }
        }
    }
}

impl std::error::Error for MessageIdError {}
