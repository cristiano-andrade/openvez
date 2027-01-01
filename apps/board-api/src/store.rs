use crate::Error;
use deadpool_postgres::{
    Manager, Pool, Transaction,
    tokio_postgres::{Config, NoTls, config::Host},
};
use openvez_core::Board;
use sha2::{Digest, Sha256};
use std::net::IpAddr;

pub fn pool(settings: &str) -> Result<Pool, &'static str> {
    let config: Config = settings.parse().map_err(|_| "Invalid database settings")?;
    // The service connects over a local Unix socket or literal loopback IP only.
    let local = config.get_hosts().iter().all(|host| match host {
        Host::Tcp(ip) => ip.parse::<IpAddr>().is_ok_and(|ip| ip.is_loopback()),
        #[cfg(unix)]
        Host::Unix(_) => true,
    });
    if !local || config.get_hosts().is_empty() || !config.get_hostaddrs().is_empty() {
        return Err("Expected a local PostgreSQL socket or loopback IP");
    }
    Pool::builder(Manager::new(config, NoTls))
        .max_size(16)
        .build()
        .map_err(|_| "Cannot create database pool")
}

pub struct Snapshot {
    pub body: Vec<u8>,
    pub tag: String,
    revision: String,
}

pub async fn load(
    tx: &Transaction<'_>,
    template: &Board,
    digest: &[u8],
    board_id: &str,
    write: bool,
) -> Result<Snapshot, Error> {
    // Credential, membership and grant stay locked until commit. The two
    // composite foreign keys bind both membership and board to one workspace.
    let access = tx
        .query_one(
            "SELECT board_api.lock_access($1, $2)",
            &[&digest, &board_id],
        )
        .await?;
    match access.try_get::<_, Option<&str>>(0)? {
        None => return Err(Error::Unauthorized),
        Some("reader") if write => return Err(Error::ReadOnly),
        Some("owner" | "editor" | "reader") => {}
        _ => return Err(Error::NotFound),
    }

    let row = tx
        .query_opt(
            "SELECT card_ids, revision::text FROM board_api.boards WHERE id = $1 FOR KEY SHARE",
            &[&board_id],
        )
        .await?
        .ok_or(Error::NotFound)?;
    let ids: Vec<&str> = row.try_get("card_ids")?;
    let board = template.with_card_order(&ids).ok_or(Error::Unavailable)?;
    let body = serde_json::to_vec(&board).map_err(|_| Error::Unavailable)?;
    let revision: String = row.try_get("revision")?;
    // Cover representation changes across deployments and repeated edits that
    // return to an earlier layout.
    let hash = Sha256::new()
        .chain_update(&revision)
        .chain_update(&body)
        .finalize();
    let tag = format!("\"{hash:x}\"");
    Ok(Snapshot {
        body,
        tag,
        revision,
    })
}

pub async fn replace(
    tx: &Transaction<'_>,
    board_id: &str,
    current: &Snapshot,
    order: &[String],
) -> Result<(), Error> {
    // PostgreSQL rechecks this predicate after waiting for a concurrent writer.
    let updated = tx
        .execute(
            "UPDATE board_api.boards SET card_ids = $1, revision = gen_random_uuid()
         WHERE id = $2 AND revision::text = $3",
            &[&order, &board_id, &current.revision],
        )
        .await?;
    if updated != 1 {
        return Err(Error::Conflict);
    }
    Ok(())
}
