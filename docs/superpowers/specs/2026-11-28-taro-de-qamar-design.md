# Tarô de Qamar — Design

Data: 2026-11-28 · Status: aguardando aprovação final

## 1. Intenção

Webapp de mesa para D&D 5e (regras de 2014). Representa o baralho mágico de Qamar, Ladino 3 (Trapaceiro Arcano), Charlatão. É usado **durante a sessão, pelo celular, por um link**, para fazer a Tiragem dos Três, escolher uma carta e ler o efeito rápido. Também serve para Qamar fazer leituras de tarô sem magia (roleplay).

Por quê: o jogador quer um item com identidade própria, no espírito do Deck of Wonder (*The Book of Many Things*), que funcione em qualquer momento do jogo (combate, social, investigação, exploração) e que o **mestre entenda e aprove com facilidade**.

Ficha de referência do personagem: `Cartomante_Qamar_Ficha.pdf` (Downloads do usuário). Valores relevantes: conjuração por Inteligência, CD 13, ataque mágico +5, Prof. +2, 2 espaços de 1º círculo. Magias conhecidas: Mage Hand, Minor Illusion, Fire Bolt, Disguise Self, Silent Image, Shield.

Livro de regras de referência: `Livro do Jogador D&D 5E.pdf` (Downloads do usuário, versão em português).

## 2. Objetivos, não objetivos, anti-objetivos

**Objetivos**
- Fluxo de tiragem completo, em poucos toques: cargas, sorteio sem repetição, orientações corretas, escolha, efeito.
- Leitura livre (sem carga, sem efeito) claramente distinta da tiragem mágica.
- Consulta dos 22 Arcanos com filtro por nome e status.
- Conteúdo das cartas editável num único arquivo de dados, sem mexer na lógica.
- Funcionar no celular, inclusive offline depois do primeiro acesso.

**Não objetivos**
- Ficha de personagem, rolagem de dados, rastreio de condições/concentração/duração.
- Editor de cartas dentro do app.
- Login, servidor, banco de dados, compartilhamento, sincronização entre aparelhos.

**Anti-objetivos (falha mesmo se "funcionar")**
- Efeitos que ofusquem as habilidades normais de Qamar no nível 3.
- Regras que o mestre precise estudar: cada efeito deve ser verificável em segundos.
- App que confunda leitura livre com tiragem mágica, ou que gaste carga por toque duplo/recarga da página.
- Conteúdo apresentado como aprovado sem ter sido.

## 3. Regras do baralho

### Decididas pelo usuário
- 22 Arcanos Maiores. 3 cargas. Cada Tiragem dos Três consome 1 carga. Descanso longo restaura as 3 (botão no app).
- **Usar o Tarô custa uma ação** (regra padrão de ativação de item mágico do 5e).
- **Só Qamar usa o baralho** (o item exige sintonização com ele). *Decisão do usuário (2026-11-29).*
- **A tiragem é visível**: todas as criaturas na cena percebem quando Qamar tira as cartas. Faz parte do espetáculo do tarô. *Decisão do usuário (2026-11-29).*
- Tiragem: 3 Arcanos distintos sorteados entre os 22; orientação fixa por posição: **normal, invertida, normal**. Qamar escolhe 1; as outras 2 não têm efeito. Depois, todas voltam ao baralho.
- Sem carga, não há tiragem mágica.
- Efeitos são **magias do Livro do Jogador**; onde nenhuma magia encaixar no arquétipo, um **efeito próprio**.
- As 44 manifestações (22 × normal/invertida) são preenchidas pelo builder e entram como **Rascunho**.
- **Leitura livre**: mesmas 3 cartas na mesma sequência de orientação, sem carga, sem efeito mecânico.

### Regras de calibragem dos efeitos (propostas aceitas pelo usuário)
1. **Teto: magias de até 1º círculo** (truques permitidos). Nada de 2º círculo.
2. **CD e ataque = os de Qamar** (hoje CD 13, +5). Textos escrevem "CD de magia de Qamar (13)" para escalar com o nível.
3. **Sem componentes**; **concentração segue a regra normal** (se a magia exige concentração, conta como a concentração de Qamar).
4. **Não repetir as magias que Qamar já conhece** (lista na seção 1).
5. **Dupla utilidade** (revisão de 2026-11-28; ajustada em 2026-11-29): é uma **meta do baralho**, não uma exigência por efeito. A maior parte dos efeitos serve em 2 ou mais das quatro cenas (combate, investigação, social, exploração); cada lado definido declara 1 ou mais cenas no campo `cenas`, e a orientação não define a cena. Cada arcano mantém, entre os dois lados, pelo menos um lado de combate.
   *Decisão de 2026-11-29:* o baralho tem 40 magias do Livro do Jogador e 4 efeitos próprios (Véu da Lua, Olhar da Lua, Presságio, Pavor do Fim), com prioridade para ilusão e encantamento por coerência com o Trapaceiro Arcano (ver docs/efeitos-rascunho.md).
