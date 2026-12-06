// Tudo que dá para editar sem mexer no resto: quem vota, as perguntas e para onde vão as respostas.

// Para onde vão os votos: a função api/didicos.js, que grava no banco da Vercel (ver README).
// Vazio = sem banco: o voto sai como código pelo WhatsApp.
const ENDPOINT = "/api/didicos";

// id: usado no link pessoal (?eu=id) e no nome do boneco em sprites/. nome: o que aparece na tela.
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
];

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
// (icone: o emoji que aparece na carta). Com "livre", a resposta é um texto.
const BLOCOS_CLASSICAS = [
  {
    id: "classicas",
    tema: "trofeu",
    selo: "Tradição",
    titulo: "Categorias Clássicas",
    abertura: "Os troféus de sempre. Do 1 ao 8 você vota na turma; depois vêm o rolê, o bar, o acontecimento e a frase do ano.",
    perguntas: [
      { id: "chato", texto: "Mais chato do grupo", fala: "Vota sem dó. Ele sabe que é." },
      { id: "fofoqueiro", texto: "Fofoqueiro do ano", fala: "Fiquei sabendo que você já sabe em quem votar." },
      { id: "humorista", texto: "Humorista do grupo", fala: "Rir da pessoa também conta." },
      { id: "alcoolatra", texto: "Alcoólatra do ano", fala: "Categoria disputada. Respeita os veteranos." },
      { id: "estiloso", texto: "Mais estiloso do ano", fala: "Camisa de time não é estilo. Ou é?" },
      { id: "topa-tudo", texto: "Topa tudo do grupo", fala: "Chamou, foi." },
      { id: "topa-nada", texto: "Topa nada do grupo", fala: "\"Hoje não vai dar, galera.\"" },
      { id: "vagabundo", texto: "Vagabundo do grupo", fala: "Trabalhar que é bom, nada." },
      {
        id: "role", texto: "Rolê do ano", fala: "Só os mais fortes chegaram até aqui.",
        opcoes: [
          { id: "comida-di-buteco", icone: "🚐", nome: "Comida di Buteco do Didicos", detalhe: "Seis bares num dia, com van, camisa e boné (18/04)" },
          { id: "carnaval", icone: "🎭", nome: "Carnaval Didicos" },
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
      { id: "frase", texto: "Frase do ano", fala: "Vale print, áudio transcrito e grito de bar.", livre: true, rotulo: "Qual foi a frase do ano, e quem falou?" },
    ],
  },
  {
    id: "novas",
    tema: "trofeu",
    selo: "Estreia",
    titulo: "Ideias Novas",
    abertura: "Categoria estreante. Uma só, e é a que mais pesa.",
    perguntas: [
      { id: "mvp", texto: "MVP dos Didicos (Didico do ano)", fala: "Quem carregou o grupo nas costas em 2026?" },
    ],
  },
];

// As votações do menu. id: vai junto com o voto, para a função saber em qual gaveta guardar.
// saideira: mostra as duas perguntas finais (palpite e categoria que faltou).
const VOTACOES = [
  {
    id: "awards", icone: "🐊", titulo: "Didicos Awards", descricao: "Quem é mais provável de… e os Vorcaro Awards.",
    blocos: BLOCOS, saideira: true,
    aviso: "🐊🍻 Já votei no Didicos Awards 2026. E você, vai deixar os outros decidirem quem é o mais criminoso do grupo?",
  },
  {
    id: "classicas", icone: "🏆", titulo: "Clássicos do Ano", descricao: "O chato, o fofoqueiro, o rolê, o bar, a frase e o MVP.",
    blocos: BLOCOS_CLASSICAS,
    aviso: "🏆🍻 Já votei nos Clássicos do Ano dos Didicos. Falta você escolher o mais chato do grupo.",
  },
];
