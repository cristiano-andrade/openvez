'use strict';
const data = {
  "pt": {
    "home": "Início",
    "products": "Produtos",
    "about": "Sobre nós",
    "faq": "Dúvidas",
    "access": "Acessibilidade",
    "skip": "Pular para o conteúdo",
    "headline": "Sua vez.",
    "prefix": "No seu",
    "suffix": "tempo.",
    "explore": "Explorar produtos",
    "try": "Testar Minha Vez",
    "ourProducts": "Nossos produtos",
    "aboutTag": "Sobre o OpenVez",
    "mission": "Criamos tecnologia de código aberto para que pessoas com deficiência ou condições neurológicas possam se comunicar, fazer escolhas e viver com mais autonomia.",
    "seePoster": "Ver infográfico",
    "questions": "Perguntas frequentes",
    "motto": "Sua vez. No seu tempo.",
    "privacy": "Privacidade",
    "proto": "Protótipo",
    "plan": "Em planejamento",
    "all": "Ver todos os produtos",
    "close": "Fechar",
    "language": "Idioma",
    "menu": "Menu",
    "example": "No dia a dia",
    "back": "Voltar aos produtos",
    "contrast": "Alto contraste",
    "less": "Reduzir movimento",
    "size": "Tamanho do texto",
    "reset": "Restaurar padrão",
    "small": "Diminuir texto",
    "big": "Aumentar texto",
    "download": "Baixar infográfico",
    "poster": "As sete iniciativas do OpenVez",
    "ask": "O que você quer fazer?",
    "hint": "Escolha uma imagem para mostrar sua mensagem.",
    "confirm": "É isso que você quer dizer?",
    "yes": "Sim",
    "no": "Não foi isso",
    "speak": "Ouvir mensagem",
    "again": "Escolher de novo",
    "done": "Sua mensagem",
    "unavailable": "Não foi possível tocar o áudio. A mensagem está na tela.",
    "stop": "Parar áudio",
    "name": "Minha Vez",
    "private": "As escolhas na demonstração ficam nesta página e são descartadas quando você a fecha. O portal salva apenas as preferências de idioma e acessibilidade neste navegador. Se você pedir para ouvir uma mensagem, o navegador usará o serviço de voz configurado no dispositivo.",
    "principles": [
      [
        "talk",
        "Autonomia",
        "Quem usa a ferramenta escolhe o que dizer, pode recusar uma opção e mudar de ideia."
      ],
      [
        "access",
        "Acessibilidade desde o início",
        "Pensamos em diferentes formas de ler, ouvir, navegar e responder desde o primeiro protótipo."
      ],
      [
        "users",
        "Participação",
        "Queremos que as pessoas que usam cada recurso ajudem a decidir o que construir e como testar."
      ],
      [
        "shield",
        "Privacidade",
        "Pedimos só os dados necessários e explicamos como serão usados."
      ],
      [
        "code",
        "Código aberto",
        "Queremos que qualquer pessoa possa estudar, adaptar e melhorar nossas ferramentas."
      ]
    ],
    "qa": [
      [
        "Para quem é o OpenVez?",
        "O projeto é voltado a pessoas com deficiência ou condições neurológicas, como a afasia. Inclui pessoas cegas, com baixa visão, surdas, surdocegas, com deficiência motora e pessoas que não usam a fala para se comunicar. Familiares e profissionais também podem participar."
      ],
      [
        "O que já posso experimentar?",
        "No Minha Vez, o protótipo do OpenVez Talk, você pode escolher entre seis mensagens, corrigir uma escolha e mostrar o texto em letras grandes. Também pode ouvir a mensagem se o dispositivo oferecer uma voz compatível. Os outros seis produtos estão em planejamento."
      ],
      [
        "Quais recursos de acessibilidade estão previstos?",
        "O Listen prevê legendas ao vivo e alertas visuais ou por vibração. Para o Core, queremos testar a navegação com leitores de tela e linhas Braille. O Sight propõe o controle pelo olhar para quem tem dificuldade de usar o toque ou o mouse. Ainda precisamos validar esses recursos com as pessoas que vão usá-los."
      ],
      [
        "Preciso instalar alguma coisa?",
        "Não. A demonstração funciona no navegador do celular, do tablet ou do computador. Para ouvir uma mensagem, é preciso ter uma voz disponível no dispositivo."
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
    "vision": "Um mundo em que cada pessoa possa decidir sobre a própria vida, independentemente de como vê, ouve, se comunica ou se movimenta.",
    "valuesTitle": "Nossos valores",
    "posterStatus": "Minha Vez é o primeiro protótipo do Talk. As outras seis iniciativas estão em planejamento.",
    "posterError": "Não foi possível preparar a imagem. Tente novamente.",
    "posterPreparing": "Preparando infográfico…",
    "posterAccessible": "Descrição em texto do infográfico"
  },
  "en": {
    "home": "Home",
    "products": "Products",
    "about": "About us",
    "faq": "FAQ",
    "access": "Accessibility",
    "skip": "Skip to content",
    "headline": "Your turn.",
    "prefix": "At your own",
    "suffix": "pace.",
    "explore": "Explore products",
    "try": "Try My Turn",
    "ourProducts": "Our products",
    "aboutTag": "About OpenVez",
    "mission": "We build open-source technology so people with disabilities or neurological conditions can communicate, make choices and live more independently.",
    "seePoster": "View infographic",
    "questions": "Frequently asked questions",
    "motto": "Your turn. At your own pace.",
    "privacy": "Privacy",
    "proto": "Prototype",
    "plan": "In planning",
    "all": "See all products",
    "close": "Close",
    "language": "Language",
    "menu": "Menu",
    "example": "In everyday life",
    "back": "Back to products",
    "contrast": "High contrast",
    "less": "Reduce motion",
    "size": "Text size",
    "reset": "Reset to defaults",
    "small": "Decrease text size",
    "big": "Increase text size",
    "download": "Download infographic",
    "poster": "The seven OpenVez initiatives",
    "ask": "What would you like to do?",
    "hint": "Choose a picture to show your message.",
    "confirm": "Is this what you want to say?",
    "yes": "Yes",
    "no": "That’s not it",
    "speak": "Play message",
    "again": "Choose again",
    "done": "Your message",
    "unavailable": "Audio isn’t available. The message is on screen.",
    "stop": "Stop audio",
    "name": "My Turn",
    "private": "Choices stay on this page and are discarded when you close the demo. Only language and accessibility preferences are saved in this browser. If you play a message, the browser uses the speech service configured on your device.",
    "principles": [
      [
        "talk",
        "Autonomy",
        "The person using the tool chooses what to say and can say no or change their mind."
      ],
      [
        "access",
        "Accessible by design",
        "We consider different ways to read, listen, navigate and respond from the first prototype."
      ],
      [
        "users",
        "Participation",
        "We want the people who use each feature to help decide what to build and how to test it."
      ],
      [
        "shield",
        "Privacy",
        "We ask only for the data we need and explain how we will use it."
      ],
      [
        "code",
        "Open source",
        "We want anyone to be able to study, adapt and improve our tools."
      ]
    ],
    "qa": [
      [
        "Who is OpenVez for?",
        "OpenVez is for people with disabilities or neurological conditions such as aphasia. This includes people who are blind, have low vision, are deaf, hard of hearing or deafblind, have motor disabilities or communicate without speech. Families and support professionals are welcome too."
      ],
      [
        "What can I try now?",
        "In My Turn, the OpenVez Talk prototype, you can choose from six messages, correct a choice and show your message in large type. You can also play the message if your device has a compatible voice. The other six products are in planning."
      ],
      [
        "What accessibility features are planned?",
        "Plans for Listen include live captions, visual alerts and vibration. For Core, we want to test navigation with screen readers and refreshable Braille displays. Sight would offer gaze control for people who find touch or mouse input difficult. We still need to test these features with the people who will use them."
      ],
      [
        "Do I have to install anything?",
        "No. The demo works in a browser on your phone, tablet or computer. To hear a message, your device needs an available voice."
      ],
      [
        "How can I adjust the display?",
        "Choose Accessibility at the top to enlarge text, use high contrast or reduce motion. On mobile, look for a person in a circle."
      ],
      [
        "Does OpenVez provide treatment?",
        "The project builds tools for daily life. This demo does not assess health conditions or replace professional care."
      ]
    ],
    "missionTitle": "Our mission",
    "visionTitle": "Our vision",
    "vision": "A world where everyone can make decisions about their own life, regardless of how they see, hear, communicate or move.",
    "valuesTitle": "Our values",
    "posterStatus": "My Turn is the first Talk prototype. The other six initiatives are in planning.",
    "posterError": "We couldn’t prepare the image. Please try again.",
    "posterPreparing": "Preparing infographic…",
    "posterAccessible": "Text version of the infographic"
  }
};

const products = [
  [
    "Talk",
    [
      "Fazer escolhas e responder por imagens.",
      "Escolha uma imagem para iniciar uma conversa. No Minha Vez, você pode confirmar ou corrigir a mensagem antes de ouvi-la.",
      "Toque em “Ouvir música” para fazer um pedido. Se mudar de ideia, toque em “Não foi isso” e escolha outra imagem."
    ],
    [
      "Make choices and respond with pictures.",
      "Choose a picture to start a conversation. My Turn lets you confirm or correct your message before playing it.",
      "Tap “Listen to music” to make a request. If you change your mind, tap “That’s not it” and choose a different picture."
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
      "Um calendário compartilhado reuniria tarefas, horários e quem combinou de ajudar em cada momento.",
      "Sua família poderia combinar quem vai acompanhar você à consulta de amanhã."
    ],
    [
      "Coordinate care with your family.",
      "A shared calendar would bring daily tasks, times and responsible family members together.",
      "Your family could arrange who’ll go with you to tomorrow’s appointment."
    ]
  ],
  [
    "Core",
    [
      "Criar aplicativos com recursos de acessibilidade.",
      "O Core seria uma biblioteca de componentes de código aberto para criar aplicativos acessíveis. Queremos testar esses componentes com teclado, leitores de tela e linhas Braille.",
      "Ao criar um app de leitura, você poderia incluir controles prontos para ampliar as letras e ajustar o contraste."
    ],
    [
      "Build apps with accessibility features.",
      "Core would be an open-source library of accessible app components. We plan to test them with keyboards, screen readers and refreshable Braille displays.",
      "When building a reading app, you could use ready-made controls for text size and contrast."
    ]
  ],
  [
    "Listen",
    [
      "Acompanhar conversas com legendas ao vivo e responder por texto.",
      "O Listen é pensado para pessoas surdas ou com perda auditiva. A proposta é transformar a fala em legendas, ler respostas digitadas em voz alta e oferecer alertas visuais ou por vibração.",
      "Na recepção de um hotel, você poderia ler a pergunta na tela e digitar a resposta para que o celular a lesse em voz alta."
    ],
    [
      "Follow conversations with live captions and reply by typing.",
      "Listen is designed for people who are deaf or hard of hearing. It would turn speech into captions, read typed replies aloud and provide visual or vibration alerts.",
      "At a hotel reception desk, you could read the receptionist’s question on screen and type a reply for your phone to read aloud."
    ]
  ]
];
