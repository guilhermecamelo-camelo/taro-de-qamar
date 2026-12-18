# Cerimônia: músicas e montagens

O telão (`resultados/` → 📺 Telão) procura os arquivos desta pasta pelo nome. O que faltar não trava a
cerimônia: sem montagem, a tela 2 mostra o boneco do vencedor; sem música, a tela segue em silêncio.

```
cerimonia/
  audio/tensao-*.mp3      as 3 trilhas de tensão da tela 1 (teatro, cinema, circo), em loop e em revezamento
  audio/podio-*.mp3       as 3 trilhas do pódio das categorias simples (teatro, cinema, circo), em revezamento
  audio/tetra.mp3         tela 3 do Humorista
  audio/ID.mp3            a música de cada categoria do roteiro
  img/ID.jpg              a montagem de IA de cada categoria (.jpg, .png ou .webp)
```

Para testar sem os votos de verdade: `resultados/?demo=1` → 📺 Telão.

## Músicas no ElevenLabs (Music)

As faixas já foram geradas pela API (18/12) com os prompts abaixo e estão em `audio/`, com o volume igualado. Para refazer uma, apague o arquivo e gere de novo com o mesmo prompt.

As músicas originais têm direitos autorais, e o ElevenLabs recusa nomes de artistas e de músicas no
pedido. Por isso cada prompt descreve o estilo da trilha do roteiro, com letra própria em português.

Como gerar:

- **Duração:** 30 s (15 s no Humorista).
- **Começo:** todos os prompts já pedem para começar direto no refrão. Assim não é preciso cortar o arquivo.
- **Corte no telão:** a música some aos poucos no tempo do roteiro (25 s, 15 s ou 30 s), mesmo que o arquivo seja mais longo.
- **Arquivo:** baixe em MP3 e salve com o nome da coluna "Arquivo".

| Arquivo | Categoria | Referência do Dani |
|---|---|---|
| `tensao-teatro.mp3`, `tensao-cinema.mp3`, `tensao-circo.mp3` | tela 1, uma por categoria em revezamento | trilha padrão de suspense |
| `podio-teatro.mp3`, `podio-cinema.mp3`, `podio-circo.mp3` | pódio das categorias simples, em revezamento | (fanfarra) |
| `alcoolatra.mp3` | Alcoólatra | Beber, Cair e Levantar |
| `fofoqueiro.mp3` | Fofoqueiro | Pantera Cor-de-Rosa |
| `gala.mp3` | Galã | Careless Whisper |
| `humorista.mp3` | Humorista | A Praça é Nossa |
| `tetra.mp3` | Humorista, tela 3 | "É TETRA!" do Galvão |
| `lacrador.mp3` | Lacrador | Born This Way |
| `maria-da-moda.mp3` | Lei Maria da Moda | I'm Too Sexy |
| `la-ele.mp3` | Lá ele | Lá Ele |
| `escravo-clt.mp3` | Escravo CLT | Admirável Gado Novo |
| `estiloso.mp3` | Mais estiloso | SexyBack |
| `chato.mp3` | Mais chato | Tema do Chaves |
| `topa-nada.mp3` | Topa nada | All By Myself |
| `topa-tudo.mp3` | Topa tudo | Deixa a Vida Me Levar |
| `vagabundo.mp3` | Vagabundo | Malandragem Dá um Tempo |
| `sabe-tudo.mp3` | Sabe tudo | Show do Milhão (toca desde a tela 1) |
| `amado.mp3` | Mais amado | I Will Always Love You |

### Tensão e pódio (teatro, cinema, circo)
As seis trilhas que se revezam no telão, para a cerimônia não repetir a mesma música. Tensão com 40 s (em loop), pódio com 30 s.

