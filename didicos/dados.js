// Tudo que dá para editar sem mexer no resto: quem vota, as perguntas e para onde vão as respostas.

// Para onde vão os votos: a função api/didicos.js, que grava no banco da Vercel (ver README).
// Vazio = sem banco: o voto sai como código pelo WhatsApp.
const ENDPOINT = "/api/didicos";

// id: usado no link pessoal (?eu=id) e no nome do boneco em sprites/. nome: o que aparece na tela.
// soAnalytics: vota nas três votações, mas só pode ser votado no Didicos Analytics (entrou no grupo depois).
// Quem entrar depois vai sempre no fim da lista: a posição de cada um vai dentro do código do plano B.
const MEMBROS = [
  { id: "arthur", nome: "Picinin" },
  { id: "cabula", nome: "Cabula" },
  { id: "carmine", nome: "Carmine" },
  { id: "daniel-costa", nome: "Daniel Costa" },
  { id: "daniel-lopes", nome: "Daniel Lopes" },
  { id: "fefe", nome: "Fefe" },
  { id: "gabriel", nome: "Gabriel" },
  { id: "guilherme", nome: "Camelo" },
  { id: "jayjay", nome: "Jayjay" },
  { id: "leonardo", nome: "Leonardo" },
  { id: "lucas", nome: "Lucas" },
  { id: "marcos", nome: "Marcos" },
  { id: "matheus", nome: "Matheus" },
  { id: "olavo", nome: "Olavo" },
  { id: "samuel", nome: "Samuel" },
  { id: "todeschi", nome: "Todeschi" },
  { id: "yuri", nome: "Yuri" },
  { id: "lipe", nome: "Lipe", soAnalytics: true },
];
// Quem aparece para receber voto nas categorias (Quem é mais provável de… e Clássicos do Ano).
const VOTAVEIS = MEMBROS.filter((m) => !m.soAnalytics);

// fala: o que o jacaré comenta na pergunta.
const BLOCOS = [
  {
    id: "provavel",
    tema: "boteco",
    selo: "Rodada 1",
    gorro: true,
    titulo: "Quem é mais provável de…",
    abertura: "Primeira rodada. Pensa no grupo, toma um gole e vota com a consciência pesada.",
    perguntas: [
      { id: "expulso", texto: "Ser expulso de um bar ou balada?", fala: "De novo, no caso." },
      { id: "milionario", texto: "Ficar milionário e perder tudo em menos de dois anos?", fala: "Dois anos é otimismo." },
      { id: "praia", texto: "Largar tudo para abrir um negócio duvidoso na praia?", fala: "Quiosque de açaí com criptomoeda." },
      { id: "demitido", texto: "Ser demitido por falar o que não devia?", fala: "No grupo da firma, ainda por cima." },
      { id: "ilha", texto: "Sobreviver mais tempo em uma ilha deserta?", fala: "Sem iFood. Pensa bem." },
      { id: "reality", texto: "Ganhar um reality show?", fala: "Ou pelo menos ser cancelado na primeira semana." },
      { id: "proximo-pai", texto: "Ser o próximo pai do grupo?", fala: "Já vai treinando a troca de fralda." },
    ],
  },
  {
    id: "vorcaro",
    tema: "vorcaro",
    selo: "Sigiloso",
    titulo: "Vorcaro Awards",
    subtitulo: "Edição especial: bon vivant & crimes financeiros",
    abertura: "Agora a coisa fica séria. Tudo que você votar aqui pode e será usado contra os seus amigos.",
    perguntas: [
      { id: "piramide", texto: "Montar um esquema de pirâmide?", fala: "Não é pirâmide, é marketing multinível." },
      { id: "cem-milhoes", texto: "Esconder R$ 100 milhões e ainda pedir dinheiro emprestado aos amigos?", fala: "Me faz um Pix que eu te devolvo sexta." },
      { id: "pf", texto: "Mentir para a Polícia Federal e eles acreditarem?", fala: "Cara de pau é talento." },
      { id: "delacao", texto: "Entregar todos os amigos em uma delação premiada?", fala: "Com planilha e print." },
      { id: "contatos", texto: "Ser amigo de um ministro petista, de um cantor sertanejo e de um sheik de uma ditadura do Oriente Médio ao mesmo tempo?", fala: "No mesmo camarote." },
      { id: "forbes", texto: "Aparecer na Forbes e no noticiário policial na mesma semana?", fala: "Capa dupla." },
    ],
  },
];

