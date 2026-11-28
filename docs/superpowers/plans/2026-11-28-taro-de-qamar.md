# Tarô de Qamar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Context

O usuário quer um webapp de mesa para D&D 5e (2014): o baralho mágico do personagem Qamar (Ladino 3, Trapaceiro Arcano). Ele vai abrir o app pelo celular, por um link, durante a sessão, para fazer a Tiragem dos Três (normal, invertida, normal), escolher uma carta e ler o efeito. O app também faz leituras livres (sem magia) e mostra uma consulta dos 22 Arcanos. O design foi aprovado após brainstorming. Este plano implementa a primeira versão completa, incluindo o preenchimento das 44 manifestações como Rascunho.

**Goal:** Site estático que roda a Tiragem dos Três com cargas persistidas, leitura livre, consulta filtrável e 44 efeitos em Rascunho.

**Architecture:** HTML, CSS e JS puros, sem build. A lógica pura fica em `logic.js` (testável no Node e carregada no navegador). O conteúdo fica em `cartas.js` (`window.CARTAS`). A interface fica em `app.js`, que desenha o DOM e persiste em `localStorage`. Há um service worker rede-primeiro para funcionar offline. A publicação é pelo GitHub Pages.

**Tech Stack:** HTML5, CSS, JavaScript ES2020 (scripts clássicos, sem módulos, para funcionar abrindo o arquivo direto do disco), `node --test` (Node 24, sem dependências).

**Spec:** `C:\Users\Guilherme Camelo\github\taro-de-qamar\docs\superpowers\specs\2026-11-28-taro-de-qamar-design.md`. Leia junto com este plano.

**Repo:** `C:\Users\Guilherme Camelo\github\taro-de-qamar` (git já iniciado, 2 commits de docs). O plano será copiado para `docs/superpowers/plans/2026-11-28-taro-de-qamar.md` no primeiro commit de implementação.

## Global Constraints

- Sem dependências npm, sem build, sem servidor, sem login.
- Todo texto visível em português do Brasil.
- Orientações fixas por posição: `["normal", "invertida", "normal"]`.
- Cargas: máximo 3, mínimo 0. Uma tiragem mágica consome 1 carga, no momento em que é confirmada.
- Status válidos: `"rascunho" | "em-revisao" | "aprovado" | "indefinido"`. Rótulos: Rascunho, Em revisão, Aprovado, Não definido.
- Lado sem efeito exibe exatamente: `Efeito ainda não definido`.
- Linha fixa sob o efeito: `Custo: uma ação · Homebrew, sujeito à aprovação do mestre`.
- Rodapé: `Ferramenta de mesa. Efeitos homebrew sujeitos à aprovação do mestre. Não substitui as regras oficiais.`
- Confirmações: `Gastar 1 carga?` antes da tiragem mágica; confirmação também em "Recuperar cargas". Use `window.confirm` (nativo).
- Aviso sem cargas: `Cargas esgotadas — recuperam no descanso longo`.
- Leitura livre: faixa `Leitura livre — sem efeito mágico`, rótulos de posição `Passado · Presente · Futuro`.
- Paleta: azul-petróleo, bordô, prata envelhecida, textura de carta antiga. Artes originais em SVG. Nada de imagens de terceiros.
- Sorteio com `crypto.getRandomValues`.
- Respeitar `prefers-reduced-motion`. Alvo principal: celular em retrato, com largura mínima de 320 px.

## Review Focus

1. **`localStorage` corrompido ou de formato antigo** (JSON inválido, cargas `"7"`, `-1`, `null`). O esperado é cair no estado inicial válido, sem tela quebrada. Teste em Task 1: `carregarEstado`.
2. **Recarregar a página com uma tiragem pendente.** As mesmas 3 cartas voltam, nenhuma carga é devolvida e nada é sorteado de novo. Teste em Task 1 (ida e volta de serialização). Verificação manual em Task 3.
3. **Toques repetidos em "Tirar cartas"** (duplo toque ou dois cliques antes de escolher). O esperado é no máximo 1 carga gasta. Teste em Task 1: `tirarMagica` com tiragem pendente não faz nada.
4. **`localStorage` indisponível** (aba anônima ou bloqueio). O app funciona só em memória, sem exceção. Verificação em Task 3 com `try/catch` nas leituras e escritas.
5. **`cartas.js` editado com erro** (campo faltando, número repetido, status digitado errado). O esperado é um aviso visível na tela listando os problemas, e o resto do app continua usável. Teste em Task 1: `validarCartas`. A Task 2 roda a validação sobre o arquivo real.

