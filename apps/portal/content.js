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
    "hint": "Quem responde escolhe uma imagem.",
    "confirm": "É isso que você quer dizer?",
    "yes": "Confirmar mensagem",
    "no": "Não foi isso",
    "speak": "Ouvir mensagem",
    "again": "Escolher de novo",
    "done": "Sua mensagem",
    "unavailable": "O áudio está indisponível. A mensagem está na tela.",
    "stop": "Parar áudio",
    "name": "Minha Vez",
    "private": "Ao fechar a demonstração, as escolhas são descartadas. O portal guarda apenas o idioma e os ajustes de acessibilidade neste navegador. O Talk segue esses ajustes até que a pessoa salve os próprios. O áudio só toca a pedido, com uma voz local compatível.",
    "principles": [
      [
        "talk",
        "Autonomia",
        "Quem se comunica decide o que dizer, como responder e quando mudar de ideia. Quem está ao lado dá tempo e respeita a resposta."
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
        "Quem usa o OpenVez, familiares, educadores e profissionais podem propor ideias e testar juntos o que funciona no dia a dia."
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
        "Meu filho não usa a fala. Por onde começamos?",
        "Comece por algo de que ele goste. Abra “Experimentar agora” com ele e pergunte o que ele quer fazer. Se escolher “Ouvir música” e confirmar, que tal colocar a música preferida dele? Pedir tempo ou mudar de ideia também faz parte da conversa."
      ],
      [
        "Meu pai tem afasia. Como podemos experimentar juntos?",
        "Pergunte se ele quer experimentar as imagens. Se quiser, abram o Talk juntos. Faça uma pergunta de cada vez e espere a resposta. Se ele pedir “Mais tempo”, o Talk mantém a escolha durante a pausa, até ele decidir continuar, mudar de ideia ou parar."
      ],
      [
        "Como ajudar sem escolher pela pessoa?",
        "Quem está junto pode segurar o aparelho ou ler as opções em voz alta. Se for preciso ajudar a tocar na tela, os dois podem combinar um sinal para indicar a escolha. A pessoa que se comunica decide quando confirmar, corrigir ou parar."
      ],
      [
        "Para quem é o OpenVez?",
        "Para quem busca mais autonomia e para familiares, amigos, educadores e profissionais que procuram formas de apoiar. O projeto inclui crianças e adultos em alfabetização, pessoas com afasia, com deficiência motora ou que se comunicam sem usar a fala, pessoas cegas, com baixa visão, surdas ou surdocegas."
      ],
      [
        "Para quem é o Talk?",
        "Para crianças e adultos que não conseguem se comunicar pela fala ou precisam de outra forma de se expressar em alguns momentos. Com imagens, a pessoa pode começar uma conversa, fazer um pedido ou recusar algo. É uma forma de comunicação aumentativa e alternativa (CAA)."
      ],
      [
        "É possível usar palavras e fotos da família?",
        "No Talk, em “Ajustes”, a opção “Meus cartões” permite combinar com a pessoa quais frases e imagens fazem sentido para ela. Os cartões salvos ficam neste navegador. Outras pessoas que usam o mesmo navegador podem vê-los. As conversas não são salvas."
      ],
      [
        "O Talk já usa a voz da própria pessoa?",
        "Não. O Talk mostra a frase na tela e pode lê-la com uma voz do aparelho se a pessoa pedir. O OpenVez Voice é uma proposta para quem tem dificuldade de falar ou perdeu a voz. Criar uma versão digital da voz de alguém exigiria a autorização dessa pessoa."
      ],
      [
        "O OpenVez Learn será só para crianças?",
        "Não. Uma criança poderia juntar BO e LA para escrever “bola” com a mãe. Um adulto que está reaprendendo a ler poderia praticar com uma lista de compras ou um bilhete da família. A atividade deve respeitar a idade e os interesses de quem aprende."
      ],
      [
        "Quais recursos de acessibilidade estão previstos?",
        "O Listen poderia legendar uma conversa e avisar quando a campainha toca. O Sight permitiria escolher com o olhar. Queremos testar o Core com pessoas que usam leitores de tela e linhas Braille. Essas propostas ainda precisam ser avaliadas por quem vai usá-las."
      ],
      [
        "É preciso instalar alguma coisa?",
        "Não. A demonstração e o Talk funcionam no navegador. Para usar o Talk sem internet, primeiro é preciso abri-lo com conexão e esperar o aviso de que a prancha está pronta. O áudio depende de uma voz local compatível."
      ],
      [
        "Como adaptar a tela para ler juntos?",
        "Em “Acessibilidade”, no topo da página, dá para aumentar as letras, ativar o alto contraste e reduzir o movimento. No celular, o botão tem o desenho de uma pessoa dentro de um círculo. Quem vai usar a tela pode indicar o que fica mais confortável."
      ],
      [
        "O OpenVez oferece tratamento?",
        "O OpenVez apoia atividades do dia a dia. Não faz diagnósticos, não promete recuperar a fala e não substitui o acompanhamento profissional."
      ]
    ],
    "missionTitle": "Nossa missão",
    "visionTitle": "Nossa visão",
    "vision": "Um mundo em que todas as pessoas possam estudar, trabalhar e participar das decisões sobre a própria vida, com os recursos de que precisam.",
    "valuesTitle": "Nossos valores",
    "posterStatus": "O OpenVez Talk já está disponível para experimentar. Mais opções em breve.",
    "posterAccessible": "Descrição em texto do infográfico",
    "intro": "O OpenVez é para quem quer se expressar, aprender e fazer as próprias escolhas. E para quem está ao lado.",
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
    "next": "Em breve, mais formas de conversar, aprender e cuidar juntos.",
    "communication": "Comunicação",
    "learning": "Aprendizagem e tarefas",
    "gaze": "Navegação pelo olhar",
    "care": "Memória e cuidados",
    "contribute": "Como contribuir",
    "github": "Ver no GitHub",
    "docs": "Documentação para desenvolvedores",
    "together": "No meio da festa, um menino pega a mãe pela mão. Ele escolhe uma imagem. Ela lê “Quero descansar.” Juntos, procuram um lugar tranquilo."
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
    "hint": "The person answering chooses a picture.",
    "confirm": "Is this what you want to say?",
    "yes": "Confirm message",
    "no": "That’s not it",
    "speak": "Play message",
    "again": "Choose again",
    "done": "Your message",
    "unavailable": "Audio is unavailable. Your message is on screen.",
    "stop": "Stop audio",
    "name": "My Turn",
    "private": "Closing the demo clears all choices. The portal keeps only language and accessibility settings in this browser. Talk follows these settings until the person saves their own. Audio plays only on request with a compatible local voice.",
    "principles": [
      [
        "talk",
        "Autonomy",
        "The person communicating decides what to say, how to respond and when to change their mind. The other person gives them time and respects their answer."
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
        "People who use OpenVez, their families, educators and support professionals are welcome to suggest ideas and test what works in everyday life."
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
        "My child communicates without speech. Where do we start?",
        "Start with something your child enjoys. Open “Try it now” together and ask what they’d like to do. If they choose “Listen to music” and confirm, why not play their favourite song? Asking for time or changing their mind is part of the conversation too."
      ],
      [
        "My dad has aphasia. How can we try this together?",
        "Ask if he’d like to try the pictures. If he does, open Talk together. Ask one question at a time and wait for his response. If he asks for “More time”, Talk keeps his choice during the pause until he decides to continue, change his mind or stop."
      ],
      [
        "How can I help without choosing for someone?",
        "A partner can hold the device or read the options aloud. If someone needs help tapping the screen, the two of them can agree on a signal to indicate a choice. The person communicating decides when to confirm, make a correction or stop."
      ],
      [
        "Who is OpenVez for?",
        "People looking for greater independence and the families, friends, educators and professionals who support them. This includes children and adults learning to read, people with aphasia or motor disabilities, people who communicate without speech and people who are blind, have low vision, are deaf, hard of hearing or deafblind."
      ],
      [
        "Who is Talk for?",
        "Children and adults who can’t rely on speech to communicate, whether all the time or only in some situations. Pictures can help someone start a conversation, make a request or say no. This is a form of augmentative and alternative communication (AAC)."
      ],
      [
        "Can we use family photos and familiar words?",
        "In Talk, open “Settings” and then “My cards”. Together, choose phrases and pictures that matter to the person using the board. Saved cards stay in this browser and are visible to others who use it. Conversations are never saved."
      ],
      [
        "Does Talk use the person’s own voice?",
        "No. Talk shows the sentence on screen and can read it aloud with a device voice if asked. OpenVez Voice is planned for people who find speaking difficult or have lost their voice. Creating a digital version of someone’s voice would require that person’s permission."
      ],
      [
        "Will OpenVez Learn be just for children?",
        "No. A child could put B and ALL together to spell “ball” with their mother. An adult learning to read again could practise with a shopping list or a note from a relative. Activities should reflect the learner’s age and interests."
      ],
      [
        "What accessibility features are planned?",
        "Listen could caption a conversation and signal when the doorbell rings. Sight would let someone choose by looking at the screen. We want to test Core with people who use screen readers and refreshable Braille displays. These ideas still need to be tested with the people who would use them."
      ],
      [
        "Do we need to install anything?",
        "No. The demo and Talk run in a browser. To use Talk offline, open it while connected and wait for the message that the board is ready. Audio needs a compatible local voice."
      ],
      [
        "How can we adjust the screen to read together?",
        "The “Accessibility” button at the top offers larger text, higher contrast and less motion. On a phone, look for a person inside a circle. The person using the screen can decide which settings feel comfortable."
      ],
      [
        "Does OpenVez provide treatment?",
        "OpenVez supports everyday activities. It does not diagnose conditions, promise to restore speech or replace professional care."
      ]
    ],
    "missionTitle": "Our mission",
    "visionTitle": "Our vision",
    "vision": "A world where everyone has the tools they need to study, work and take part in decisions about their own life.",
    "valuesTitle": "Our values",
    "posterStatus": "The OpenVez Talk prototype is available now. More options are coming soon.",
    "posterAccessible": "Text version of the infographic",
    "intro": "OpenVez is for people who want to express themselves, learn and make their own choices. And for the people by their side.",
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
    "docs": "Developer documentation",
    "together": "At a party, a boy takes his mother’s hand. He chooses a picture. She reads “I want to rest.” Together, they find a quiet spot."
  }
};