// Segunda votação: as categorias clássicas do grupo.
// Pergunta sem "opcoes" é votada nos integrantes. Com "opcoes", o pódio é entre os candidatos listados
// (icone: o emoji que aparece na carta).
const BLOCOS_CLASSICAS = [
  {
    id: "classicas",
    tema: "trofeu",
    selo: "Tradição",
    titulo: "Categorias Clássicas",
    abertura: "Os troféus de sempre. Nas 15 primeiras você vota na turma; depois vêm o rolê, o bar e o acontecimento do ano. Aqui não tem pódio: é um voto só por categoria.",
    perguntas: [
      { id: "alcoolatra", texto: "Alcoólatra do grupo", fala: "Sempre com um copo na mão e uma história para contar." },
      { id: "fofoqueiro", texto: "Fofoqueiro do grupo", fala: "O mestre das informações privilegiadas." },
      { id: "gala", texto: "Galã do grupo", fala: "O rosto mais bonito ou o mais paquerado." },
      { id: "humorista", texto: "Humorista do grupo", fala: "Rir da pessoa também conta." },
      { id: "lacrador", texto: "Lacrador do grupo", fala: "Arrasa nos argumentos. O mais woke da mesa." },
      { id: "maria-da-moda", texto: "Lei Maria da Moda", fala: "O mais ousado na moda. Ousado é a palavra." },
      { id: "la-ele", texto: "Lá ele do grupo", fala: "Autor das frases mais questionáveis do ano." },
      { id: "escravo-clt", texto: "Escravo CLT do grupo", fala: "Quem mais trabalha, ou quem mais reclama do trabalho." },
      { id: "estiloso", texto: "Mais estiloso do grupo", fala: "Sempre bem vestido. Camisa de time não conta." },
      { id: "chato", texto: "Mais chato do grupo", fala: "O reclamão oficial. Ele sabe que é." },
      { id: "topa-nada", texto: "Topa nada do grupo", fala: "Hoje não vai dar, galera." },
      { id: "topa-tudo", texto: "Topa tudo do grupo", fala: "Chamou, foi." },
      { id: "vagabundo", texto: "Vagabundo do grupo", fala: "O mais folgado. Trabalhar que é bom, nada." },
      { id: "sabe-tudo", texto: "Sabe tudo do grupo", fala: "Tem opinião sobre tudo, inclusive sobre este voto." },
      { id: "amado", texto: "Mais amado do grupo", fala: "O Leo leva desde 2023. Será que perde o posto?" },
      {
        id: "role", texto: "Rolê do ano", fala: "Só os mais fortes chegaram até aqui.",
        opcoes: [
          { id: "comida-di-buteco", icone: "🚐", nome: "Comida di Buteco do Didicos", detalhe: "Seis bares num dia, com van, camisa e boné (18/04)" },
          { id: "carnaval", icone: "🎭", nome: "Carnaval Didicos" },
          { id: "detona-carnaval", icone: "🎉", nome: "Detona no Carnaval" },
          { id: "niver-detona", icone: "🎂", nome: "Aniversários no Detona" },
          { id: "niver-cla", icone: "🎸", nome: "Aniversário no Clã", detalhe: "Com banda e o baixo quebrado (26/09)" },
        ],
      },
      {
        id: "bar", texto: "Bar do ano", fala: "Aquele em que o garçom já sabe o seu nome.",
        opcoes: [
          { id: "detona", icone: "🍺", nome: "Detona", detalhe: "7 idas confirmadas" },
          { id: "mercado-novo", icone: "🏬", nome: "Mercado Novo", detalhe: "5 idas" },
          { id: "padrin", icone: "🫶", nome: "Padrin", detalhe: "2 idas, mas é o bar de que o grupo fala com mais carinho" },
          { id: "sava", icone: "🍸", nome: "Savá", detalhe: "2 idas" },
          { id: "sete-lendas", icone: "🐉", nome: "7 Lendas", detalhe: "3 idas" },
        ],
      },
      {
        id: "acontecimento", texto: "Acontecimento do ano", fala: "O ano foi longo.",
        opcoes: [
          { id: "noivado", icone: "💍", nome: "O noivado do Daniel Costa", detalhe: "11/07" },
          { id: "todeschi-solteiro", icone: "💔", nome: "Todeschi solteiro", detalhe: "Depois de três anos" },
          { id: "gta-vi", icone: "🎮", nome: "GTA VI", detalhe: "19/11" },
          { id: "discordidicos", icone: "🎧", nome: "Discordidicos" },
          { id: "picibula", icone: "👯", nome: "Picibula" },
        ],
      },
    ],
  },
];