6. Efeitos próprios ficam no tamanho de uma magia de 1º círculo, usando só condições e mecânicas do Livro do Jogador (vantagem/desvantagem, condições padrão, testes de resistência com a CD de Qamar). Duração e alcance seguem os padrões de magias de 1º círculo.
7. Invertida não é a versão "ruim": é manifestação alternativa do arquétipo.
8. **Fonte das magias**: qualquer lista de classe do Livro do Jogador (o item conjura a magia, como o Deck of Wonder faz com *Augury*, que é de clérigo), respeitando o teto de 1º círculo. Evitar repetir a mesma magia em duas manifestações; repetir só se nenhuma outra encaixar. *Decisão do builder.*
9. **Rascunhos valem na mesa**: conteúdo em Rascunho/Em revisão pode ser usado, sempre com o selo visível; a mesa testa e o mestre aprova. *Decisão do builder.*
10. O rascunho da Lua do usuário serve de direção (normal: distorção de percepção que desorienta; invertida: percepção ampliada contra ilusões, disfarces e elementos ocultos), mas a normal não pode usar *Silent Image* (já conhecida).

## 4. Abordagens consideradas

| Abordagem | Trade-off | Decisão |
|---|---|---|
| **A. HTML + CSS + JS puros, sem build, GitHub Pages** | Edição das cartas direto no GitHub (até pelo celular), publicação em ~1 min, zero instalação. Sem checagem de tipos — compensada por validação de dados na tela. | **Escolhida** |
| B. Vite + TypeScript | Erros apontados no editor; exige Node, build e GitHub Action para publicar. | Descartada: o que mais muda é conteúdo, não código. |
| C. React | Excesso para 2 telas e 22 itens. | Descartada |
| Rust/C++ (WebAssembly) | UI continua em HTML/CSS/JS; lógica trivial; editar texto exigiria recompilar; pacote maior no celular. | Descartada |

Custo de ação também foi decidido entre alternativas: ação bônus (efeitos menores, conflita com Ação Ardilosa e com a regra de magia por ação bônus), ação (escolhida: regra padrão, régua de força conhecida) e ação bônus + ação (custo do turno inteiro sem ganho).

## 5. Estrutura de dados

Arquivo único `cartas.js`, carregado por `<script>` comum (funciona também abrindo o HTML direto do disco). Define um array global de 22 objetos:

```js
{
  numero: 18,
  nome: "A Lua",
  normal: {
    simbolo: "Ilusão, intuição, o que se esconde", // significado simbólico resumido desta orientação
    status: "rascunho",        // "rascunho" | "em-revisao" | "aprovado" | "indefinido"
    tipo: "magia",             // "magia" | "proprio"
    magia: "Nome da magia",    // só se tipo = "magia"
    pagina: 0,                 // página no Livro do Jogador (PT), só se tipo = "magia"
    alcance: "...",
    duracao: "...",
    concentracao: false,
    cenas: ["combate", "social"], // 1+ entre "combate" | "investigacao" | "social" | "exploracao"
    efeito: "Texto completo do efeito, como aparece na tela."
  },
  invertida: { /* mesma forma */ }
}
```

- `simbolo` é **por orientação** (a leitura livre mostra o significado da orientação sorteada). *Decisão do builder.*
- `status` é **por orientação** (normal e invertida podem ser aprovadas em momentos diferentes).
- `"indefinido"` (ou orientação sem `efeito`) exibe **"Efeito ainda não definido"**.
- Validação ao carregar: 22 cartas, números 0–21 únicos, status válidos, campos obrigatórios por `tipo`. Problemas aparecem num aviso visível na tela (não só no console).

## 6. Telas e comportamento

### Tela principal (Tiragem)
- Título **Tarô de Qamar**; indicador de cargas 0–3 (ex.: três símbolos de lua, preenchidos/vazios, mais o número por escrito).
- Botões: **Tirar cartas** (mágica) e **Leitura livre**.
- Três espaços de carta: arte, numeral, nome, e a orientação por escrito (**NORMAL** / **INVERTIDA**). A invertida também gira 180°, mas o texto de orientação fica legível (não gira).
- Cada carta tem botão **Escolher** (só na tiragem mágica).
- Após escolher: a carta escolhida é destacada, as outras esmaecem, e o efeito completo aparece abaixo: selo de status, nome da magia + página, alcance, duração, concentração, texto, e a linha fixa "Custo: uma ação · Homebrew, sujeito à aprovação do mestre".
- Botões pós-resolução: **Nova tiragem** (se houver carga) e **Recuperar cargas**.
- Sem cargas: aviso claro ("Cargas esgotadas — recuperam no descanso longo"), botão de tiragem mágica desabilitado; leitura livre continua disponível.
- **Recuperar cargas** pede confirmação (evita toque acidental).
- **Leitura livre** é um **sorteio novo e independente** (3 cartas distintas, normal/invertida/normal), não a releitura da última tiragem mágica. Uma tiragem mágica pendente continua salva e reaparece ao voltar. *Decisão do builder.* Visual distinto (ex.: moldura/cor diferente e faixa "Leitura livre — sem efeito mágico"), sem botões Escolher, mostra o significado simbólico de cada carta na orientação, não toca nas cargas. Cada posição tem rótulo: **Passado · Presente · Futuro** (a invertida cai sempre no Presente). Os rótulos aparecem só na leitura livre. *Decisão do usuário.*

