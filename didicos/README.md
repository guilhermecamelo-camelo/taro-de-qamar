# Didicos Awards 2026

Votação do grupo para a festa de Natal (19/12). Site estático, sem build e sem servidor.

## Como funciona

1. Cada um abre o link, de preferência o pessoal: `…/didicos/?eu=jayjay` (os ids estão em `dados.js`).
2. Depois de dizer quem é, volta para a capa, que passa a mostrar as duas votações: **Quem é mais provável de…** (13 categorias, com o bloco Vorcaro) e **Clássicos do Ano** (18). Cada cartão mostra em qual a pessoa já votou, mesmo que tenha sido em outro aparelho.
3. No Quem é mais provável de…, cada categoria é um pódio: ouro, prata e bronze. Nos Clássicos é um voto só por categoria (`escolhas: 1` em `dados.js`); rolê, bar e acontecimento do ano têm candidatos fixos. Nas duas dá para contar o causo.
4. **Didicos Analytics**: para cada um dos outros 16, duas notas de 0 a 10 (presença nos rolês e qualidade da resenha). Ninguém avalia a si mesmo. Só avança quem tocar nas duas réguas; para dar 5, basta tocar na régua onde ela está.
5. No fim o voto vai para a função `api/didicos.js`, que grava num Redis da Upstash ligado ao projeto na Vercel. Antes de fechar, a pessoa vê a revisão com todas as escolhas e pode editar uma categoria por vez. Depois de fechar, "Editar meus votos" reabre essa revisão, em qualquer aparelho. Quem envia de novo substitui o próprio voto, e o envio anterior fica guardado no histórico.

Ninguém vê o acumulado: a leitura exige uma senha que só existe nas variáveis do projeto na Vercel.

## Ligar o banco (uma vez)

1. Painel da Vercel > projeto > **Storage** > **Create Database** > **Upstash for Redis**, plano grátis. Conecte ao projeto, marcando Production e Preview.
2. **Settings > Environment Variables**: crie `DIDICOS_SENHA` com uma senha sua, também em Production e Preview.
3. Faça um novo deploy (Deployments > Redeploy) para as variáveis valerem.

## Apurar

Abra no navegador `…/api/didicos?senha=SUA_SENHA`. Sai o JSON com todas as cédulas do Quem é mais provável de… e a lista de quem já votou. Para os Clássicos do Ano, acrescente `&votacao=classicas`. Salve como `votos.json` e `votos-classicas.json` (ficam fora do Git).

Sem senha, a função só responde a situação de cada pessoa em cada votação (`…/api/didicos?painel=1`: quem começou e quem fechou), nunca o voto. É isso que alimenta o painel "Quem já votou" no fim da capa, aberto para todos. "Começou" é marcado no primeiro voto que a pessoa dá numa votação. Quem ainda não terminou tem um botão "Cobrar", que abre o WhatsApp com a mensagem pronta e o link pessoal da pessoa; quem clica escolhe para qual conversa mandar (o site não guarda telefone de ninguém).

Pontuação sugerida para a apresentação do Quem é mais provável de…: ouro 3, prata 2, bronze 1. Nos Clássicos é contagem simples.

## Histórico de envios

Cada envio fica guardado, na ordem em que chegou: `…/api/didicos?senha=SUA_SENHA&historico=1` (com `&votacao=classicas` ou `&votacao=analytics` para as outras). Os resultados contam só o último envio de cada pessoa; o histórico serve para ver quantas vezes alguém votou e o que mudou. Só existe para envios feitos depois que o histórico entrou no ar.

A edição funciona em qualquer aparelho: quando a pessoa diz quem é, o site busca o voto dela no servidor (`…/api/didicos?cedulas=id`) e abre a revisão já preenchida. **Isso não tem senha nem login.** Quem escolher o nome de outra pessoa vê e pode alterar o voto dela. O acumulado de todos continua só com a senha da apuração, e o histórico mostra se um voto foi trocado.

## Página de resultados

Abra `…/didicos/resultados/` e digite a senha da apuração. A página conta as cédulas das duas votações de categorias e mostra um pódio por categoria, fechado até alguém tocar nele: dá para revelar um por vez na festa. No Quem é mais provável de…, ouro vale 3, prata 2 e bronze 1; nos Clássicos do Ano cada voto vale 1 (de cédula antiga, com três nomes, só conta o primeiro). Empate em pontos é desfeito por quem teve mais primeiros lugares. Os causos aparecem sem o nome de quem escreveu. No topo dá para trocar para a visão **Tabela**: uma linha por categoria, com os três primeiros e os pontos de cada um, sem imagens (`?visao=tabela` já abre nela). Para ensaiar, `…/didicos/resultados/?demo=1` usa votos sorteados.

## Telão da cerimônia

