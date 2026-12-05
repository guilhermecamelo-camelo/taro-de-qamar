# Didicos Awards 2026

Votação do grupo para a festa de Natal (19/12). Site estático, sem build e sem servidor.

## Como funciona

1. Cada um abre o link, de preferência o pessoal: `…/didicos/?eu=jayjay` (os ids estão em `dados.js`).
2. Em cada uma das 12 categorias monta o pódio: ouro, prata e bronze. Pode contar o causo do ouro.
3. No fim o app gera um código (`DIDICOS:…`) e abre o WhatsApp para mandar no privado do Guilherme. O código é o voto em JSON, embaralhado em base64: não dá para ler a olho nu.

## Apurar

Cole todas as mensagens recebidas num arquivo `codigos.txt` dentro desta pasta e rode:

    node apurar.js codigos.txt

Sai o `votos.json` com as cédulas, quem já votou e quem falta. Voto repetido: vale o último. Os dois arquivos ficam fora do Git.

Pontuação sugerida para a apresentação: ouro 3, prata 2, bronze 1.

## Editar

Tudo em `dados.js`: nomes, perguntas e as falas do jacaré. Os bonecos em `sprites/` são desenhados pelo `gerar-sprites.py` a partir das características de cada um (cabelo, barba, óculos, roupa): edite a tabela no topo do arquivo e rode `python3 gerar-sprites.py`. A cena da capa está em `cena.js`. Mudar a ordem ou a quantidade de membros ou perguntas depois que a votação abrir invalida os códigos já enviados.

## Envio automático (opcional)

Para os votos caírem sozinhos numa planilha Google, siga o cabeçalho de `apps-script.gs` e cole a URL em `ENDPOINT` no `dados.js`.
