// Tarô de Qamar: conteúdo das cartas (22 Arcanos Maiores).
//
// COMO EDITAR
// Cada carta tem dois lados: "normal" e "invertida". Cada lado tem:
//   simbolo    significado simbólico resumido desta orientação (até ~8 palavras)
//   status     "rascunho" | "em-revisao" | "aprovado" | "indefinido"
//   tipo       "magia" (magia do Livro do Jogador) | "proprio" (efeito homebrew)
//   magia      nome da magia, em português como no livro (só se tipo = "magia")
//   pagina     página do Livro do Jogador (só se tipo = "magia")
//   alcance    alcance da magia ou do efeito
//   duracao    duração da magia ou do efeito
//   concentracao  true ou false
//   efeito     texto completo do efeito, como aparece na tela
//
// "indefinido" = o efeito ainda não foi criado. O app mostra "Efeito ainda não definido"
// e não oferece o botão Escolher. Nesse caso basta preencher simbolo e status.
// Um lado com status diferente de "indefinido" precisa de tipo, efeito, alcance,
// duracao e concentracao. Tipo "magia" também exige magia e pagina.
//
// Depois de editar, rode: node --test tests/

window.CARTAS = [
  {
    numero: 0,
    nome: "O Louco",
    normal: { simbolo: "Começo livre, salto no desconhecido, inocência", status: "indefinido" },
    invertida: { simbolo: "Imprudência, hesitação, medo de partir", status: "indefinido" },
  },
  {
    numero: 1,
    nome: "O Mago",
    normal: { simbolo: "Vontade concentrada, recursos à mão, ação", status: "indefinido" },
    invertida: { simbolo: "Talento desperdiçado, manipulação, truque vazio", status: "indefinido" },
  },
  {
    numero: 2,
    nome: "A Sacerdotisa",
    normal: { simbolo: "Intuição, segredo, saber silencioso", status: "indefinido" },
    invertida: { simbolo: "Segredo revelado, intuição ignorada, silêncio que pesa", status: "indefinido" },
  },
  {
    numero: 3,
    nome: "A Imperatriz",
    normal: { simbolo: "Fertilidade, abundância, cuidado e criação", status: "indefinido" },
    invertida: { simbolo: "Dependência, sufocamento, criatividade bloqueada", status: "indefinido" },
  },
  {
    numero: 4,
    nome: "O Imperador",
    normal: { simbolo: "Ordem, autoridade, estrutura firme", status: "indefinido" },
    invertida: { simbolo: "Tirania, rigidez, poder mal usado", status: "indefinido" },
  },
  {
    numero: 5,
    nome: "O Hierofante",
    normal: { simbolo: "Tradição, ensino, códigos compartilhados", status: "indefinido" },
    invertida: { simbolo: "Dogma quebrado, rebeldia, caminho próprio", status: "indefinido" },
  },
  {
    numero: 6,
    nome: "Os Enamorados",
    normal: { simbolo: "Escolha do coração, união, valores em jogo", status: "indefinido" },
    invertida: { simbolo: "Desarmonia, escolha adiada, laço partido", status: "indefinido" },
  },
  {
    numero: 7,
    nome: "A Carruagem",
    normal: { simbolo: "Vontade em movimento, vitória pela disciplina", status: "indefinido" },
    invertida: { simbolo: "Direção perdida, força dispersa, avanço travado", status: "indefinido" },
  },
  {
    numero: 8,
    nome: "A Força",
    normal: { simbolo: "Coragem serena, domínio de si, paciência", status: "indefinido" },
    invertida: { simbolo: "Impulso sem freio, insegurança, força contida", status: "indefinido" },
  },
  {
    numero: 9,
    nome: "O Eremita",
    normal: { simbolo: "Introspecção, busca interior, luz de lamparina", status: "indefinido" },
    invertida: { simbolo: "Isolamento, retiro forçado, fuga de si", status: "indefinido" },
  },
  {
    numero: 10,
    nome: "A Roda da Fortuna",
    normal: { simbolo: "Virada do destino, ciclo, sorte que gira", status: "indefinido" },
    invertida: { simbolo: "Azar passageiro, resistência à mudança, ciclo preso", status: "indefinido" },
  },
  {
    numero: 11,
    nome: "A Justiça",
    normal: { simbolo: "Equilíbrio, verdade, consequência justa", status: "indefinido" },
    invertida: { simbolo: "Injustiça, parcialidade, verdade evitada", status: "indefinido" },
  },
  {
    numero: 12,
    nome: "O Enforcado",
    normal: { simbolo: "Suspensão, nova perspectiva, sacrifício voluntário", status: "indefinido" },
    invertida: { simbolo: "Impaciência, estagnação, sacrifício inútil", status: "indefinido" },
  },
  {
    numero: 13,
    nome: "A Morte",
    normal: { simbolo: "Fim de ciclo, transformação, passagem", status: "indefinido" },
    invertida: { simbolo: "Resistência à mudança, estagnação, medo do fim", status: "indefinido" },
  },
  {
    numero: 14,
    nome: "A Temperança",
    normal: { simbolo: "Moderação, cura, fluxo entre opostos", status: "indefinido" },
    invertida: { simbolo: "Excesso, desequilíbrio, impaciência", status: "indefinido" },
  },
  {
    numero: 15,
    nome: "O Diabo",
    normal: { simbolo: "Apego, tentação, amarras voluntárias", status: "indefinido" },
    invertida: { simbolo: "Libertação, quebra de correntes, consciência do vício", status: "indefinido" },
  },
  {
    numero: 16,
    nome: "A Torre",
    normal: { simbolo: "Ruptura súbita, queda de falsas certezas", status: "indefinido" },
    invertida: { simbolo: "Desastre evitado, medo da mudança, colapso lento", status: "indefinido" },
  },
  {
    numero: 17,
    nome: "A Estrela",
    normal: { simbolo: "Esperança, cura, fé no porvir", status: "indefinido" },
    invertida: { simbolo: "Desânimo, fé abalada, esperança suspensa", status: "indefinido" },
  },
  {
    numero: 18,
    nome: "A Lua",
    normal: { simbolo: "Ilusão, medo, o que se esconde", status: "indefinido" },
    invertida: { simbolo: "Verdade emergindo, ilusões que se dissipam", status: "indefinido" },
  },
  {
    numero: 19,
    nome: "O Sol",
    normal: { simbolo: "Alegria, clareza, vitalidade", status: "indefinido" },
    invertida: { simbolo: "Brilho ofuscado, otimismo excessivo, luz fraca", status: "indefinido" },
  },
  {
    numero: 20,
    nome: "O Julgamento",
    normal: { simbolo: "Despertar, chamado, acerto de contas", status: "indefinido" },
    invertida: { simbolo: "Autocrítica, chamado ignorado, recomeço hesitante", status: "indefinido" },
  },
  {
    numero: 21,
    nome: "O Mundo",
    normal: { simbolo: "Conclusão, completude, ciclo fechado", status: "indefinido" },
    invertida: { simbolo: "Incompletude, atraso, fechamento que não chega", status: "indefinido" },
  },
];