---

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `index.html` | Estrutura, abas Tiragem/Consulta, carrega `cartas.js`, `logic.js`, `arte.js` e `app.js` nessa ordem. Registra o service worker. |
| `style.css` | Tema, layout responsivo, carta invertida (180°), estados destacado e esmaecido, visual da leitura livre. |
| `cartas.js` | **Único arquivo de conteúdo.** `window.CARTAS = [...]`, 22 objetos no formato da spec §5. |
| `logic.js` | Funções puras: sorteio, estado, validação. Exporta para `window.Tarot` e para `module.exports`. |
| `arte.js` | `window.svgCarta(carta, orientacao) -> string` (SVG original: moldura, numeral romano, glifo por arcano). |
| `app.js` | Renderização, eventos, persistência, confirmações, filtros da consulta. |
| `sw.js` | Cache offline rede-primeiro. |
| `tests/logic.test.js` | Testes da lógica. |
| `tests/cartas.test.js` | Valida o `cartas.js` real. |
| `README.md` | Executar, publicar e editar cartas. |

Comando de teste: `node --test tests/` (rodado na raiz do repo).

---

### Task 1: Lógica pura (`logic.js`)

**Files:**
- Create: `logic.js`, `tests/logic.test.js`, `docs/superpowers/plans/2026-11-28-taro-de-qamar.md` (cópia deste plano)

**Interfaces:**
- Produces (em `window.Tarot` e `module.exports`):
  - `ORIENTACOES: ["normal","invertida","normal"]`
  - `MAX_CARGAS: 3`
  - `STATUS: ["rascunho","em-revisao","aprovado","indefinido"]`
  - `rngCrypto(n: number) -> number` retorna um inteiro em [0, n) via `crypto.getRandomValues`.
  - `sortearTres(rng = rngCrypto) -> Array<{numero: number, orientacao: string}>` retorna 3 números distintos de 0 a 21, com as orientações de `ORIENTACOES`.
  - `estadoInicial() -> Estado`, em que `Estado = { cargas: number, magica: null | { cartas: Sorteio, escolha: null | 0|1|2 }, livre: null | { cartas: Sorteio } }`
  - `tirarMagica(estado, rng?) -> Estado` retorna um novo objeto. **Não faz nada** (devolve o mesmo `estado`) se `cargas === 0` ou se `magica` existir com `escolha === null`.
  - `escolher(estado, i) -> Estado` só funciona se houver tiragem mágica pendente e `i` estiver em {0,1,2}. Caso contrário, não faz nada.
  - `lerLivre(estado, rng?) -> Estado` substitui `livre` e não toca em `cargas` nem em `magica`.
  - `recuperar(estado) -> Estado` faz `cargas = 3` e mantém `magica` e `livre`.
  - `ladoDefinido(lado) -> boolean` é verdadeiro se `lado` existe, `status !== "indefinido"` e `efeito` tem texto que não seja só espaços.
  - `validarCartas(cartas) -> string[]` retorna as mensagens de erro em português (lista vazia significa tudo certo).
  - `carregarEstado(raw: string | null) -> Estado` faz o parse defensivo e recorre a `estadoInicial()` em caso de lixo.

