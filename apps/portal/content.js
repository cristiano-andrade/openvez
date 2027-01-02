'use strict';
const data = {
  "pt": {
    "home": "Início",
    "products": "Na prática",
    "today": "O que já é possível",
    "about": "Sobre nós",
    "faq": "Dúvidas",
    "access": "Acessibilidade",
    "skip": "Pular para o conteúdo",
    "headline": "Sua vez.",
    "prefix": "No seu",
    "suffix": "tempo.",
    "openTalk": "Abrir OpenVez Talk",
    "try": "Experimentar agora",
    "aboutTag": "Sobre o OpenVez",
    "mission": "Criar tecnologias livres e acessíveis para que cada pessoa possa se comunicar, aprender e viver com mais autonomia, no seu próprio ritmo.",
    "seePoster": "Ver infográfico",
    "questions": "Perguntas frequentes",
    "motto": "Sua vez. No seu tempo.",
    "privacy": "Privacidade",
    "proto": "Protótipo disponível",
    "soon": "Em breve",
    "all": "Conhecer o OpenVez",
    "close": "Fechar",
    "language": "Idioma",
    "menu": "Menu",
    "example": "No dia a dia",
    "back": "Voltar à página",
    "contrast": "Alto contraste",
    "less": "Reduzir movimento",
    "size": "Tamanho do texto",
    "reset": "Restaurar padrão",
    "small": "Diminuir texto",
    "big": "Aumentar texto",
    "download": "Baixar infográfico em PNG",
    "poster": "O OpenVez em imagens",
    "ask": "O que você quer dizer agora?",
    "hint": "Escolha uma imagem para mostrar sua mensagem.",
    "confirm": "É isso que você quer dizer?",
    "yes": "Confirmar mensagem",
    "no": "Não foi isso",
    "speak": "Ouvir mensagem",
    "again": "Escolher de novo",
    "done": "Sua mensagem",
    "unavailable": "O áudio está indisponível. A mensagem está na tela.",
    "stop": "Parar áudio",
    "name": "Minha Vez",
    "private": "Suas escolhas são descartadas ao fechar a demonstração. O portal salva apenas o idioma e as preferências de acessibilidade neste navegador. O Talk usa essas preferências até você salvar seus próprios ajustes nele. O áudio só toca se você pedir e se houver uma voz local compatível.",
    "principles": [
      [
        "talk",
        "Autonomia",
        "Você decide o que dizer, como responder e quando mudar de ideia."
      ],
      [
        "access",
        "Acessibilidade",
        "Desde o primeiro protótipo, pensamos em diferentes formas de ler, ouvir, navegar e responder."
      ],
      [
        "heart",
        "Respeito",
        "Cada pessoa tem seu ritmo. Uma atividade de leitura precisa respeitar também a idade e os interesses de quem aprende."
      ],
      [
        "users",
        "Participação",
        "Queremos que as pessoas que usam o OpenVez, suas famílias e profissionais ajudem a escolher e testar os recursos."
      ],
      [
        "shield",
        "Privacidade",
        "Pedimos apenas os dados necessários e explicamos para que servem."
      ],
      [
        "code",
        "Código aberto",
        "Queremos que qualquer pessoa possa estudar, adaptar e melhorar o código do OpenVez."
      ]
    ],
    "qa": [
      [
        "Para quem é o OpenVez?",
        "O OpenVez é para quem busca mais autonomia para se comunicar, aprender ou organizar o dia. Isso inclui crianças e adultos em alfabetização, pessoas com afasia, pessoas cegas, com baixa visão, surdas, surdocegas, com deficiência motora ou que se comunicam sem usar a fala. Famílias, educadores e profissionais também podem participar."
      ],
      [
        "O que já posso experimentar?",
        "Hoje você pode usar o OpenVez Talk. Escolha uma imagem, peça mais tempo ou mude de ideia. Depois de confirmar, você pode mostrar a frase em letras grandes ou ouvi-la com uma voz local compatível."
      ],
      [
        "O OpenVez Learn será só para crianças?",
        "Não. Planejamos atividades de alfabetização para crianças e adultos e de leitura e escrita para quem está reaprendendo. Os exemplos vão variar conforme a idade e os interesses de cada pessoa, de jogos com sílabas à leitura de uma lista de compras."
      ],
      [
        "Quais recursos de acessibilidade estão previstos?",
        "O Listen prevê legendas ao vivo e alertas visuais ou por vibração. Para o Core, queremos testar a navegação com leitores de tela e linhas Braille. O Sight propõe o controle pelo olhar para quem tem dificuldade de usar o toque ou o mouse. Ainda precisamos validar esses recursos com as pessoas que vão usá-los."
      ],
      [
        "Preciso instalar alguma coisa?",
        "Não. A demonstração e a prancha do Talk funcionam no navegador. Para usar a prancha sem internet, abra o Talk com conexão e aguarde o aviso de que a prancha está pronta. O áudio depende de uma voz local compatível."
      ],
      [
        "Como posso adaptar a leitura?",
        "Abra Acessibilidade no topo da página para aumentar as letras, ativar o alto contraste ou reduzir o movimento. No celular, procure o ícone de uma pessoa dentro de um círculo."
      ],
      [
        "O OpenVez oferece tratamento?",
        "O projeto desenvolve recursos de apoio para o dia a dia. A demonstração não avalia condições de saúde nem substitui o acompanhamento profissional."
      ]
    ],
    "missionTitle": "Nossa missão",
    "visionTitle": "Nossa visão",
    "vision": "Um mundo em que todas as pessoas possam estudar, trabalhar e participar das decisões sobre a própria vida, com os recursos de que precisam.",
    "valuesTitle": "Nossos valores",
    "posterStatus": "Hoje você pode experimentar o OpenVez Talk. Mais opções em breve.",
    "posterAccessible": "Descrição em texto do infográfico",
    "intro": "O OpenVez existe para que cada pessoa possa se expressar, aprender e decidir sobre a própria vida.",
    "zoom": "Ampliar infográfico",
    "fit": "Ajustar à tela",
    "posterSubtitle": "Tecnologia assistiva e educação inclusiva",
    "posterAlt": "Infográfico com o passarinho azul do OpenVez ilustrando nove formas de usar o projeto. A descrição em texto traz o conteúdo completo.",
    "prototype": "Protótipo no navegador. Sem cadastro ou instalação.",
    "paused": "Em pausa",
    "resume": "Continuar de onde parei",
    "expand": "Mostrar em letras grandes",
    "backMessage": "Voltar à mensagem",
    "upcoming": "O que vem por aí",
    "next": "Em breve, mais formas de se comunicar, aprender e cuidar.",
    "communication": "Comunicação",
    "learning": "Aprendizagem e tarefas",
    "gaze": "Navegação pelo olhar",
    "care": "Memória e cuidados",
    "contribute": "Como contribuir",
    "github": "Ver no GitHub",
    "docs": "Documentação para desenvolvedores"
  },
  "en": {
    "home": "Home",
    "products": "In practice",
    "today": "What’s possible today",
    "about": "About us",
    "faq": "FAQ",
    "access": "Accessibility",
    "skip": "Skip to content",
    "headline": "Your turn.",
    "prefix": "At your own",
    "suffix": "pace.",
    "openTalk": "Launch OpenVez Talk",
    "try": "Try it now",
    "aboutTag": "About OpenVez",
    "mission": "To create free, accessible technology so everyone can communicate, learn and live more independently at their own pace.",
    "seePoster": "View infographic",
    "questions": "Frequently asked questions",
    "motto": "Your turn. At your own pace.",
    "privacy": "Privacy",
    "proto": "Prototype available",
    "soon": "Coming soon",
    "all": "Explore OpenVez",
    "close": "Close",
    "language": "Language",
    "menu": "Menu",
    "example": "In everyday life",
    "back": "Back to the page",
    "contrast": "High contrast",
    "less": "Reduce motion",
    "size": "Text size",
    "reset": "Reset to defaults",
    "small": "Decrease text size",
    "big": "Increase text size",
    "download": "Download infographic as PNG",
    "poster": "OpenVez in pictures",
    "ask": "What would you like to say now?",
    "hint": "Choose a picture to show your message.",
    "confirm": "Is this what you want to say?",
    "yes": "Confirm message",
    "no": "That’s not it",
    "speak": "Play message",
    "again": "Choose again",
    "done": "Your message",
    "unavailable": "Audio is unavailable. Your message is on screen.",
    "stop": "Stop audio",
    "name": "My Turn",
    "private": "Your choices are discarded when you close the demo. The portal saves only language and accessibility preferences in this browser. Talk uses them until you save your own settings there. Audio plays only on request with a compatible local voice.",
    "principles": [
      [
        "talk",
        "Autonomy",
        "You decide what to say, how to respond and when to change your mind."
      ],
      [
        "access",
        "Accessibility",
        "From the first prototype, we consider different ways to read, listen, navigate and respond."
      ],
      [
        "heart",
        "Respect",
        "Everyone learns at their own pace. Reading activities should also reflect each learner’s age and interests."
      ],
      [
        "users",
        "Participation",
        "We want the people who use OpenVez, their families and the professionals who support them to help choose and test features."
      ],
      [
        "shield",
        "Privacy",
        "We ask only for the data we need and explain how we use it."
      ],
      [
        "code",
        "Open source",
        "We want everyone to be able to study, adapt and improve the OpenVez code."
      ]
    ],
    "qa": [
      [
        "Who is OpenVez for?",
        "OpenVez is for people who want more independence in communication, learning or daily routines. This includes children and adults learning to read, people with aphasia, people who are blind, have low vision, are deaf, hard of hearing or deafblind, have motor disabilities or communicate without speech. Families, educators and support professionals are welcome too."
      ],
      [
        "What can I try now?",
        "You can use OpenVez Talk today. Choose a picture, ask for more time or change your mind. After you confirm, you can show the sentence in large type or play it with a compatible local voice."
      ],
      [
        "Will OpenVez Learn be just for children?",
        "No. We plan to offer activities for children and adults learning to read and write for the first time, as well as people relearning those skills. Activities will reflect each person’s age and interests, from syllable games to reading a shopping list."
      ],
      [
        "What accessibility features are planned?",
        "Plans for Listen include live captions, visual alerts and vibration. For Core, we want to test navigation with screen readers and refreshable Braille displays. Sight would offer gaze control for people who find touch or mouse input difficult. We still need to test these features with the people who will use them."
      ],
      [
        "Do I have to install anything?",
        "No. The demo and the Talk board run in your browser. To use the board offline, open Talk while connected and wait for the ready message. Audio in Talk needs a compatible local voice."
      ],
      [
        "How can I adjust the display?",
        "Choose Accessibility at the top to enlarge text, use high contrast or reduce motion. On mobile, look for a person in a circle."
      ],
      [
        "Does OpenVez provide treatment?",
        "OpenVez supports everyday activities. This demo does not assess health conditions or replace professional care."
      ]
    ],
    "missionTitle": "Our mission",
    "visionTitle": "Our vision",
    "vision": "A world where everyone has the tools they need to study, work and take part in decisions about their own life.",
    "valuesTitle": "Our values",
    "posterStatus": "You can try OpenVez Talk today. More options are coming soon.",
    "posterAccessible": "Text version of the infographic",
    "intro": "OpenVez exists so everyone can express themselves, learn and make their own choices.",
    "zoom": "Enlarge infographic",
    "fit": "Fit to screen",
    "posterSubtitle": "Assistive technology and inclusive education",
    "posterAlt": "An infographic showing the blue OpenVez bird illustrating nine ways to use the project. The text version covers the full content.",
    "prototype": "Browser prototype. No sign-up or installation needed.",
    "paused": "Paused",
    "resume": "Pick up where I left off",
    "expand": "Show in large type",
    "backMessage": "Back to message",
    "upcoming": "What’s coming next",
    "next": "Coming soon, more ways to communicate, learn and care for each other.",
    "communication": "Communication",
    "learning": "Learning and tasks",
    "gaze": "Eye gaze navigation",
    "care": "Memory and care",
    "contribute": "How to contribute",
    "github": "View on GitHub",
    "docs": "Developer documentation"
  }
};

