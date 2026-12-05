// Tudo que dá para editar sem mexer no resto: quem vota, as perguntas e para onde vão as respostas.

// Cole aqui a URL do Apps Script (ver README). Vazio = modo de teste: nada é enviado.
const ENDPOINT = "";

// id: usado no link pessoal (?eu=id) e na planilha. nome: o que aparece na tela.
// foto: arquivo em fotos/. Sem foto, aparecem as iniciais.
const MEMBROS = [
  { id: "arthur", nome: "Arthur", foto: "arthur.jpg" },
  { id: "cabula", nome: "Cabula", foto: "cabula.jpg" },
  { id: "carmine", nome: "Carmine", foto: "carmine.jpg" },
  { id: "daniel-costa", nome: "Daniel Costa", foto: "daniel-costa.jpg" },
  { id: "daniel-lopes", nome: "Daniel Lopes", foto: "daniel-lopes.jpg" },
  { id: "fefe", nome: "Fefe", foto: "fefe.jpg" },
  { id: "gabriel", nome: "Gabriel", foto: "gabriel.jpg" },
  { id: "guilherme", nome: "Guilherme", foto: "guilherme.jpg" },
  { id: "jayjay", nome: "Jayjay", foto: "jayjay.jpg" },
  { id: "leonardo", nome: "Leonardo", foto: "leonardo.jpg" },
  { id: "lucas", nome: "Lucas", foto: "lucas.jpg" },
  { id: "marcos", nome: "Marcos", foto: "" },
  { id: "matheus", nome: "Matheus", foto: "matheus.jpg" },
  { id: "olavo", nome: "Olavo", foto: "olavo.jpg" },
  { id: "samuel", nome: "Samuel", foto: "samuel.jpg" },
  { id: "todeschi", nome: "Todeschi", foto: "todeschi.jpg" },
  { id: "yuri", nome: "Yuri", foto: "yuri.jpg" },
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