- [ ] **Step 1: Escrever os testes que falham** em `tests/logic.test.js` (`require("node:test")`, `require("node:assert/strict")`, `require("../logic.js")`). Use um rng determinístico, por exemplo `seq([5,5,0,...])`, que retorna valores em sequência.
  - `sortearTres`: 1000 execuções com `rngCrypto` dão sempre 3 números distintos em 0..21, com orientações `["normal","invertida","normal"]`. Um rng que repete `5` ainda produz 3 números distintos.
  - `tirarMagica`: de `estadoInicial()` resulta em `cargas === 2`, `magica.escolha === null`. Chamar de novo sem escolher mantém `cargas === 2` e as mesmas cartas. Depois de `escolher(e, 1)`, uma nova tirada resulta em `cargas === 1`. Com `cargas: 0` e sem pendência, nada muda.
  - `escolher`: `escolher(e, 3)` e `escolher(estadoInicial(), 0)` não fazem nada. Escolher duas vezes mantém a primeira escolha.
  - `lerLivre`: não muda `cargas` nem `magica`, mesmo com uma tiragem mágica pendente.
  - `recuperar`: de `cargas: 0` passa a `3` e mantém `magica`.
  - `ladoDefinido`: `{status:"rascunho", efeito:"x"}` dá true. `{status:"indefinido", efeito:"x"}`, `{status:"rascunho", efeito:"  "}` e `undefined` dão false.
  - `validarCartas`: um array válido de 22 dá `[]`. 21 cartas, número repetido, status `"aprovada"`, `tipo:"magia"` sem `magia`/`pagina` e lado sem `simbolo` produzem cada um ao menos 1 mensagem. Um lado `"indefinido"` sem `efeito` é válido.
  - `carregarEstado`: `null`, `"{"`, `'{"cargas":"7"}'` e `'{"cargas":-1}'` dão `estadoInicial()`. Um estado válido serializado com `JSON.stringify` volta igual (ida e volta), e `magica` com índice de carta fora de 0..21 é descartado.

- [ ] **Step 2: Rodar** `node --test tests/`. Esperado: FAIL (`Cannot find module '../logic.js'`).
- [ ] **Step 3: Implementar `logic.js`** num IIFE: `(function (root) { ...; if (typeof module !== "undefined") module.exports = api; else root.Tarot = api; })(this);`. `sortearTres` usa um Fisher–Yates parcial sobre [0..21]. `rngCrypto` usa amostragem por rejeição para não enviesar. Regras de validação: 22 itens, `numero` inteiro único de 0 a 21, `nome` não vazio, e para cada lado (`normal`/`invertida`) `simbolo` não vazio e `status` em `STATUS`. Se `status !== "indefinido"`, exige `tipo` em `{"magia","proprio"}`, `efeito`, `alcance` e `duracao`, além de `concentracao` booleano. Se `tipo === "magia"`, exige `magia` e `pagina > 0`.
- [ ] **Step 4: Rodar** `node --test tests/`. Esperado: todos PASS.
- [ ] **Step 5: Commit** `feat: lógica da tiragem, estado e validação` (com a cópia do plano).

### Task 2: Esqueleto do conteúdo (`cartas.js`)

**Files:**
- Create: `cartas.js`, `tests/cartas.test.js`

**Interfaces:**
- Consumes: `validarCartas` (Task 1).
- Produces: `window.CARTAS`, com 22 objetos `{ numero, nome, normal: Lado, invertida: Lado }` (formato da spec §5, com `simbolo` dentro de cada lado).

- [ ] **Step 1: Escrever o teste** `tests/cartas.test.js`: carrega `cartas.js` com `vm.runInNewContext(src, { window: ctx })` e verifica `validarCartas(ctx.CARTAS)` igual a `[]`, além dos nomes esperados por número (0 O Louco, 1 O Mago, 2 A Sacerdotisa, 3 A Imperatriz, 4 O Imperador, 5 O Hierofante, 6 Os Enamorados, 7 A Carruagem, 8 A Força, 9 O Eremita, 10 A Roda da Fortuna, 11 A Justiça, 12 O Enforcado, 13 A Morte, 14 A Temperança, 15 O Diabo, 16 A Torre, 17 A Estrela, 18 A Lua, 19 O Sol, 20 O Julgamento, 21 O Mundo).
- [ ] **Step 2: Rodar** `node --test tests/`. Esperado: FAIL.
- [ ] **Step 3: Criar `cartas.js`** com um comentário no topo explicando como editar (campos, valores de status, "indefinido" para efeito ainda não criado). As 22 cartas têm `simbolo` por orientação (tradição do tarô, linguagem própria, até cerca de 8 palavras) e todos os lados ficam `status: "indefinido"` por enquanto. O conteúdo mecânico entra na Task 5.
- [ ] **Step 4: Rodar** `node --test tests/`. Esperado: PASS.
- [ ] **Step 5: Commit** `feat: esqueleto dos 22 Arcanos`.

### Task 3: Tela de Tiragem (mágica e livre)

**Files:**
- Create: `index.html`, `style.css`, `arte.js`, `app.js`

