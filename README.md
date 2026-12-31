# OpenVez

**Your turn. At your own pace.** · [Português do Brasil](README.pt-BR.md) · [Open the portal and try My Turn](https://cristiano-andrade.github.io/openvez/)

OpenVez builds tools to help people with disabilities or neurological conditions communicate, make choices and live more independently. A person can ask for more time, say no or correct a misunderstanding in the middle of a conversation.

## OpenVez Talk · My Turn

Someone chooses **Listen to music**. On seeing the sentence, they realize they want water instead. **That’s not it** returns to the board. They select **Drink water**, confirm and show **I want to drink water.** Playing it aloud is optional. **More time** preserves the current step until they choose to continue.

The [portal](docs/portal.md) includes the My Turn demo. The planned Rust app will support Brazilian Portuguese and English and work offline after a successful first visit, without an account or server. There is no installable Rust app yet.

### Try the idea on paper

Choose four messages together and add two cards for **That’s not it** and **More time**. Agree on how to point to a card. Leave the board within reach and let the person decide when to use it. Check that the listener understood and leave room for corrections.

## Try the Rust workspace

The [`openvez-core` library](crates/openvez-core/src/lib.rs) validates message identifiers such as `music` and `more_time`. It rejects blank identifiers and whitespace at either end. The board and conversation examples are still design fixtures.

With [rustup](https://rustup.rs/) installed, run `cargo test --workspace --locked` from the repository root to test the library and its usage example. See the [contributor checks](CONTRIBUTING.md#rust-quality-checks) for the full suite.

## Start here

| Goal | Read |
| --- | --- |
| Understand the seven initiatives | [Mission, vision and values](docs/brand/institutional.md) |
| Build the board | [Rust architecture](docs/architecture/README.md) · [Board](docs/architecture/examples/board.json) · [Session examples](docs/architecture/examples/transitions.json) |
| Integrate another app | [Local SDKs and HTTP clients](docs/architecture/sdks.md) |
| Use the visual identity | [Brand guide](docs/brand/README.md) · [Design tokens](docs/brand/tokens.json) |
| Contribute | [Contribution guide](CONTRIBUTING.md) · [GitHub setup](docs/github/README.md) |

Use fictional data in code, examples, screenshots and issues. Keep personal names, photos, voice samples and health information off the repository.

## License

The [Apache License 2.0](LICENSE) covers the code and documentation. It excludes the OpenVez name, logos, mascot and illustrations. [Nunito](docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](docs/brand/fonts/LICENSE-DMSans.txt) use the SIL Open Font License.
