# A arquitetura do OpenVez

[Projeto](../../README.pt-BR.md) · [Especificação completa](README.md) · [Geração de SDKs](sdks.md)

**Rust é a linguagem do projeto.** A primeira entrega é o Minha Vez, a prancha de comunicação do OpenVez Talk. As decisões a seguir orientam a implementação. O protótipo do portal continua separado.

## Uma conversa sem servidor

A pessoa escolhe “Beber água”. A interface envia o identificador `water` ao Talk, que devolve o estado de revisão. A tela mostra “Quero beber água.” Se a pessoa mudar para inglês, a mensagem passa a ser “I want to drink water.” O identificador permanece o mesmo. A confirmação exibe a frase em tamanho grande. A voz local só é acionada quando a pessoa pede.

| Parte | Papel |
| --- | --- |
| `crates/openvez-core` | Valida identificadores e definições de prancha. Não depende de navegador, rede ou banco. |
| `products/talk` | Decide como escolher, confirmar, corrigir, pausar e retomar. Devolve efeitos que a interface pode executar. |
| `apps/web` | Usa Leptos e WebAssembly para exibir HTML semântico, cuidar do foco e lidar com voz e armazenamento. |
| Cache da aplicação | Guarda os arquivos de uma versão completa da PWA, incluindo fontes, ícones e traduções. A interface avisa quando estiver pronta para uso offline. |
| IndexedDB | Guarda apenas preferências de idioma, tamanho de texto, contraste e movimento. Se falhar, a sessão continua em memória. |

A conversa fica na memória. “Mais tempo” preserva a etapa e o foco, sem cronômetro. Fechar ou recarregar a página descarta a escolha. “Não” comunica uma resposta. “Não foi isso” corrige a seleção. Mesmo sem áudio, a mensagem continua legível.

## O que vem depois

- Os **SDKs locais** usam as mesmas regras de Rust. Cargo atende Rust, UniFFI gera interfaces para Swift, Kotlin e Python, com Ruby em avaliação, e wasm-bindgen atende JavaScript.
- A **API opcional** poderá compartilhar configurações de prancha por adesão explícita. Axum, Tokio e PostgreSQL ficam fora do fluxo da conversa. A API verifica a versão antes de aceitar uma alteração e avisa sobre conflitos.
- Os **clientes HTTP** serão gerados a partir do contrato OpenAPI exportado com utoipa. O OpenAPI Generator só entrará na esteira quando houver um consumidor. Cada pacote precisa ser instalado e testado antes de ser anunciado.
- A versão para desktop com Tauri e as demais iniciativas dependem de uma necessidade concreta. O primeiro PR prepara apenas o workspace e o identificador de mensagem.

## Como conferir o desenho

A [prancha](examples/board.json), os catálogos [pt-BR](examples/pt-BR.json) e [en](examples/en.json) e os [quatro cenários](examples/transitions.json) são exemplos sintéticos. Na raiz, execute `python3 docs/architecture/examples/validate.py` para conferir a consistência desses arquivos. Os testes da implementação em Rust deverão repetir os mesmos cenários.