**Interfaces:**
- Consumes: `window.Tarot.*` (Task 1), `window.CARTAS` (Task 2).
- Produces: `window.svgCarta(carta, orientacao) -> string`. Em `app.js`, a chave de armazenamento é `"taro-de-qamar:estado"`, e os helpers `salvar(estado)` e `ler()` envolvem o `localStorage` em `try/catch`.

- [ ] **Step 1: `index.html`** com cabeçalho "Tarô de Qamar", abas `Tiragem` e `Consulta` (botões que alternam `hidden` nas seções, sem roteador), área de aviso de validação, seção de tiragem e rodapé fixo. Os scripts são clássicos, nesta ordem: `cartas.js`, `logic.js`, `arte.js`, `app.js`.
- [ ] **Step 2: `arte.js`.** SVG com retrato 2:3, moldura prateada, numeral romano (0 é exibido como "0"), glifo geométrico simples por arcano (um mapa de 22 entradas, desenhado com formas SVG básicas) e textura sutil feita com padrão SVG. Nada gira dentro do SVG. A rotação da invertida fica no CSS.
- [ ] **Step 3: `app.js`, fluxo mágico.**
  - Indicador de cargas: 3 luas (cheia ou vazia) mais o texto `N/3 cargas`.
  - "Tirar cartas" chama `confirm("Gastar 1 carga?")`. No "Sim", roda `tirarMagica`, `salvar` e renderiza.
  - Cada carta mostra a arte, o nome, a orientação por escrito (`NORMAL`/`INVERTIDA`, texto que não gira) e o botão **Escolher**, que só aparece se `ladoDefinido`. Se o lado não estiver definido, a carta mostra `Efeito ainda não definido`.
  - Depois de escolher, a carta fica destacada e as outras esmaecidas. O painel de efeito mostra selo de status, magia + `PHB p. N`, alcance, duração, concentração, texto e a linha fixa de custo.
  - "Nova tiragem" aparece se houver escolha e `cargas > 0`.
  - Com `cargas === 0`: o aviso de cargas esgotadas aparece e "Tirar cartas" fica `disabled`.
  - "Recuperar cargas" pede `confirm` e então roda `recuperar`.
  - O estado é restaurado com `carregarEstado(ler())` ao abrir.
- [ ] **Step 4: Leitura livre.** O botão "Leitura livre" roda `lerLivre`, `salvar` e mostra a vista livre (`vista` é variável de UI e não é persistida): faixa de aviso, rótulos Passado/Presente/Futuro, `simbolo` da orientação, nenhum botão Escolher e moldura de cor distinta. O botão "Voltar à tiragem" mostra de novo a tiragem mágica pendente, se houver.
- [ ] **Step 5: Validação visível.** Se `validarCartas(window.CARTAS || [])` não estiver vazio, mostra um aviso no topo com a lista. Se `window.CARTAS` não existir (erro de sintaxe no arquivo), mostra `Erro ao carregar cartas.js` e desabilita as tiragens.
- [ ] **Step 6: `style.css`.** Tokens de cor em `:root`. As 3 cartas cabem lado a lado em 320 px. `.invertida .arte { transform: rotate(180deg) }`. O texto do efeito tem no mínimo 17 px. Alvos de toque têm no mínimo 44 px. Foco visível. No máximo uma transição curta, desligada com `prefers-reduced-motion`.
- [ ] **Step 7: Verificar no navegador** (abrir `index.html` direto do disco e também com `npx serve` ou `python -m http.server`), em viewport de 375 px:
  - 3 tiragens consomem 3 → 0 cargas, com aviso e botão desabilitado.
  - Duplo toque em "Tirar cartas" gasta só 1 carga.
  - F5 com tiragem pendente traz as mesmas cartas e a mesma contagem.
  - A carta do meio sempre aparece invertida.
  - A leitura livre não muda as cargas.
  - "Recuperar" volta a 3.
  - Numa aba anônima com storage bloqueado, o app funciona em memória.
  - Trocar temporariamente um status para `"aprovada"` em `cartas.js` mostra o aviso.
  - `node --test tests/` continua PASS.
- [ ] **Step 8: Commit** `feat: tela de tiragem mágica e leitura livre`.

### Task 4: Tela de Consulta

**Files:**
- Modify: `index.html`, `app.js`, `style.css`

**Interfaces:**
- Consumes: `window.CARTAS`, `Tarot.ladoDefinido`, `Tarot.STATUS`, `svgCarta`.

