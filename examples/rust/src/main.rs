use openvez_core::MessageId;
use openvez_talk::{Event, MyTurn, Outcome, Phase, TransitionError};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let talk = MyTurn::load()?;
    let mut session = talk.start_session();

    let water = MessageId::new("water")?;
    assert_eq!(
        session.dispatch(Event::Select(water.clone())),
        Outcome::Silent
    );

    // An unknown choice leaves the preview intact.
    let unknown = MessageId::new("unknown")?;
    assert_eq!(
        session.dispatch(Event::Select(unknown)),
        Outcome::Rejected(TransitionError::UnknownMessage)
    );
    assert_eq!(session.state().phase(), &Phase::Reviewing(water));

    assert_eq!(session.dispatch(Event::Confirm), Outcome::Silent);
    let Outcome::RequestLocalSpeech(id) = session.dispatch(Event::Play) else {
        return Err("expected a speech request".into());
    };

    // A host would pick one language and use a local voice. This example stays silent.
    for (locale, expected) in [
        ("pt-BR", "Quero beber água."),
        ("en", "I want to drink water."),
    ] {
        let catalog = talk.catalog(Some(locale));
        let message = catalog.message(&id).ok_or("missing translation")?;
        assert_eq!(message.text, expected);
    }

    assert_eq!(session.dispatch(Event::Reset), Outcome::Silent);
    assert_eq!(session.state().phase(), &Phase::Choosing);
    println!("Local Talk checks passed (pt-BR, en).");
    Ok(())
}
