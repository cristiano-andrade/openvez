use openvez_talk::exchange::Talk;

#[tokio::main]
async fn main() {
    openvez_session_host::run::<Talk>().await;
}