// Terceira votação: Didicos Analytics. Cada pessoa dá duas notas de 0 a 10 para cada um dos outros.
// min e max: o que aparece nas pontas da régua.
const EIXOS = [
  { id: "presenca", curto: "Presença", titulo: "Presença nos rolês", min: "nunca aparece", max: "não perde um rolê" },
  { id: "resenha", curto: "Resenha", titulo: "Qualidade da resenha", min: "resenha fraca", max: "resenha de elite" },
];
// Os quatro cantos do gráfico (analytics/index.html). A linha que divide cada eixo é a média do grupo.
const QUADRANTES = [
  { presenca: "alta", resenha: "alta", icone: "🐐", nome: "Ídolo do grupo" },
  { presenca: "baixa", resenha: "alta", icone: "💎", nome: "Craque de vidro" },
  { presenca: "alta", resenha: "baixa", icone: "🪑", nome: "Cumpridor de tabela" },
  { presenca: "baixa", resenha: "baixa", icone: "👻", nome: "Ex-Didico em atividade" },
];
const BLOCOS_ANALYTICS = [
  {
    id: "analytics",
    tema: "analytics",
    selo: "Dados",
    titulo: "Didicos Analytics 2026",
    abertura: "Duas notas de 0 a 10 para cada Didico, menos você: presença nos rolês e qualidade da resenha. A média de cada um vira um ponto no gráfico, que sai no dia do Awards. Os cantos: 🐐 Ídolo do grupo, 💎 Craque de vidro, 🪑 Cumpridor de tabela e 👻 Ex-Didico em atividade.",
    // Uma "pergunta" por integrante. alvo: quem recebe as notas (ninguém avalia a si mesmo).
    perguntas: MEMBROS.map((m) => ({ id: m.id, alvo: m.id, nota: true, texto: m.nome })),
  },
];

// As votações que aparecem na capa. Didicos Awards é o conjunto das duas. id: vai junto com o voto, para a função saber em qual gaveta guardar.
// saideira: mostra as duas perguntas finais (palpite e categoria que faltou).
// escolhas: quantos nomes por categoria. 3 (padrão) é o pódio de ouro, prata e bronze; 1 é voto único.
const VOTACOES = [
  {
    id: "awards", icone: "🐊", titulo: "Quem é mais provável de…", descricao: "Quem é mais provável de… e os Vorcaro Awards.",
    blocos: BLOCOS, saideira: true,
    aviso: "🐊🍻 Já votei em Quem é mais provável de… no Didicos Awards 2026. E você, vai deixar os outros decidirem quem é o mais criminoso do grupo?",
  },
  {
    id: "classicas", icone: "🏆", titulo: "Clássicos do Ano", descricao: "O chato, o fofoqueiro, o topa tudo, o rolê, o bar e o acontecimento do ano.",
    blocos: BLOCOS_CLASSICAS, escolhas: 1,
    aviso: "🏆🍻 Já votei nos Clássicos do Ano do Didicos Awards 2026. Falta você escolher o mais chato do grupo.",
  },
  {
    id: "analytics", icone: "📊", titulo: "Didicos Analytics", descricao: "Notas de presença e de resenha para cada um.",
    blocos: BLOCOS_ANALYTICS,
    aviso: "📊🍻 Já dei minhas notas no Didicos Analytics 2026. Vem ver em qual canto do gráfico você vai parar.",
  },
];
