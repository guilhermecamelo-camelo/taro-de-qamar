// O roteiro da cerimônia dos Clássicos do Ano (Didicos_Awards_2026_Roteiro_Classicos.pdf, do Dani).
// Cada categoria com roteiro tem dois passos no telão (resultados/telao.js):
//   1. título e frase, com uma trilha de tensão em loop (audio/tensao-teatro, -cinema ou -circo, uma de cada vez);
//   2. a montagem de IA do vencedor (img/ID.jpg, .png ou .webp) e a música da categoria (audio/ID.mp3), juntas.
//      A montagem fica sozinha uns 7 s (um clique antecipa); depois vai para a esquerda e o pódio, com votos e
//      causos, entra à direita, na mesma tela. A música segue, sem reiniciar.
// A música não repete e some aos poucos depois de "dur" segundos. Avançar para a próxima categoria corta o som.
// Exceções: desdeTela1 (a música da categoria já toca na tela 1, sem suspense) e tela3 (outro áudio quando o pódio entra).
// Categoria dos Clássicos sem roteiro (rolê, bar, acontecimento) é simples: título com suspense, depois o pódio
// com uma das trilhas de pódio (audio/podio-teatro, -cinema ou -circo, em revezamento). Elas abrem a cerimônia; as do roteiro vêm depois, na ordem do roteiro.
// titulo: quando o nome no roteiro é outro que o da votação. No telão, os títulos do roteiro saem em caixa alta, como no PDF.
// "cena" e "trilha" são só referência para quem gera as montagens e as músicas (ver MUSICAS.md).
const ROTEIRO = {
  alcoolatra: {
    frase: "Bebe socialmente. O problema é que socializa demais.", dur: 25,
    cena: "O vencedor no lugar de Leonardo DiCaprio na cena do brinde de O Grande Gatsby, com taça, traje e cenário.",
    trilha: "Beber, Cair e Levantar",
  },
  fofoqueiro: {
    frase: "Não é fofoca, é jornalismo investigativo.", dur: 25,
    cena: "Léo Dias e o vencedor lado a lado, como dupla de apresentadores de um programa de fofocas, comentando uma notícia bombástica.",
    trilha: "Tema da Pantera Cor-de-Rosa",
  },
  gala: {
    frase: "Enquanto uns precisam de papo, outros só precisam existir.", dur: 25,
    cena: "Capa da revista Vogue com o vencedor sem camisa, em pose de ensaio editorial sofisticado.",
    trilha: "Careless Whisper",
  },
  humorista: {
    frase: "Seu compromisso com a piada é maior que com a própria reputação.", dur: 15, tela3: "tetra",
    cena: "O vencedor como o Coringa de Joaquin Phoenix no programa de Murray Franklin, com maquiagem, terno vermelho e cenário.",
    trilha: "Tema de A Praça é Nossa; na tela 3, o \"É TETRA! É TETRA!\" (audio/tetra.mp3)",
  },
  lacrador: {
    frase: "Onde existe uma problematização, existe uma oportunidade.", dur: 25,
    cena: "O vencedor discursando na Assembleia Geral da ONU, atrás do púlpito, com expressão séria e indignada.",
    trilha: "Born This Way",
  },
  "maria-da-moda": {
    frase: "Se mau gosto fosse crime, pegaria prisão perpétua.", dur: 25,
    cena: "O vencedor como Agostinho Carrara, de A Grande Família, ao lado do táxi, com estampas extravagantes e pose confiante.",
    trilha: "I'm Too Sexy",
  },
  "la-ele": {
    titulo: "Prêmio lá ele do grupo",
    frase: "A quinta série nunca acabou.", dur: 25,
    cena: "O meme de Leonardo DiCaprio apontando para a televisão em Era Uma Vez em... Hollywood, com o vencedor no lugar do ator.",
    trilha: "Lá Ele",
  },
  "escravo-clt": {
    frase: "Nasceu para viver. Foi contratado para trabalhar.", dur: 25,
    cena: "O vencedor no computador, num escritório vazio à noite, esgotado, luzes apagadas e a luz do monitor no rosto.",
    trilha: "Admirável Gado Novo",
  },
  estiloso: {
    frase: "Enquanto uns se vestem, outros montam um conceito.", dur: 25,
    cena: "O vencedor como Thomas Shelby, de Peaky Blinders: terno de três peças, sobretudo e boina, nas ruas de Birmingham dos anos 1920.",
    trilha: "SexyBack",
  },
  chato: {
    frase: "Se ninguém pediu a opinião dele, melhor ainda.", dur: 25,
    cena: "O vencedor como Quico, do Chaves: uniforme de marinheiro, boné colorido e expressão emburrada, na vila.",
    trilha: "Tema de abertura do Chaves",
  },
  "topa-nada": {
    frase: "O maior colecionador de convites recusados.", dur: 25,
    cena: "O meme de Homer Simpson sumindo no arbusto, com o vencedor em versão realista, meio escondido na vegetação.",
    trilha: "All By Myself",
  },
  "topa-tudo": {
    frase: "A personificação do “bora” em dose dupla.", dur: 25,
    cena: "Os dois vencedores ao lado de Ronaldinho Gaúcho num pagode, sorrindo e segurando cervejas. Ronaldinho no centro.",
    trilha: "Deixa a Vida Me Levar",
  },
  vagabundo: {
    frase: "O inimigo natural da carteira de trabalho.", dur: 25,
    cena: "O vencedor deitado numa rede na praia, de óculos escuros, tomando água de coco, em absoluta tranquilidade.",
    trilha: "Malandragem Dá um Tempo",
  },
  "sabe-tudo": {
    frase: "O conhecimento é infinito. A humildade é opcional.", dur: 30, desdeTela1: true,
    cena: "A Escola de Atenas, de Rafael, com o vencedor no centro ensinando filosofia a Platão e Aristóteles.",
    trilha: "Tema do Show do Milhão, desde a tela 1",
  },
  amado: {
    frase: "Se os Didicos fossem uma religião, ele seria o santo padroeiro.", dur: 30,
    cena: "A comemoração de Messi na Copa de 2022, com o vencedor de camisa da Argentina nos ombros dos jogadores, com a taça e confete dourado.",
    trilha: "I Will Always Love You",
  },
};
