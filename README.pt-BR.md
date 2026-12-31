# OpenVez

**Sua vez. No seu tempo.** · [English](README.md) · [Abrir o portal e testar o Minha Vez](https://cristiano-andrade.github.io/openvez/)

O OpenVez cria ferramentas para que pessoas com deficiência ou condições neurológicas possam se comunicar, fazer escolhas e viver com mais autonomia. Durante uma conversa, a pessoa pode pedir mais tempo, dizer não ou corrigir um mal-entendido.

## OpenVez Talk · Minha Vez

A pessoa escolhe **Ouvir música**. Ao ler a frase, percebe que quer água. **Não foi isso** permite voltar à prancha. Ela escolhe **Beber água**, confirma e mostra **Quero beber água.** Ouvir a frase é opcional. **Mais tempo** preserva a etapa até que a pessoa decida continuar.

O [portal](docs/portal.md) inclui a demonstração do Minha Vez. O aplicativo em Rust está previsto para funcionar em português do Brasil e inglês, sem internet após o primeiro carregamento completo e sem exigir conta ou servidor. Ainda não há aplicativo Rust para instalar.

### Como testar a ideia no papel

Escolham juntos quatro mensagens e acrescentem dois cartões para **Não foi isso** e **Mais tempo**. Combinem como indicar um cartão. Deixem a prancha ao alcance da pessoa e deixem que ela decida quando usar. Confiram se quem ouviu entendeu a mensagem e deem espaço para correções.

## Como testar o workspace Rust

A [biblioteca `openvez-core`](crates/openvez-core/src/lib.rs) valida identificadores de mensagem como `music` e `more_time`. Ela rejeita identificadores em branco ou com espaços no início ou no fim. A prancha e as conversas ainda são exemplos para orientar a implementação.

Com o [rustup](https://rustup.rs/) instalado, execute `cargo test --workspace --locked` na raiz do repositório para testar a biblioteca e seu exemplo de uso. Consulte as [instruções para contribuir](CONTRIBUTING.md#rust-quality-checks) para executar todas as verificações.

## Por onde começar

| Objetivo | Material |
| --- | --- |
| Conhecer as sete iniciativas | [Missão, visão e valores](docs/brand/institutional.md) |
| Entender o projeto | [Arquitetura em português](docs/architecture/README.pt-BR.md) · [Especificação em inglês](docs/architecture/README.md) |
| Integrar aplicativos | [SDKs locais e clientes HTTP](docs/architecture/sdks.md) |
| Aplicar a identidade | [Guia de marca em PDF](docs/brand/OpenVez-Guia-de-Marca.pdf) · [Versão em texto](docs/brand/README.pt-BR.md) |
| Contribuir | [Guia de contribuição](CONTRIBUTING.md) · [Organização no GitHub](docs/github/README.md) |

Usem exemplos fictícios no código, nos testes, nas capturas de tela e nas issues. Não publiquem nomes, fotos, amostras de voz ou informações de saúde de pessoas reais.