const products = [
  [
    "Talk",
    [
      "Fazer escolhas e responder por imagens.",
      "Escolha uma imagem para iniciar uma conversa. No Minha Vez, você pode confirmar ou corrigir a mensagem antes de mostrá-la ou ouvi-la.",
      "Toque em “Ouvir música” para fazer um pedido. Se mudar de ideia, toque em “Não foi isso” e escolha outra imagem."
    ],
    [
      "Make choices and respond with pictures.",
      "Choose a picture to start a conversation. My Turn lets you confirm or correct your message before showing it or playing it aloud.",
      "Tap “Listen to music” to make a request. If you change your mind, tap “That’s not it” and choose a different picture."
    ]
  ],
  [
    "Learn",
    [
      "Aprender ou reaprender a ler e escrever.",
      "O Learn vai combinar letras, sons e imagens em atividades de alfabetização para crianças e adultos. Quem estiver reaprendendo a ler e escrever também poderá praticar com palavras do dia a dia.",
      "Ao ver a imagem de uma bola, você poderia juntar BO e LA, ler a palavra e usá-la na frase “Quero a bola”."
    ],
    [
      "Learn or relearn how to read and write.",
      "Learn will pair letters, sounds and pictures in literacy activities for children and adults. People who are relearning to read and write could also practise with everyday words.",
      "You could look at a picture of a ball, put B and ALL together, then use the word in “I want the ball.”"
    ]
  ],
  [
    "Voice",
    [
      "Ouvir textos na própria voz.",
      "A proposta é transformar textos em fala com uma voz personalizada, criada com a autorização da pessoa.",
      "Você poderia escrever uma mensagem de aniversário e ouvi-la na sua própria voz."
    ],
    [
      "Hear text read in your own voice.",
      "Voice would turn text into speech using a personal voice created with the speaker’s permission.",
      "You could write a birthday greeting and hear it read aloud in your own voice."
    ]
  ],
  [
    "Listen",
    [
      "Acompanhar conversas com legendas ao vivo.",
      "O Listen transformaria a fala em legendas e leria em voz alta as respostas digitadas. Sons como o toque de uma campainha poderiam gerar um alerta visual ou uma vibração.",
      "Na recepção de um hotel, você poderia ler a pergunta na tela e digitar a resposta para que o celular a lesse em voz alta."
    ],
    [
      "Follow conversations with live captions.",
      "Listen would turn speech into captions and read typed replies aloud. Sounds such as a doorbell could trigger a visual alert or a vibration.",
      "At a hotel reception desk, you could read the receptionist’s question on screen and type a reply for your phone to read aloud."
    ]
  ],
  [
    "Focus",
    [
      "Organizar tarefas e fazer uma etapa por vez.",
      "O Focus vai ajudar a dividir uma rotina em etapas curtas, com pistas visuais e pausas que a própria pessoa pode ajustar.",
      "Para preparar a mochila, você poderia ver um item por vez, marcar o que já guardou e retomar de onde parou depois de uma pausa."
    ],
    [
      "Break tasks into manageable steps.",
      "Focus will help you divide a routine into short steps, with visual cues and breaks you can adjust.",
      "While packing your bag, you could check off one item at a time and pick up where you left off after a break."
    ]
  ],
  [
    "Sight",
    [
      "Controlar a tela com o olhar.",
      "A ideia é permitir que a pessoa selecione itens na tela com o olhar quando tocar ou usar o mouse for difícil.",
      "Você poderia passar para a próxima foto do álbum mantendo o olhar sobre o botão de avançar."
    ],
    [
      "Control the screen with your eyes.",
      "Sight would let people select items with their gaze when touch or a mouse is difficult to use.",
      "You could look at the next button to move through a photo album."
    ]
  ],
  [
    "Memory",
    [
      "Lembrar de pessoas e compromissos.",
      "Fotos e lembretes ajudariam a reconhecer pessoas e a acompanhar os planos do dia.",
      "Antes de uma visita, você poderia ver a foto e o nome de quem vem passar a tarde com você."
    ],
    [
      "Remember people and appointments.",
      "Photos and reminders would help people recognize familiar faces and follow daily plans.",
      "Before a visit, you could see the name and photo of the person coming over for the afternoon."
    ]
  ],
  [
    "Care",
    [
      "Organizar os cuidados em família.",
      "Um calendário compartilhado reuniria as etapas da rotina, os horários e quem combinou de ajudar em cada tarefa.",
      "Sua família poderia combinar quem vai acompanhar você à consulta de amanhã."
    ],
    [
      "Coordinate care with your family.",
      "A shared calendar would show each step in your routine, the time and who agreed to help with each task.",
      "Your family could arrange who’ll go with you to tomorrow’s appointment."
    ]
  ],
  [
    "Core",
    [
      "Criar aplicativos acessíveis com código aberto.",
      "O Core seria uma biblioteca de componentes de código aberto para criar aplicativos acessíveis. Queremos testar esses componentes com teclado, leitores de tela e linhas Braille.",
      "Ao criar um app de leitura, você poderia incluir controles prontos para ampliar as letras e ajustar o contraste."
    ],
    [
      "Build accessible apps with open-source code.",
      "Core would be an open-source library of accessible app components. We plan to test them with keyboards, screen readers and refreshable Braille displays.",
      "When building a reading app, you could use ready-made controls for text size and contrast."
    ]
  ]
];