- `tensao-teatro.mp3`: Theatrical suspense underscore for a stage award ceremony, instrumental. Tremolo strings, low cellos creeping, soft timpani rolls, a music-box celesta motif, the feeling of a velvet curtain about to rise. Building tension, no resolution, no ending hit, so it can loop.
- `tensao-cinema.mp3`: Cinematic movie-trailer suspense, instrumental. Deep pulsing synth bass, ticking clock, rising string ostinato, distant brass braams, heartbeat drum, Hollywood thriller tension. No resolution, no final hit, so it can loop.
- `tensao-circo.mp3`: Circus suspense before a death-defying act, instrumental. Long snare drum roll under the big top, low tuba and bassoon sneaking, eerie calliope organ, cymbal swells, the audience holding its breath. No resolution, no final hit, so it can loop.
- `podio-teatro.mp3`: Grand theatrical finale for a stage show, instrumental. Full orchestra curtain-call fanfare, triumphant brass, crashing cymbals, then a joyful waltz with thunderous applause and bravos. Starts immediately on the fanfare, no intro.
- `podio-cinema.mp3`: Triumphant Hollywood award-winner orchestral theme, instrumental. Soaring strings and heroic French horns, big timpani, epic movie-ending victory feeling, like walking up to receive the golden statue. Starts immediately on the main theme, no intro.
- `podio-circo.mp3`: Triumphant circus march after the grand act, instrumental. Fast galop with brass band, trumpets, tuba, snare and cymbals, calliope flourishes, crowd cheering under the big top. Starts immediately on the march, no intro.

### alcoolatra.mp3
> Upbeat Brazilian sertanejo universitário party song, male duo vocals, accordion, acoustic guitar, crowd singing along at a bar. Start immediately on the chorus, no intro. Lyrics in Brazilian Portuguese:
> "Mais uma, garçom, que a noite é uma criança / o copo nunca seca e a resenha não descansa / tropeça, levanta, e pede a saideira / amanhã eu paro… semana que vem, segunda-feira"

### fofoqueiro.mp3
> Sneaky cool jazz, instrumental. Sly tenor saxophone melody tiptoeing over walking upright bass, brushed drums and finger snaps, comedic spy-detective mood. Start directly on the saxophone melody, no intro. 30 seconds.

### gala.mp3
> Smooth 1980s pop ballad, instrumental. Opens straight on a sultry, iconic-sounding alto saxophone solo over soft synth pads, gated reverb drums and fretless bass. Romantic, slow, cheesy-seductive. No intro. 30 seconds.

### humorista.mp3
> Cheerful Brazilian 1980s TV comedy variety-show opening theme, instrumental. Bouncy brass band, tuba, snare, slide whistle accents, live studio audience laughter. Start immediately on the main theme. 15 seconds.

### tetra.mp3
Usar o áudio original do Galvão, se tiver o arquivo. Se não tiver, gerar no ElevenLabs **Sound Effects** (não no Music):
> Brazilian football TV narrator screaming in ecstasy "É tetra! É tetra!", stadium crowd erupting, fireworks.

### lacrador.mp3
> Empowering electro-pop dance anthem, powerful female lead vocal, pounding four-on-the-floor beat, big synth stabs, 120 BPM. Start immediately on the chorus, no intro. Lyrics in Brazilian Portuguese:
> "Eu tenho um ponto de vista e você vai ouvir / cada problema é a chance de eu discursar aqui / levanta a bandeira, desce do salto, não / o mundo tá errado e a culpa é do patrão"

### maria-da-moda.mp3
> Campy early-1990s dance-pop, deadpan spoken male vocals, funky bassline, drum machine, catwalk vibe. Start immediately on the hook. Lyrics in Brazilian Portuguese, spoken:
> "Estampa com estampa, xadrez com floral / meia com sandália, tendência mundial / eu desfilo na calçada, o trânsito para / ninguém entende… é porque é moda cara"

### la-ele.mp3
> Catchy Brazilian brega-funk / piseiro party track, male vocal with crowd shouts, keyboard riff, punchy beat. Start immediately on the chorus. Lyrics in Brazilian Portuguese:
> "Lá ele! Lá ele! Falou besteira de novo / lá ele! lá ele! A quinta série é o povo / manda no grupo, apaga e é pior / o print tá salvo, meu amor"

### escravo-clt.mp3
> Melancholic Brazilian MPB folk song, male baritone vocal, viola caipira and accordion, slow baião rhythm, choir of tired voices on the chorus. Start immediately on the chorus. Lyrics in Brazilian Portuguese:
> "Bate o ponto, bate o ponto, de segunda a sexta-feira / o boleto vem primeiro e o sonho fica na esteira / reunião que vira e-mail, e-mail que vira reunião / o fim de semana passa, e lá vem segunda, irmão"

### estiloso.mp3
> Mid-2000s electro-funk pop, distorted synth bass, beatbox-style drums, swaggering male falsetto vocal. Start immediately on the first verse with the beat. Lyrics in Brazilian Portuguese:
> "Chegou o estilo, abre a pista / terno de três peças, boina e conquista / ele não se veste, ele monta um conceito / passa na calçada e todo mundo dá um jeito"

