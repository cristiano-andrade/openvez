# Try Talk on two devices

Use two tabs for a local demo or two browsers on the same HTTPS site. Only the speaker can send a confirmed phrase. The other person can reply. Both keep their own board, language and audio controls.

## Start locally

[Build Talk](../web/README.md#run-locally). Instead of starting the Python file server, run this from the repository root.

```sh
cargo run --locked -p openvez-session-host
```

Open [127.0.0.1:3001](http://127.0.0.1:3001/) in two tabs. The host serves `apps/web/dist` and accepts WebSockets at `/session`. Use `PORT` and `OPENVEZ_DIST` to change the port and static directory.

## Use two physical devices

Use a domain you control that points to the host. Both devices need to trust its HTTPS certificate. In a terminal, set the exact public origin with no trailing slash. Replace `talk.example.org` in both commands.

```sh
OPENVEZ_ORIGIN=https://talk.example.org cargo run --locked -p openvez-session-host
```

In another terminal, run [Caddy](https://caddyserver.com/docs/quick-starts/reverse-proxy) on the same machine with access to ports 80 and 443.

```sh
caddy reverse-proxy --from talk.example.org --to 127.0.0.1:3001
```

Open the HTTPS address on both devices. Keep the Rust listener on loopback. Caddy terminates TLS and forwards the same site's WebSocket upgrade. Use a trusted host, disable payload logging and limit connections at the proxy. The host can read what it forwards. There is no end-to-end encryption.

## Try a conversation

1. On the tablet, choose **Connect a device**, enter Bia and create an invitation. On the phone, enter Ana and scan the QR or type the code. Select **Join to reply**. Check each other's names in person before you both accept.
2. Set the phone to Portuguese. On the tablet select **Drink water**, then **Confirm message**. Play it locally if a voice is available. The phone should still show no message.
3. Select **Send to Ana**. Look for a water drop and the Portuguese sentence on the phone. Reply with the first button. Bia should see **I’ll bring it**.
4. **That’s not it** clears a local choice. **Correct sent message** marks the shared phrase as withdrawn on both devices. Choose **No** and confirm. Ana only receives that new message if you send it.
5. Disconnect the phone from the network. Keep using its local board. Reconnect within a minute and check that nothing is replayed. Repeat, but end sharing on the tablet before reconnecting the phone. A new invitation is now required.

To check announcements while paired, turn on the phone's screen reader and focus a board card. Send **Drink water** from the tablet. Select **Choose again**, then pick, confirm and send the same phrase. Listen for one announcement per send. Focus should stay on the card.

The one-use code expires after five minutes, including the consent step. A conversation has no turn timer. The camera reads only the code and stops after a scan or cancellation. The code also works if the camera is unavailable.

When a connection drops, both clients clear the shared turn. A tab keeps an in-memory credential for manual reconnection. Either person can end sharing. A disconnected device learns of revocation on its next attempt. If neither side can reach the host, the disconnected session expires there after 60 seconds. Closing the tab discards the credential.

## Add a product

1. Implement [`Adapter`](../../crates/openvez-core/src/session.rs). Pick a product ID, protocol version and allowed event and value pairs for each role. Return `None` for everything else. The [test-only Learn adapter](../../products/talk/tests/exchange.rs) maps a help request, hint and cancellation to the same three actions as Talk.
2. Start one host per product with `openvez_session_host::run::<YourAdapter>().await`. Set `default-features = false` on the host dependency to omit Talk. Use the same type in [`Connection::watch`](../web/src/connection.rs) and supply translated labels to the [pairing controls](../web/src/pairing.rs).
3. Map the shared turn to your own view. [Talk](../web/src/sharing.rs) checks the local confirmation on send, translates received IDs and offers fixed replies. Never dispatch a received event as a local board action.
4. Run the [contract tests](../../products/talk/tests/exchange.rs) with your adapter and a second product. Check both directions of isolation. Use the [browser test](../../scripts/check-pair.cjs) to verify consent, accessible controls, loss and revocation.

The host assigns roles to sockets. Core checks scope, version, role, sequence and turn. A new request's sequence becomes its turn ID. Replies and corrections reference that ID. Delivery requires a receipt from the other browser. It does not prove that the person read the message. See [ADR 0002](../../docs/architecture/decisions/0002-local-first.md#optional-exchange-with-one-partner) for the privacy boundary.