Na página de resultados, **📺 Telão** abre a cerimônia em tela cheia (adaptada do telão do OSPARS). A opção principal é a **Cerimônia completa**: os 7 atos de `cerimonia/SEQUENCIA.md` em sequência, com Em números e o gráfico do Analytics abertos dentro do telão e a música de encerramento só no fim. Os blocos avulsos ficam no menu para repetir ou pular um ato. Cada clique, espaço ou → avança; ← volta sem animação; **P** pausa e retoma a música (para o discurso), **M** corta; Esc sai.

Nos Clássicos, as 15 categorias do roteiro do Dani (`cerimonia/roteiro.js`) têm dois passos: título e frase com uma trilha de tensão, e a revelação: a montagem de IA com a música da categoria fica sozinha uns 7 s e depois divide a tela com o pódio, com votos e causos, sem reiniciar a música. A tensão da tela 1 e a trilha de pódio de reserva revezam entre três versões (teatro, cinema, circo). Os blocos rápidos (o segundo roteiro do Dani: rolê, bar e acontecimento, que abrem os Clássicos, e todas as perguntas do Quem é mais provável de… e do Vorcaro) têm título com suspense e depois o pódio, que entra com a música da categoria, sem montagem: ícones nos Clássicos, bonecos nos outros blocos. No pódio (`resultados/podio.js`), os bonecos entram correndo (`sprites/corre/`), pulam no degrau e comemoram (`sprites/comemora/`) com confete. As imagens e os sons vão em `cerimonia/img/` e `cerimonia/audio/`; os nomes dos arquivos e os prompts do ElevenLabs estão em `cerimonia/MUSICAS.md`. O que faltar não trava nada. `?demo=1` também vale para o telão.

## Gráfico do Didicos Analytics

Abra `…/didicos/analytics/` e digite a senha da apuração. A página tira a média das notas que cada um recebeu e põe as carinhas no gráfico: presença na horizontal, resenha na vertical. A linha de cada eixo é a média do grupo, e os cantos são os quadrantes de `QUADRANTES`, em `dados.js`. Para ensaiar a apresentação sem tocar nos votos, `…/didicos/analytics/?demo=1` mostra o gráfico com notas sorteadas. As cédulas brutas saem em `…/api/didicos?senha=SUA_SENHA&votacao=analytics`.

## Plano B, sem banco

Se o envio falhar, o app oferece mandar o voto como código (`DIDICOS:…`) pelo WhatsApp. Cole os códigos recebidos em `codigos.txt` e rode `node apurar.js codigos.txt`: sai um arquivo por votação. O código é embaralhado em base64, não criptografado: peça para mandarem no privado.

## Editar

Tudo em `dados.js`: nomes, perguntas, candidatos e as falas do jacaré. As votações da capa estão em `VOTACOES`; nos Clássicos, cada candidato de rolê, bar e acontecimento tem um emoji em `icone`. Os bonecos em `sprites/` vêm de uma folha única (grade 6x3, fundo magenta, ordem alfabética dos ids), recortada com `python3 recortar-sprites.py folha.png`. A versão com gorro de Natal fica em `sprites/gorro/` e aparece na primeira rodada do Quem é mais provável de…; o bloco Vorcaro e os Clássicos do Ano usam a versão sem gorro. A capa é animada por `cena.js` em cima do fundo (`fundo-dia.webp` das 6h às 18h, `fundo.webp` à noite): turma espalhada pelo quintal (papo, dança perto da caixa de som, fila do chope) e brindando, mascote que alterna entre a chopeira e a churrasqueira (quadros em `sprites/mascote-*.png`), Papai Noel, fogos (à noite), barcos, carros, jacaré na lagoa, boias na piscina, caixa de som e luzes. As poses de ação (beber, dançar, churrasco, piscina) ficam em `sprites/acoes/` e a lista de quem tem cada uma está em `ACOES`, no `cena.js`. Sem gorro, ainda fora da capa: `sprites/comemora/` (os 17 de frente, braços erguidos) e `sprites/corre/` (3 quadros correndo, para 15 deles; Arthur e Lucas ficaram de fora porque mochila e câmera somem entre os quadros). As poses de brinde ficam em `sprites/brinde/` e `sprites/gorro-brinde/` (mesma folha 6x3; também aparecem no pódio de cada pergunta) e as peças soltas da capa (barcos, carros, Noel, jacarés) saem de `python3 recortar-pecas.py folha.png sprites nome1,nome2,...`. O Lipe entrou depois: vota nas três votações, mas só pode ser votado no Didicos Analytics (`soAnalytics: true` em `MEMBROS`; os candidatos das categorias saem de `VOTAVEIS`). Os bonecos dele vieram de folhas próprias, e na capa ele conduz uma bola quando anda e fica com o pé nela quando para (`bola` em `ACOES`). Quem entrar depois vai sempre no fim de `MEMBROS`: mudar a ordem dos membros ou das perguntas depois que a votação abrir invalida os códigos já enviados.