- [ ] **Step 1: Filtros** com `<input type="search">` (nome, sem diferenciar maiúsculas e minúsculas nem acentos, usando `normalize("NFD")`) e `<select>` de status (Todos, Rascunho, Em revisão, Aprovado, Não definido). Uma carta passa no filtro de status se **qualquer** lado tiver aquele status.
- [ ] **Step 2: Lista.** Cada item mostra numeral, nome e miniatura, e os blocos Normal e Invertida (lado a lado a partir de 700 px, empilhados abaixo disso) com `simbolo`, selo de status e dados da magia mais o efeito, ou `Efeito ainda não definido`. Sem resultados, mostra `Nenhuma carta encontrada`.
- [ ] **Step 3: Verificar no navegador.** "lua" e "LUA" encontram A Lua. "enamorados" sem acento encontra a carta. O filtro "Não definido" lista as 22 (antes da Task 5). Funciona em 375 px e em desktop.
- [ ] **Step 4: Commit** `feat: consulta dos Arcanos com filtros`.

### Task 5: As 44 manifestações (conteúdo)

**Files:**
- Modify: `cartas.js`
- Read: `C:\Users\Guilherme Camelo\Downloads\Livro do Jogador D&D 5E.pdf` (a lista de magias por classe e as descrições ficam no capítulo 11, "Magias". Leia com `pages`, até 20 por vez) e `C:\Users\Guilherme Camelo\Downloads\Cartomante_Qamar_Ficha.pdf`.

**Interfaces:**
- Consumes: o formato de `Lado` (Task 2) e `validarCartas`.

Regras de design (spec §3, copiadas aqui):
- Truques ou magias de **1º círculo** de **qualquer classe** do Livro do Jogador. Nada de 2º círculo.
- **Não usar**: Mãos Mágicas, Ilusão Menor, Raio de Fogo, Disfarçar-se, Imagem Silenciosa, Escudo.
- **Não repetir a mesma magia** em duas manifestações, a menos que nenhuma outra encaixe.
- **Normal age sobre o mundo** (combate e ação). **Invertida lê o mundo** (percepção, revelação, proteção). A invertida não é a versão ruim.
- CD e ataque escritos como `CD de magia de Qamar (13)` e `ataque mágico de Qamar (+5)`. Sem componentes. A concentração segue a regra normal.
- Efeito próprio só onde nenhuma magia encaixar no arquétipo. Deve ter o tamanho de uma magia de 1º círculo e usar só condições e mecânicas do Livro do Jogador.
- A Lua segue o rascunho do usuário: normal = distorção de percepção que desorienta uma criatura (sem Imagem Silenciosa); invertida = percepção ampliada contra ilusões, disfarces e elementos ocultos.
- Nomes das magias **exatamente como no Livro do Jogador em português**, com a página do livro. `alcance` e `duracao` copiados da magia. `efeito` resume a magia em até cerca de 60 palavras e começa com "Conjura *Nome*:".
- Todos os 44 lados ficam com `status: "rascunho"`.

- [ ] **Step 1: Montar a tabela das 44 escolhas** (arcano, orientação, magia ou efeito próprio, uma linha de justificativa) e salvar em `docs/efeitos-rascunho.md`, para o usuário e o mestre revisarem. Conferir a lista de proibidas e as repetições.
- [ ] **Step 2: Preencher `cartas.js`** com os 44 lados a partir da tabela.
- [ ] **Step 3: Rodar** `node --test tests/`. Esperado: PASS (a validação exige `magia` e `pagina` em todo lado `tipo:"magia"`).
- [ ] **Step 4: Conferir no app.** O filtro "Rascunho" lista as 22. "Não definido" lista 0. Uma tiragem mostra efeitos completos.
- [ ] **Step 5: Commit** `content: 44 manifestações em rascunho`.

### Task 6: Offline e README

**Files:**
- Create: `sw.js`, `README.md`
- Modify: `index.html` (registro do service worker)

