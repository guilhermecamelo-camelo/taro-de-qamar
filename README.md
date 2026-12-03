# Tarô de Qamar

Ferramenta de mesa para D&D 5e: o baralho dos 22 Arcanos Maiores de Qamar. Sorteia três cartas, controla as cargas e mostra o efeito de cada uma. Roda no navegador, sem login, sem build e sem dependências. Funciona offline depois do primeiro acesso.

**App:** https://taro-de-qamar.vercel.app/

## Abrir localmente

- Duplo clique em `index.html`. O offline não ativa assim (o navegador não registra service worker em `file:`), mas o resto funciona.
- Ou, para testar com offline: `python -m http.server 8000` na pasta e abrir `http://localhost:8000`.

## Publicar

A Vercel está conectada ao repositório: cada commit na `main` publica sozinho em https://taro-de-qamar.vercel.app/ em cerca de um minuto. Não há build: a Vercel serve os arquivos como estão.

As cargas ficam salvas no navegador de cada aparelho. Use sempre o mesmo link no celular.

## Editar uma carta

Todo o conteúdo fica em `cartas.js`. Pelo site do GitHub: abrir `cartas.js` → clicar no lápis → editar → Commit changes. Depois de publicar, o app busca a versão nova quando houver internet.

Cada carta tem `numero`, `nome` e dois lados, `normal` e `invertida`. Cada lado tem:

| Campo | O que é |
|---|---|
| `simbolo` | Significado simbólico resumido (até ~8 palavras). Sempre obrigatório. |
| `status` | `"rascunho"`, `"em-revisao"`, `"aprovado"` ou `"indefinido"` (ver abaixo). |
| `tipo` | `"magia"` (magia do Livro do Jogador) ou `"proprio"` (efeito homebrew). |
| `magia` | Nome da magia em português. Só para `tipo: "magia"`. |
| `pagina` | Página no Livro do Jogador, número maior que 0. Só para `tipo: "magia"`. |
| `alcance` | Alcance da magia ou do efeito. |
| `duracao` | Duração da magia ou do efeito. |
| `concentracao` | `true` ou `false` (sem aspas). |
| `cenas` | Em quais cenas o efeito serve: lista com 1 ou mais valores distintos entre `"combate"`, `"investigacao"`, `"social"` e `"exploracao"`. Obrigatório para status diferente de `"indefinido"`. Aparece na carta como "Combate · Social". |
| `efeito` | Texto completo do efeito, como aparece na tela. |

Status:

| Valor | Rótulo na tela | Significado |
|---|---|---|
| `"indefinido"` | Não definido | Efeito não criado. A tela mostra "Efeito ainda não definido" e não oferece Escolher. Só `simbolo` e `status` são necessários. |
| `"rascunho"` | Rascunho | Efeito escrito, ainda não revisado. |
| `"em-revisao"` | Em revisão | Em análise pelo mestre. |
| `"aprovado"` | Aprovado | Aprovado pelo mestre. |

Para aprovar, troque `status` para `"em-revisao"` ou `"aprovado"`. Qualquer status diferente de `"indefinido"` exige `tipo`, `efeito`, `alcance`, `duracao` e `concentracao` (e `magia` e `pagina` se o tipo for `"magia"`).

**Se houver erro** (vírgula faltando, campo vazio, status escrito errado, número de cartas diferente de 22), o app abre mesmo assim e mostra um aviso no topo da tela listando cada problema, com a carta e o lado. Corrija o que o aviso apontar.

## Testes

Node 18 ou mais novo, na pasta do projeto:

```
node --test
```

Os testes cobrem a lógica (sorteio, cargas, estado salvo) e validam o formato de `cartas.js`.

## Regras do baralho

- 22 Arcanos Maiores. 3 cargas. Cada Tiragem dos Três gasta 1 carga. O descanso longo restaura as 3 (botão no app).
- Usar o Tarô custa uma ação, como a ativação padrão de item mágico.
- Só Qamar usa o baralho. Com outro personagem, ele não tem efeito.
- A tiragem é visível: todas as criaturas na cena percebem quando Qamar tira as cartas.
- A tiragem sorteia 3 Arcanos distintos, com orientação fixa por posição: normal, invertida, normal.
- Qamar escolhe 1 das 3 (podendo antes trapacear, ver abaixo). As outras 2 não têm efeito. Depois todas voltam ao baralho.
- Trapacear o Destino: uma vez por tiragem mágica, antes de escolher, Qamar troca uma das três cartas por outra que não está na mesa (mesma posição e orientação). Não gasta carga, pede confirmação e fica salvo (recarregar não libera outra troca). Não existe na leitura livre. Vale também para carta sem efeito definido.
- Dupla utilidade é meta do baralho (a maioria dos efeitos serve em 2 ou mais das quatro cenas: combate, investigação, social, exploração). Cada lado declara 1 ou mais no campo `cenas`, mostradas na carta, e cada arcano tem um lado de combate.
- Sem carga, não há tiragem mágica.
- Leitura livre: mesmas 3 cartas e mesma sequência de orientação, sem gastar carga e sem efeito mecânico. As posições são Passado, Presente e Futuro.
- O app abre com o baralho fechado. Para a tiragem mágica, segure o baralho até o anel de luar fechar (~0,7 s): esse gesto é a confirmação da carga. Soltar antes cancela sem gastar nada. Pelo teclado (Enter ou Espaço no baralho), o app pede confirmação ("Gastar 1 carga?"). Recuperar as cargas também pede confirmação.
- "Ver tiragem anterior" mostra a última tiragem; "Fechar o baralho" volta ao baralho. O app sempre abre no baralho fechado. Com uma tiragem pendente (sem carta escolhida), o baralho mostra "Ver tiragem em aberto" e não deixa tirar de novo antes da escolha.
- A tiragem tem um ritual de virada (~2 s): as cartas saem de verso e são viradas uma a uma. Um toque pula.
- Efeitos são magias do Livro do Jogador (até 1º círculo) ou efeitos próprios do mesmo tamanho. Sem componentes. CD e ataque seguem os de Qamar.

## Estado do conteúdo

As 44 manifestações (22 cartas × normal e invertida) estão sendo preenchidas como Rascunho. Todas dependem de aprovação do mestre antes de valer como regra da campanha. Na mesa, rascunhos podem ser usados, sempre com o selo de status visível.

---

Projeto homebrew, sem afiliação com a Wizards of the Coast. Dungeons & Dragons é marca da Wizards of the Coast.

## Ficha de Qamar

https://taro-de-qamar.vercel.app/ficha.html: a ficha de consulta do personagem (5 seções, qualquer parte em 2 toques, tema noturno/diurno). O mini baralho em Combate › Ataques e em Recursos › Tarô abre o app com o baralho fechado; nos navegadores com View Transitions (Chrome, Edge, Safari 18.2+) o baralho voa da ficha para a mesa. "← Ficha" volta.

## Folha do mestre

Uma página A4 com as regras do item, os 22 Arcanos e os efeitos próprios, para o mestre aprovar antes da sessão: https://taro-de-qamar.vercel.app/mestre.html (botão para imprimir ou salvar em PDF). A tabela é lida de `cartas.js`.
