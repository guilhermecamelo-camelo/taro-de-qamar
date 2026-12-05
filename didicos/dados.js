// Tudo que dá para editar sem mexer no resto: quem vota, as perguntas e para onde vão as respostas.

// Para onde vão os votos: a função api/didicos.js, que grava no banco da Vercel (ver README).
// Vazio = sem banco: o voto sai como código pelo WhatsApp.
const ENDPOINT = "/api/didicos";

// id: usado no link pessoal (?eu=id) e no nome do boneco em sprites/. nome: o que aparece na tela.
const MEMBROS = [
  { id: "arthur", nome: "Arthur" },
  { id: "cabula", nome: "Cabula" },
  { id: "carmine", nome: "Carmine" },
  { id: "daniel-costa", nome: "Daniel Costa" },
  { id: "daniel-lopes", nome: "Daniel Lopes" },
  { id: "fefe", nome: "Fefe" },
  { id: "gabriel", nome: "Gabriel" },
  { id: "guilherme", nome: "Guilherme" },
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