### chato.mp3
> Playful vintage Latin American children's TV sitcom opening theme, instrumental. Bouncy xylophone and toy organ melody, oom-pah tuba, light percussion, innocent and mischievous. Start immediately on the main melody. 30 seconds.

### topa-nada.mp3
> Dramatic 1990s power ballad, solo piano and lush strings, emotional female diva vocal building to a huge sustained high note on the chorus. Start immediately on the dramatic chorus. Lyrics in Brazilian Portuguese:
> "Sozinho… mais um convite recusado / sozinho… o grupo saiu e eu fiquei deitado / hoje não vai dar… / hoje não vai daaar"

### topa-tudo.mp3
> Happy Brazilian pagode / samba de roda, cavaquinho, pandeiro, surdo, banjo, group singing and clapping at a backyard party. Start immediately on the chorus. Lyrics in Brazilian Portuguese:
> "Chamou, eu vou, nem pergunto pra onde é / se tem roda de samba eu chego de pé / segunda, terça, quarta, tanto faz / o bora é comigo e eu bebo é mais"

### vagabundo.mp3
> Laid-back Brazilian samba de malandro, cuíca, cavaquinho, pandeiro, relaxed male vocal with a smile. Start immediately on the chorus. Lyrics in Brazilian Portuguese:
> "Segunda-feira é feriado pra quem sabe descansar / na rede eu tô deitado, o patrão pode esperar / carteira de trabalho tá guardada na gaveta / malandro que é malandro não acorda nem com corneta"

### sabe-tudo.mp3
> Dramatic late-1990s Brazilian TV quiz show theme, instrumental. Big synth brass fanfare, orchestral hits, tense ticking, glittery millionaire-game-show mood. Starts immediately on the main fanfare. 30 seconds.

### amado.mp3
> Epic soul power ballad climax, instrumental pause then a huge female vocal enters on the final chorus with a key change, drums crash in, gospel choir. Start immediately on that explosive final chorus. Lyrics in Brazilian Portuguese:
> "E eu… vou te amar pra sempre, irmão / no grupo, no bar e no coração / e eu… vou te amar até o fim / os Didicos inteiros cantando assim"

## Montagens de IA

Uma por categoria do roteiro. Usar a foto do vencedor como referência do rosto e salvar como `img/ID.jpg`.
As cenas abaixo são as do roteiro do Dani, também em `roteiro.js`.

| Arquivo | Cena |
|---|---|
| `img/alcoolatra.jpg` | O vencedor no lugar de Leonardo DiCaprio no brinde de O Grande Gatsby, com taça, traje e cenário |
| `img/fofoqueiro.jpg` | Léo Dias e o vencedor lado a lado, apresentando um programa de fofocas |
| `img/gala.jpg` | Capa da Vogue com o vencedor sem camisa, em ensaio editorial |
| `img/humorista.jpg` | O vencedor como o Coringa de Joaquin Phoenix no programa de Murray Franklin |
| `img/lacrador.jpg` | O vencedor discursando na Assembleia Geral da ONU, sério e indignado |
| `img/maria-da-moda.jpg` | O vencedor como Agostinho Carrara, ao lado do táxi, com estampas extravagantes |
| `img/la-ele.jpg` | O meme do DiCaprio apontando para a TV, em Era Uma Vez em... Hollywood |
| `img/escravo-clt.jpg` | O vencedor no computador, no escritório vazio à noite, iluminado pelo monitor |
| `img/estiloso.jpg` | O vencedor como Thomas Shelby, em Birmingham dos anos 1920 |
| `img/chato.jpg` | O vencedor como Quico, do Chaves, emburrado na vila |
| `img/topa-nada.jpg` | O meme do Homer sumindo no arbusto, com o vencedor em versão realista |
| `img/topa-tudo.jpg` | Os dois vencedores com Ronaldinho Gaúcho num pagode, segurando cervejas |
| `img/vagabundo.jpg` | O vencedor deitado na rede na praia, de óculos escuros, com água de coco |
| `img/sabe-tudo.jpg` | A Escola de Atenas, com o vencedor no centro ensinando Platão e Aristóteles |
| `img/amado.jpg` | O vencedor como Messi na comemoração da Copa de 2022, nos ombros dos jogadores, com a taça |
