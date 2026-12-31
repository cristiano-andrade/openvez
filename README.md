# <img src="docs/brand/assets/mark.svg" alt="" width="40" height="40"> OpenVez

OpenVez builds communication tools for people who use pictures or text to express a choice. **My Turn**, the first OpenVez Talk prototype, lets you pick a picture, check the sentence, and show it to someone. You decide whether to play it aloud.

[Try My Turn](https://cristiano-andrade.github.io/openvez/) · [Contribute](CONTRIBUTING.md) · [Roadmap](https://github.com/cristiano-andrade/openvez/milestones)

## Run the demo

The [portal](apps/portal/) runs in English and Brazilian Portuguese. To run it locally, clone the repository and serve the static files with Python 3.

```sh
git clone https://github.com/cristiano-andrade/openvez.git
cd openvez
python3 -m http.server 3000 --bind 127.0.0.1 --directory apps/portal
```

Open [localhost:3000](http://127.0.0.1:3000/). In English, select **Try My Turn**, choose **Listen to music**, then **That’s not it**. Choose **Drink water** and confirm to show “I want to drink water.”

## Test the Rust workspace

[`openvez-core`](crates/openvez-core/src/lib.rs) validates message IDs and [board definitions](docs/architecture/README.md#board-format). [`openvez-talk`](products/talk/src/lib.rs) loads My Turn offline and checks its icon keys and translations. The portal runs separately.

With [rustup](https://rustup.rs/) installed, run this from the repository root.

```sh
cargo test --workspace --locked
```

## Get involved

[Report a bug](https://github.com/cristiano-andrade/openvez/issues/new?template=bug_report.yml) or [suggest a feature](https://github.com/cristiano-andrade/openvez/issues/new?template=feature_request.yml). Use fictional examples to protect people's privacy.

## License

The [Apache License 2.0](LICENSE) covers the code and documentation. The OpenVez name, logos, mascot and illustrations are excluded. [Nunito](docs/brand/fonts/LICENSE-Nunito.txt) and [DM Sans](docs/brand/fonts/LICENSE-DMSans.txt) use the SIL Open Font License.
