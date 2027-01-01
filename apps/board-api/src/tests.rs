use super::*;

#[test]
fn require_one_opaque_bearer_credential() {
    let mut headers = HeaderMap::new();
    for bad in [
        "Basic other",
        "Bearer short",
        "Bearer ",
        &format!("Bearer {}", "z".repeat(64)),
    ] {
        headers.insert(header::AUTHORIZATION, bad.parse().unwrap());
        assert_eq!(credential(&headers), Err(Error::Unauthorized));
    }
    let valid = HeaderValue::from_str(&format!("Bearer {}", "a".repeat(64))).unwrap();
    headers.insert(header::AUTHORIZATION, valid.clone());
    assert!(credential(&headers).is_ok());
    headers.append(header::AUTHORIZATION, valid);
    assert_eq!(credential(&headers), Err(Error::Unauthorized));
}

#[test]
fn require_a_single_strong_precondition() {
    let mut headers = HeaderMap::new();
    let tag = "\"one\"";
    assert_eq!(check_tag(&headers, tag), Err(Error::MissingTag));
    for malformed in ["*", "one", "\"one\", \"two\"", "\"bad value\""] {
        headers.insert(header::IF_MATCH, malformed.parse().unwrap());
        assert_eq!(check_tag(&headers, tag), Err(Error::InvalidTag));
    }
    for stale in ["W/\"one\"", "\"two\""] {
        headers.insert(header::IF_MATCH, stale.parse().unwrap());
        assert_eq!(check_tag(&headers, tag), Err(Error::Conflict));
    }
    headers.insert(header::IF_MATCH, tag.parse().unwrap());
    assert_eq!(check_tag(&headers, tag), Ok(()));
    headers.append(header::IF_MATCH, tag.parse().unwrap());
    assert_eq!(check_tag(&headers, tag), Err(Error::InvalidTag));
}

#[test]
fn local_database_transport_rejects_remote_addresses() {
    assert!(store::pool("host=127.0.0.1 dbname=boards").is_ok());
    for remote in [
        "host=db.example",
        "host=127.0.0.1 hostaddr=192.0.2.2",
        "host=::1,192.0.2.2",
    ] {
        assert!(store::pool(remote).is_err());
    }
}

#[test]
fn only_the_order_of_bundled_pairs_can_change() {
    let talk = MyTurn::load().unwrap();
    let template = talk.board();
    let example = include_bytes!("../../../docs/architecture/examples/shared-board.json");
    let ids = layout(template, example).unwrap();
    assert_eq!(ids.len(), template.cards().len());
    assert_eq!(ids[0], "water");

    let mut candidate: serde_json::Value = serde_json::from_slice(example).unwrap();
    candidate["cards"][0]["icon"] = "moon".into();
    let changed = candidate.to_string();
    assert!(Board::from_json(&changed).is_ok());
    assert_eq!(
        layout(template, changed.as_bytes()),
        Err(Error::InvalidBoard)
    );
    assert_eq!(layout(template, &[0xff]), Err(Error::InvalidBoard));
}
