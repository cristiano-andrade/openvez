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
        "Se alguém perguntar o que você quer fazer, escolha “Ver fotos” na demonstração. Você pode pedir mais tempo ou mudar de ideia. Ao confirmar, pode mostrar a frase em letras grandes ou pedir que o aparelho a leia em voz alta, se houver uma voz compatível."
      ],
      [
        "O Talk pode usar a minha voz?",
        "Não. Se você pedir, o Talk lê a mensagem com uma voz do aparelho. O OpenVez Voice está previsto para quem tem dificuldade de falar ou perdeu a voz. Ele só usaria uma versão digital da sua voz com a sua autorização."
      ],
      [
        "O OpenVez Learn será só para crianças?",
        "Não. A ideia é que crianças e adultos possam aprender ou reaprender a ler e escrever com assuntos do seu interesse. Uma criança poderia juntar BO e LA para escrever “bola”. Um adulto poderia praticar com uma lista de compras."
      ],
      [
        "Quais recursos de acessibilidade estão previstos?",
        "Com o Listen, você poderia ler o que alguém diz e sentir o celular vibrar quando a campainha tocar. Se usar as mãos for difícil, o Sight permitiria escolher com o olhar. Queremos testar o Core com leitores de tela e linhas Braille junto com quem usa esses recursos."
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
        "When someone asks what you’d like to do, try choosing “Look at photos” in the demo. You can ask for more time or change your mind. Once you confirm, you can show the message in large type or have your device read it aloud if a compatible voice is available."
      ],
      [
        "Can Talk speak in my own voice?",
        "No. If you ask, Talk reads your message using a voice on your device. OpenVez Voice is planned for people who find speaking difficult or have lost their voice. It would use a digital version of your voice only with your permission."
      ],
      [
        "Will OpenVez Learn be just for children?",
        "No. Children and adults could learn or relearn to read and write using topics they care about. A child might put B and ALL together to spell “ball.” An adult might practise with a shopping list."
      ],
      [
        "What accessibility features are planned?",
        "With Listen, you could read what someone says and feel your phone vibrate when the doorbell rings. If using your hands is difficult, Sight would let you make a choice with your eyes. We want to test Core with people who use screen readers and refreshable Braille displays."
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
      "Pedir água ou dizer “não” sem precisar falar.",
      "Escolha uma imagem para mostrar a alguém o que você quer. Você pode pedir mais tempo, corrigir a escolha e decidir quando confirmar.",
      "Na hora do almoço, alguém oferece suco. Você escolhe “Beber água” e confirma. Quem está à mesa com você lê “Quero beber água.”"
    ],
    [
      "Ask for water or say “no” without speaking.",
      "Choose a picture to show someone what you want. You can ask for more time, change your choice and decide when to confirm.",
      "At lunch, someone offers you juice. You choose “Drink water” and confirm. The person sitting with you sees “I want to drink water.”"
    ]
  ],
  [
    "Learn",
    [
      "Ler e escrever sua lista de compras.",
      "Crianças e adultos poderiam aprender ou reaprender a ler e escrever com imagens, letras e sons de palavras que usam no dia a dia.",
      "O café acabou. Você poderia ver a foto do pacote, juntar CA e FÉ e escrever “café” na lista para não esquecer na hora das compras."
    ],
    [
      "Read and write your own shopping list.",
      "Children and adults could learn or relearn to read and write by matching pictures, letters and sounds to words they use every day.",
      "You’re out of milk. You could look at a picture of the carton, sound out the letters and write “milk” on your list before heading to the store."
    ]
  ],
  [
    "Voice",
    [
      "Continuar a conversar quando falar é difícil.",
      "Se falar ficou difícil, você poderia escrever o que quer dizer. O Voice leria a mensagem em voz alta com uma versão digital da sua voz, criada só com sua autorização.",
      "Você escreve “Feliz aniversário, filha! Tenho muito orgulho de você.” Ela poderia ouvir essas palavras na voz que conhece desde pequena."
    ],
    [
      "Stay in the conversation when speaking is hard.",
      "If speaking is hard, you could type what you want to say. Voice would read it aloud in a digital version of your voice, created only with your permission.",
      "You type “Happy birthday, sweetheart! I’m so proud of you.” Your daughter could hear those words in the voice she’s known since childhood."
    ]
  ],
  [
    "Listen",
    [
      "Ler o que alguém diz e responder por escrito.",
      "Se for difícil ouvir, você poderia acompanhar a conversa com legendas ao vivo. Ao som da campainha, o celular poderia vibrar ou mostrar um aviso.",
      "Na recepção do hotel, você lê “Precisa de ajuda com as malas?” e digita “Só com a azul, por favor”. O celular leria sua resposta em voz alta."
    ],
    [
      "Read what someone says and type a reply.",
      "If it’s hard to hear, you could follow a conversation with live captions. Your phone could also vibrate or show an alert when the doorbell rings.",
      "At a hotel desk, you read “Do you need help with your bags?” and type “Just the blue one, please.” Your phone could read your reply aloud."
    ]
  ],
  [
    "Focus",
    [
      "Retomar uma tarefa de onde parou.",
      "Quando é difícil lembrar o próximo passo, você poderia ver uma imagem de cada etapa, marcar o que já fez e parar quando precisasse.",
      "O telefone toca enquanto você arruma a mochila. Ao voltar, você poderia ver que já guardou o caderno e que ainda falta a garrafa de água."
    ],
    [
      "Pick up a task where you left off.",
      "If it’s hard to remember what comes next, you could see a picture for each step, check off what you’ve done and take a break whenever you need to.",
      "The phone rings while you’re packing your bag. When you return, you could see that you’ve already packed your notebook and still need your water bottle."
    ]
  ],
  [
    "Sight",
    [
      "Escolher com o olhar sem tocar na tela.",
      "Se for difícil tocar na tela ou usar o mouse, você poderia escolher um botão olhando para ele.",
      "Ao mostrar um álbum a um amigo, você poderia olhar para “Avançar” e passar à próxima foto quando quisesse."
    ],
    [
      "Make a choice with your eyes, without tapping.",
      "If tapping the screen or using a mouse is difficult, you could select a button by looking at it.",
      "While showing a friend your photo album, you could look at “Next” to turn the page whenever you’re ready."
    ]
  ],
  [
    "Memory",
    [
      "Lembrar quem vem hoje e a que horas.",
      "Quando um nome ou horário foge da memória, você poderia consultar fotos e lembretes das visitas e dos compromissos do dia.",
      "Antes da visita, você poderia ver uma foto e ler “Hoje, às três da tarde, sua sobrinha Ana vem tomar café com você.”"
    ],
    [
      "Remember who’s visiting and when.",
      "If a name or a time slips your mind, you could check photos and reminders for today’s visits and appointments.",
      "Before a visit, you could see a familiar photo and read “Your niece Ana is coming over for coffee at three this afternoon.”"
    ]
  ],
  [
    "Care",
    [
      "Decidir quem vai com você à consulta.",
      "Quando várias pessoas ajudam no dia a dia, você e sua família poderiam combinar quem faz o quê e consultar os horários no mesmo calendário.",
      "Você prefere ir à consulta com sua irmã. Vocês poderiam combinar a ida e anotar quem vai buscar você na volta."
    ],
    [
      "Decide who goes with you to an appointment.",
      "When several people help with your daily routine, you and your family could agree on who does what and check the times on a shared calendar.",
      "You’d like your sister to come to your appointment. Together, you could plan the trip and note who will pick you up afterwards."
    ]
  ],
  [
    "Core",
    [
      "Criar aplicativos que funcionem sem mouse.",
      "Quem desenvolve aplicativos poderia usar controles de código aberto que funcionem com teclado, leitor de tela ou linha Braille.",
      "Em um aplicativo de leitura, quem tem dificuldade de usar o mouse poderia aumentar as letras e ajustar o contraste só com o teclado."
    ],
    [
      "Build apps people can use without a mouse.",
      "Developers could reuse open-source components so people can navigate with a keyboard, screen reader or refreshable Braille display.",
      "In a reading app, someone who finds it hard to use a mouse could enlarge the text and adjust the contrast with just the keyboard."
    ]
  ]
];