const products = [
  [
    "Talk",
    [
      "Para quem não consegue se comunicar pela fala.",
      "Quando a fala não é possível, a pessoa escolhe uma imagem e mostra o que precisa. Pode dizer “não”, pedir tempo ou mudar de ideia.",
      "No almoço, a filha oferece suco. O pai tem afasia e pede mais tempo. Ela espera. Ele escolhe “Beber água” e confirma “Quero beber água.” A filha passa a jarra."
    ],
    [
      "For people who can’t rely on speech to communicate.",
      "When speech isn’t an option, a picture can show what someone needs. They can say “no,” ask for time or change their mind.",
      "At lunch, a daughter offers her dad juice. He has aphasia and asks for time. She waits. He picks “Drink water” and confirms “I want to drink water.” She passes the pitcher."
    ]
  ],
  [
    "Learn",
    [
      "Aprender a ler com as palavras de casa.",
      "Crianças e adultos poderiam aprender ou reaprender a ler e escrever com imagens, letras e sons de palavras que fazem parte da rotina.",
      "Mãe e filho fazem a lista de compras. Ela mostra o pacote. Ele junta CA e FÉ e escreve “café”. No mercado, os dois leem a lista juntos."
    ],
    [
      "Learn to read with familiar words from home.",
      "Children and adults could learn or relearn to read and write by matching pictures, letters and sounds to words they use every day.",
      "A mother and son make a shopping list. She shows him the carton. He sounds out “milk” and writes it down. At the store, they read the list together."
    ]
  ],
  [
    "Voice",
    [
      "Dar parabéns à filha com a própria voz.",
      "Quem tem dificuldade de falar poderia escrever uma mensagem e decidir quando o Voice a leria em voz alta. A voz digital só seria criada com autorização da própria pessoa.",
      "Um pai escreve “Feliz aniversário, filha! Tenho muito orgulho de você.” A filha poderia ouvir o recado na voz que conhece desde pequena."
    ],
    [
      "Wish a daughter a happy birthday in a familiar voice.",
      "A person who finds it hard to speak could write a message and choose when Voice reads it aloud. Only that person could authorise a digital version of their voice.",
      "A father types “Happy birthday, sweetheart! I’m so proud of you.” His daughter could hear his words in the voice she’s known since childhood."
    ]
  ],
  [
    "Listen",
    [
      "Acompanhar a conversa à mesa com legendas.",
      "Com legendas ao vivo, uma pessoa surda poderia acompanhar a conversa e digitar uma resposta para o celular ler em voz alta. A campainha poderia gerar um aviso visual ou uma vibração.",
      "No almoço de domingo, a avó conta uma história. A neta surda acompanha as legendas e pergunta “E o que aconteceu depois?”"
    ],
    [
      "Follow the dinner conversation with captions.",
      "Live captions could help someone who finds it hard to hear. They could type a reply for the phone to read aloud. A doorbell could also trigger a visual alert or a vibration.",
      "At Sunday lunch, a grandmother tells a story. Her deaf granddaughter follows the captions and asks, “What happened next?”"
    ]
  ],
  [
    "Focus",
    [
      "Retomar uma tarefa depois de uma pausa.",
      "Para quem perde a sequência de uma tarefa, uma imagem por etapa ajudaria a ver o que já foi feito e o que ainda falta.",
      "Antes da aula, pai e filha conferem o que vai na mochila. Depois de uma pausa, a menina vê que já guardou o caderno. Falta a garrafa de água. Ela mesma termina de arrumar."
    ],
    [
      "Pick up a task after a break.",
      "For someone who loses track of a task, a picture for each step could show what’s done and what’s left.",
      "Before school, a father and daughter check what goes in her bag. After a break, she sees that her notebook is packed. She adds her water bottle and finishes on her own."
    ]
  ],
  [
    "Sight",
    [
      "Escolher com o olhar sem tocar na tela.",
      "Quando usar as mãos é difícil, a pessoa poderia selecionar um botão na tela com o olhar.",
      "Dois amigos veem as fotos de uma viagem. Quem está mostrando o álbum decide quanto tempo ficar em cada foto e olha para “Avançar” quando quer passar à próxima."
    ],
    [
      "Make a choice by looking at the screen.",
      "When tapping or using a mouse is hard, the person could select a button just by looking at it.",
      "Two friends look through photos of a trip. The person showing the album decides how long to spend on each photo and looks at “Next” when ready."
    ]
  ],
  [
    "Memory",
    [
      "Lembrar quem vem hoje e a que horas.",
      "Fotos, nomes e lembretes poderiam ajudar a reconhecer quem vem visitar e a acompanhar os compromissos do dia.",
      "A avó vê a foto da neta e lê “A Ana vem tomar café às três”. Ela decide preparar o bolo de fubá que a Ana adora."
    ],
    [
      "Remember who’s visiting and when.",
      "Photos, names and reminders could help someone recognize a visitor and keep track of appointments.",
      "A grandmother sees a photo with a note, “Ana, your granddaughter, is coming for coffee at three.” She decides to bake Ana’s favourite cake."
    ]
  ],
  [
    "Care",
    [
      "Combinar quem vai junto à consulta.",
      "Quem recebe cuidados poderia escolher quem vai acompanhar cada atividade. A família veria os horários e os combinados no mesmo calendário.",
      "A mãe quer a companhia da filha na consulta de amanhã. O filho se oferece para buscá-las na volta. Os três combinam os horários."
    ],
    [
      "Agree on who will come to an appointment.",
      "The person receiving care could decide who joins them for each activity. A shared calendar would let the family check times and plans.",
      "A mother wants her daughter with her at tomorrow’s appointment. Her son offers to pick them up afterwards. The three of them agree on a time."
    ]
  ],
  [
    "Core",
    [
      "Criar aplicativos que funcionem sem mouse.",
      "Quem desenvolve aplicativos poderia usar controles de código aberto que funcionem com teclado, leitor de tela ou linha Braille.",
      "A turma lê um conto no computador. Um aluno que tem dificuldade de usar o mouse aumenta as letras e passa as páginas pelo teclado, no ritmo dele."
    ],
    [
      "Build apps people can use without a mouse.",
      "Developers could reuse open-source components so people can navigate with a keyboard, screen reader or refreshable Braille display.",
      "A class reads a story on screen. A student who finds it hard to use a mouse enlarges the text and turns the pages with the keyboard at his own pace."
    ]
  ]
];