### Proteções
- Clique duplo / toques repetidos não geram duas tiragens nem consomem duas cargas (botão travado durante a tiragem; carga descontada uma única vez por tiragem).
- **Persistência local** (`localStorage`): cargas e a tiragem em andamento (cartas sorteadas + escolha). Recarregar a página não restaura cargas nem permite resortear a mesma tiragem. Se o armazenamento falhar, o app continua funcionando só em memória.
- **Trapacear o Destino** (*decisão do usuário*): uma vez por tiragem mágica, antes de escolher, Qamar pode trocar **uma** das três cartas pela do topo do baralho, na mesma posição e orientação. A nova carta nunca repete as que estão na mesa nem a que saiu. Sem custo de carga; pede confirmação ("Trapacear: trocar esta carta?") porque não tem volta. A troca fica salva (recarregar não libera outra). Não existe na leitura livre.
- Cada carta mostra suas cenas (ex.: "Combate · Social") para a escolha ser rápida na mesa.
- **Confirmação antes da tiragem mágica**: "Gastar 1 carga? Sim / Não". Só no "Sim" a carga sai e as cartas aparecem. Não existe desfazer depois. *Decisão do usuário.*
- A carga é descontada **no momento da tiragem confirmada**, não da escolha.
- Orientações sem efeito (indefinidas ou vetadas pelo mestre) **continuam no sorteio** e aparecem como "Efeito ainda não definido", sem botão Escolher; Qamar escolhe entre as outras. *Decisão do usuário.*
- Sorteio com `crypto.getRandomValues`, sem repetição na mesma tiragem.

### Tela de consulta
- Lista dos 22 Arcanos: número, nome, significado simbólico; normal e invertida lado a lado (empilhadas no celular) com efeito, dados da magia e selo de status.
- Filtro por nome (texto) e por status (Rascunho / Em revisão / Aprovado / Não definido). Uma carta aparece no filtro de status se **qualquer** das orientações tiver aquele status.
- Navegação entre as telas por abas no topo; sem roteador.

### Distinção de conteúdo (sempre visível)
- **Regras definidas** (cargas, tiragem, custo de ação): mostradas como texto fixo do app.
- **Rascunho / Em revisão**: selo colorido + texto do efeito.
- **Aprovado**: selo distinto.
- **Não definido**: "Efeito ainda não definido".
- Rodapé: "Ferramenta de mesa. Efeitos homebrew sujeitos à aprovação do mestre. Não substitui as regras oficiais."

## 7. Visual
- Fantasia elegante e misteriosa: azul-petróleo, bordô, prata envelhecida, textura de carta antiga (CSS/SVG, sem imagens de terceiros).
- Artes **originais e simples**: moldura SVG, numeral romano, símbolo geométrico por arcano. Trocáveis por artes definitivas depois.
- Legibilidade primeiro: texto do efeito grande o bastante para ler com o celular na mesa; contraste alto.
- Animação leve e com propósito: ritual da tiragem (cartas distribuídas de verso e viradas uma a uma, ~2 s, pulável com um toque), gesto de troca e destaque da escolha. Só `transform`/`opacity`; tudo desligado com `prefers-reduced-motion`. A animação é só visual: o estado é salvo antes.
- Confirmações (gastar carga, trapacear, recuperar cargas) usam um diálogo no tema (`<dialog>`), com fallback para `window.confirm`.
- Responsivo: celular é o alvo principal (3 cartas cabem numa linha no celular em retrato, com toque fácil); tablet e desktop centralizados.

## 8. Entrega e operação
- Repositório próprio (`taro-de-qamar`), publicado pelo **GitHub Pages** a partir da branch principal.
- **Offline**: service worker simples que guarda os arquivos após o primeiro acesso. Após editar `cartas.js`, o app deve buscar a versão nova quando houver internet (estratégia rede-primeiro ou cache versionado).
- README: como abrir localmente, como publicar, como editar cartas (incluindo pelo site do GitHub) e como mudar status.

## 9. Deixado ao builder
- Nomes de arquivos além de `index.html` e `cartas.js`, organização do CSS/JS.
- Escolha das 44 magias/efeitos dentro das regras da seção 3, consultando o Livro do Jogador em português para nomes e páginas exatos. O significado simbólico resumido de cada arcano também é preenchido pelo builder (tradição do tarô, linguagem própria).
- Detalhes de layout, símbolo de cada arcano, texto dos avisos.
- Uma checagem executável mínima da lógica (sorteio sem repetição, sequência normal/invertida/normal, carga não fica negativa nem é consumida duas vezes) e da validação de dados.