- [ ] **Step 1: `sw.js`.** `CACHE = "taro-v1"`, que guarda `./`, `index.html`, `style.css`, `cartas.js`, `logic.js`, `arte.js` e `app.js` no `install`. No `fetch` de GET usa **rede-primeiro**: em caso de sucesso, atualiza o cache e responde. Em caso de falha, responde com o cache. O `activate` apaga caches antigos. Em `index.html`, registra com `navigator.serviceWorker?.register("sw.js")` só se `location.protocol !== "file:"`.
- [ ] **Step 2: `README.md`.** Explica como abrir localmente (duplo clique em `index.html` ou `python -m http.server`), como publicar (Settings → Pages → Deploy from branch `main` / root), como editar uma carta (no GitHub web: abrir `cartas.js` → lápis → editar → commit; os campos e os status ficam numa tabela), como mudar o status para Em revisão ou Aprovado e como rodar os testes (`node --test tests/`). Lista também o que está definido, o que está em rascunho e o que está pendente.
- [ ] **Step 3: Verificar** com `python -m http.server`: abrir, depois DevTools → Network → Offline, recarregar, e o app continua abrindo. Editar o texto de uma carta, voltar online e recarregar: a mudança aparece.
- [ ] **Step 4: Commit** `feat: funcionamento offline e README`.

Publicar no GitHub (criar o repositório remoto, fazer o push e ativar o Pages) fica **fora deste plano**. Só deve ser feito quando o usuário pedir.

## Distribuição de agentes e modelos

Princípio: o modelo mais caro só entra onde há julgamento (design de jogo, visual, revisão). Trabalho mecânico ou bem especificado por testes vai para modelos menores. A sessão principal (Opus) só orquestra e não lê o PDF do livro, para não encher o próprio contexto.

| Etapa | Quem executa | Modelo | Por quê |
|---|---|---|---|
| Task 1 — lógica pura | subagente | **Sonnet** | Interfaces e testes já definidos no plano, então é execução direta. |
| Task 2 — esqueleto dos 22 Arcanos | subagente | **Haiku** | Nomes fixos e significados curtos da tradição do tarô, com o teste validando o formato. |
| 5a — extrair magias do Livro do Jogador | subagente | **Haiku** | Leitura mecânica do PDF (cerca de 20 MB, em blocos de 20 páginas). Gera `docs/referencia-magias.md` com os truques e as magias de 1º círculo de todas as classes: nome em PT, página, tempo de conjuração, alcance, duração, concentração e resumo de 1 linha. Isola o custo de tokens do PDF. |
| Task 3 — tela de tiragem | subagente | **Opus** + skill `frontend-design` | É a tela mais usada e a que mais depende de qualidade visual e cuidado com o celular. |
| Task 4 — consulta | subagente | **Sonnet** | Lista e filtros, seguindo o padrão visual que a Task 3 cria. |
| 5b — as 44 manifestações | subagente | **Opus** | Design de jogo e equilíbrio. Trabalha a partir de `docs/referencia-magias.md` e não relê o PDF inteiro, só as páginas das magias escolhidas para conferir. |
| Task 6 — offline + README | subagente | **Sonnet** | O service worker tem uma armadilha (cache velho de `cartas.js`), então não fica com o Haiku. |
| Revisão final | subagente novo | **Opus** | Uma única revisão de todo o branch contra a spec e o Review Focus. |

**Ordem e paralelismo:**
```
Onda 1 (paralelo): Task 1 [Sonnet] · Task 2 [Haiku] · 5a extração [Haiku]
Onda 2:            Task 3 [Opus]                      (depende de 1 e 2)
Onda 3 (paralelo): Task 4 [Sonnet] · 5b conteúdo [Opus] (arquivos diferentes: app.js vs cartas.js)
Onda 4:            Task 6 [Sonnet]
Onda 5:            Revisão final [Opus]
```
- A Task 2 roda em paralelo com a Task 1 porque o teste dela importa `logic.js`. O subagente da Task 2 recebe a interface de `validarCartas` e roda o teste quando a Task 1 terminar. Quem orquestra só confirma o PASS conjunto antes da Onda 2.
- Cada subagente recebe só a sua task, as Global Constraints, o Review Focus e o caminho da spec. Não recebe a conversa.
- Commits ficam com quem orquestra, ao fim de cada onda, depois de `node --test tests/` passar. Isso evita conflito entre subagentes em paralelo.
- Sem revisão entre tarefas, só a final. As tarefas são pequenas e o teste automático cobre a lógica.

**Estimativa:** 8 subagentes (3 Opus, 3 Sonnet, 2 Haiku). Rodar tudo em Opus custaria aproximadamente o dobro.
