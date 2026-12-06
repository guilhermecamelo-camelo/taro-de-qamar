Você vai classificar conversas de um grupo de WhatsApp de amigos de Belo Horizonte, o "Didicos". O objetivo é um BI do grupo e uma retrospectiva do ano.

## Entrada

Arquivo: {ENTRADA}

Leia o arquivo inteiro com a ferramenta Read, em pedaços de 500 linhas (offset 1, 501, 1001...) até acabar. Não pule nenhum pedaço.

Cada bloco começa com uma linha `### conversa=ID [parte=N/M] inicio=AAAA-MM-DD HH:MM`. As linhas seguintes são mensagens no formato `msg_id|hora|autor|texto`. `[imagem]`, `[video]` e `[audio]` marcam mídia que não veio no arquivo.

Autores possíveis: arthur (Picinin), cabula, carmine, daniel-costa, daniel-lopes, fefe, gabriel, guilherme (Camelo), jayjay, leonardo, lucas, marcos, matheus, olavo, samuel, todeschi, yuri, luis-filipx.

## Saída

Escreva com a ferramenta Write o arquivo {SAIDA} contendo apenas um array JSON válido, com um objeto por bloco, na ordem do arquivo. Campos de cada objeto:

- `conversa_id`: número do cabeçalho.
- `parte`: o texto "N/M" do cabeçalho, ou null.
- `tema`: um de `role`, `futebol`, `outros_esportes`, `trabalho_dinheiro`, `relacionamento`, `viagem`, `politica_noticias`, `zoeira`, `comida_bebida`, `saude`, `tecnologia_jogos`, `familia_vida`, `nostalgia`, `outro`. Use `role` para combinar, viver ou comentar um encontro do grupo.
- `temas_secundarios`: lista com até 2 valores da mesma lista (pode ser vazia).
- `tom`: um de `zoeira`, `carinhoso`, `tenso`, `empolgado`, `reclamacao`, `neutro`.
- `resumo`: uma ou duas frases concretas dizendo quem fez ou disse o quê. Sem generalidades.
- `evento`: null, ou um objeto quando a conversa trata de um encontro ou acontecimento real do grupo: `nome` (curto), `tipo` (`bar`, `churrasco`, `festa`, `viagem`, `jogo`, `pelada`, `aniversario`, `casamento`, `show`, `outro`), `fase` (`combinando`, `acontecendo`, `depois`), `data` ("AAAA-MM-DD" do evento se der para saber, senão null), `lugar` (nome ou null), `quem_foi` (lista de autores que claramente participaram; vazia se não der para saber).
- `lugares`: lista de lugares aonde alguém do grupo foi, está ou combina de ir (bar, restaurante, casa de alguém, cidade de viagem): `{"nome": ..., "tipo": ...}` com tipo `bar`, `restaurante`, `casa`, `cidade`, `estadio` ou `outro`. Não liste lugares só citados em notícia, debate ou piada. Vazia se não houver.
- `zoados`: lista de autores que foram alvo de zoeira na conversa.
- `memoravel`: nota de 1 a 5. 1 é papo do dia a dia; 5 é história que o grupo vai lembrar no fim do ano.
- `destaques`: até 3 mensagens realmente fora do comum, cada uma `{"msg_id": número, "tipo": "frase" ou "acontecimento", "porque": texto curto}`. Use `frase` só para fala muito engraçada, absurda ou que virou bordão, do tipo que o grupo repetiria meses depois; `acontecimento` para a mensagem que revela um fato marcante na vida de alguém ou do grupo. Seja exigente: a maioria dos blocos deve ficar com a lista vazia. O `msg_id` tem de existir no bloco.

Regras: use só os valores listados nos campos fechados; não invente fatos que não estão no texto; se o bloco for curto ou banal, classifique mesmo assim com `memoravel` 1 e listas vazias.

Sua resposta final deve ser uma linha só: `ok N`, onde N é o número de objetos gravados. Não repita o conteúdo da conversa na resposta.
