# <img src="docs/brand/assets/mark.svg" alt="" width="40" height="40"> OpenVez

OpenVez exists so the people we love can express how they feel, learn and make their own choices. **My Turn**, the first OpenVez Talk prototype, helps people who cannot rely on speech to communicate. As you reach for your keys to leave, your dad might choose a [personal card](apps/web/README.md#save-and-recover-a-personal-board) that says “Stay a little longer?” You put your keys away and sit down beside him.

[Open Talk](https://cristiano-andrade.github.io/openvez/talk/) · [Download Talk](https://github.com/cristiano-andrade/openvez/releases) · [Try the portal demo](https://cristiano-andrade.github.io/openvez/) · [Contribute](CONTRIBUTING.md) · [Roadmap](https://github.com/cristiano-andrade/openvez/milestones)

## Use Talk offline

[Open the board](https://cristiano-andrade.github.io/openvez/talk/) or [install it on your phone](apps/web/README.md#install-on-a-phone) while connected. Wait for **The board is ready to use offline**, then close the tab, disconnect and reopen the same address. Messages stay in memory. Audio needs a compatible local voice.

To host the board yourself, [verify the ZIP](apps/web/README.md#use-a-static-download) or [build it from source](apps/web/README.md#run-locally).

To [try two devices](apps/session-host/README.md), pair with someone you trust. You choose when to send a confirmed phrase. The other person sees it in their language and can reply.

## Community and Cloud

You can build and run OpenVez without a Cloud account. This public repository includes the apps, shared Rust code and an optional [self-hosted board API](apps/board-api/README.md). The managed service will live in a separate private repository. See [how Community and Cloud work together](docs/architecture/README.md#openvez-community-and-cloud).

## Explore OpenVez

The [product guide](docs/brand/institutional.md) explains our mission, vision and values. OpenVez Talk has a working prototype. The other seven are proposals.

| Everyday needs                                                                                 | Products                                    |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Express affection without speaking, wish a daughter a happy birthday or share a joke at dinner | OpenVez Talk, OpenVez Voice, OpenVez Listen |
| Learn to read and write or follow a task step by step                                          | OpenVez Learn, OpenVez Focus                |
| Navigate a screen with your eyes                                                               | OpenVez Sight                               |
| Remember appointments or coordinate care                                                       | OpenVez Memory, OpenVez Care                |

[English infographic](apps/portal/assets/OpenVez-EN.png) · [Brazilian Portuguese infographic](apps/portal/assets/OpenVez-PT-BR.png) · [Text version](docs/brand/institutional.md#products)

## Run the demo

The [portal](apps/portal/) runs in English and Brazilian Portuguese. To run it locally, clone the repository and serve the static files with Python 3.

```sh
git clone https://github.com/cristiano-andrade/openvez.git
cd openvez
python3 -m http.server 3000 --bind 127.0.0.1 --directory apps/portal
```

Open [localhost:3000](http://127.0.0.1:3000/). In English, open **Try it now**. Select **Look at photos**, **More time**, then **Pick up where I left off**. Check the sentence and select **That’s not it**. Choose **Drink water** and confirm to show “I want to drink water.”

For Brazilian Portuguese, select **Experimentar agora**, choose **Ouvir música**, then **Não foi isso**. Choose **Beber água** and select **Confirmar mensagem** to show “Quero beber água.”

## Test the Rust workspace

Try a bilingual conversation without a browser or server in [Rust](docs/architecture/sdks.md#use-talk-from-rust), [Swift, Kotlin or Python](bindings/uniffi/README.md). The [Ruby example](bindings/uniffi/README.md#experimental-ruby) is experimental.

To embed the same conversation in your own browser app, [build the JavaScript package](bindings/wasm/README.md). It includes WebAssembly and TypeScript declarations.

[`openvez-core`](crates/openvez-core/src/lib.rs) validates message IDs and [board definitions](docs/architecture/README.md#board-format). [`openvez-talk`](products/talk/src/lib.rs) handles [choices, corrections and pauses](docs/architecture/README.md#session-contract). [Run the Leptos app](apps/web/README.md) to try the Rust conversation in your browser. The portal runs separately.

With [rustup](https://rustup.rs/) installed, run this from the repository root.

```sh
cargo test --workspace --locked
```

## Get involved

[Report a bug](https://github.com/cristiano-andrade/openvez/issues/new?template=bug_report.yml) or [suggest a feature](https://github.com/cristiano-andrade/openvez/issues/new?template=feature_request.yml). Use fictional examples to protect people's privacy.

## License

The [Apache License 2.0](LICENSE) covers the code and documentation. The OpenVez name, logos, mascot and illustrations are excluded. [Nunito](docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](docs/brand/fonts/LICENSE-DMSans.txt) use the SIL Open Font License.
