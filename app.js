// Tarô de Qamar: interface. Toda regra de jogo vem de window.Tarot (logic.js).
(function () {
  "use strict";

  const T = window.Tarot;
  const KEY = "taro-de-qamar:estado";
  const CARTAS = Array.isArray(window.CARTAS) ? window.CARTAS : null;
  const ROTULO_STATUS = { rascunho: "Rascunho", "em-revisao": "Em revisão", aprovado: "Aprovado", indefinido: "Não definido" };
  const ERRO_CARTAS = "<strong>Erro ao carregar cartas.js</strong><p>O arquivo tem um erro de digitação ou não foi encontrado. As tiragens estão desligadas até ele ser corrigido.</p>";
  const POSICOES = ["Passado", "Presente", "Futuro"];
  const SEM_EFEITO = "Efeito ainda não definido";
  const CELULAR = matchMedia("(max-width: 559px)");
  const ROTULO_CENA = { combate: "Combate", investigacao: "Investigação", social: "Social", exploracao: "Exploração" };

  // ---------- persistência (falha em silêncio: o app segue só em memória) ----------
  function ler() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function salvar(estado) { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) { /* sem storage */ } }

  let estado = T.carregarEstado(ler());
  // ponytail: outra aba mudou as cargas → recarrega, para duas abas não gastarem a mesma carga
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    estado = T.carregarEstado(e.newValue);
    if (vista === "magica" && !estado.magica) vista = "baralho";
    render();
  });
  // "baralho" (fechado, esperando o gesto) | "magica" (tiragem na mesa) | "livre"; só de interface, não é salva.
  // Abre sempre no baralho fechado, inclusive com tiragem pendente (o baralho oferece "Ver tiragem em aberto").
  let vista = "baralho";
  // O que a ação acabou de fazer: "tiragem" | "troca:<i>" | "escolha". O próximo render consome
  // e anima uma única vez; qualquer outro render (F5, storage, voltar) mostra o estado final.
  let evento = null;
  let tLimpa = 0;
  let tIni = 0; // quando o último render iniciou uma animação (para o "pular" ignorar o fim do toque duplo)

  function atualizar(novo) {
    if (novo === estado) return false;
    estado = novo;
    salvar(estado);
    return true;
  }

  // ---------- utilidades ----------
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const carta = (n) => (CARTAS && CARTAS.find((c) => c && c.numero === n)) || { numero: n, nome: "Carta " + n };
  const lado = (c, ori) => (c && typeof c[ori] === "object" ? c[ori] : null);
  const pendente = () => !!estado.magica && estado.magica.escolha === null;
  const verso = () => (typeof window.svgVerso === "function" ? window.svgVerso() : ""); // versões misturadas
  const selo = (status) =>
    `<span class="selo selo-${ROTULO_STATUS[status] ? status : "outro"}">${esc(ROTULO_STATUS[status] || status)}</span>`;

  const htmlCenas = (l) =>
    l && Array.isArray(l.cenas) && l.cenas.length
      ? `<p class="cenas">${l.cenas.map((c) => esc(ROTULO_CENA[c] || c)).join(" · ")}</p>` : "";

  // Diálogo no tema (dialogo.js); sem ele, a caixa do navegador.
  const confirmar = (texto, rotulo) =>
    typeof window.confirmar === "function" ? window.confirmar(texto, rotulo) : Promise.resolve(window.confirm(texto));
  const tempo = (v) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)) || 0; // "150ms" → 150
  const semMovimento = () => !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- render ----------
  // Os SVGs das luas são criados uma vez; depois só a classe muda, para a transição de minguar rodar.
  function renderCargas() {
    const el = $("cargas");
    if (!el.firstChild) {
      el.innerHTML =
        `<span class="luas">${`<svg viewBox="0 0 24 24" class="lua" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>`.repeat(T.MAX_CARGAS)}</span>` +
        `<span class="cargas-num" aria-live="polite"></span><button type="button" class="link" data-acao="recuperar">Recuperar cargas</button>`;
    }
    el.querySelectorAll(".lua").forEach((l, i) => {
      l.classList.toggle("cheia", i < estado.cargas);
      l.classList.toggle("nova", i >= estado.cargas);
    });
    const num = el.querySelector(".cargas-num");
    const txt = `${estado.cargas}/${T.MAX_CARGAS} cargas`;
    if (num.textContent !== txt) num.textContent = txt; // só quando muda: o aria-live não repete
  }

  function renderAcoes() {
    const bloqueado = !CARTAS;
    const livre = `<button type="button" class="btn btn-sec" data-acao="livre"${bloqueado ? " disabled" : ""}>Leitura livre</button>`;
    let html;
    if (vista === "livre") {
      html =
        `<button type="button" class="btn btn-livre" data-acao="livre"${bloqueado ? " disabled" : ""}>Nova leitura livre</button>` +
        `<button type="button" class="btn btn-sec" data-acao="voltar">${pendente() ? "Voltar à tiragem" : "Voltar ao baralho"}</button>`;
    } else if (vista === "baralho") {
      const anterior = pendente()
        ? `<button type="button" class="btn btn-magica" data-acao="anterior">Ver tiragem em aberto</button>`
        : estado.magica ? `<button type="button" class="btn btn-sec" data-acao="anterior">Ver tiragem anterior</button>` : "";
      html = anterior + livre;
    } else if (pendente()) {
      html = livre; // com cartas na mesa, a única saída é escolher (ou encerrar, se nenhuma tem efeito)
    } else {
      html = `<button type="button" class="btn btn-magica" data-acao="fechar">Fechar o baralho</button>` + livre;
    }
    $("acoes").innerHTML = html;
    $("acoes").classList.toggle("uma", !html.includes("</button><button"));
  }

  function htmlCarta(sorteio, i, modo, trocando) {
    const c = carta(sorteio.numero);
    const ori = sorteio.orientacao;
    const l = lado(c, ori);
    const def = T.ladoDefinido(l);
    let cls = "carta " + ori + (trocando ? " trocando" : "");
    const nome = esc(c.nome || "") + (ori === "invertida" ? " invertida" : "");
    let rodape = "";
    if (modo === "livre") {
      rodape = `<p class="simbolo">${esc((l && l.simbolo) || "")}</p>`;
    } else {
      const esc_ = estado.magica.escolha;
      if (esc_ !== null) cls += i === esc_ ? " escolhida" : " esmaecida";
      if (!def) rodape = `<p class="indef">${SEM_EFEITO}</p>`;
      else rodape = htmlCenas(l);
      // No celular a carta escolhida ocupa a tela: o botão de nova tiragem se repete embaixo dela.
      if (i === esc_ && estado.cargas > 0) rodape += `<button type="button" class="btn btn-magica nova-baixo" data-acao="fechar">Nova tiragem</button>`;
      if (esc_ === null) {
        if (def) rodape += `<button type="button" class="btn-escolher" data-acao="escolher" data-i="${i}" aria-label="Escolher ${nome}">Escolher</button>`;
        if (estado.magica.trocou === null) rodape += `<button type="button" class="btn-trapacear" data-acao="trapacear" data-i="${i}" aria-label="Trapacear ${nome}">Trapacear</button>`;
      }
    }
    // Carta virtual (celular): o verso da escolhida traz o efeito; um toque gira a carta (acoes.virar).
    const virtual = modo !== "livre" && def && i === estado.magica.escolha;
    const costas = virtual
      ? `<div class="face verso" aria-hidden="true"><div class="efeito verso-efeito"><div class="verso-zoom">
          <header>${selo(l.status)}<h2>${esc(c.nome)} <span>${ori}</span></h2></header>
          ${htmlDadosEfeito(l)}<p class="custo">Custo: uma ação · Homebrew, sujeito à aprovação do mestre</p></div></div></div>`
      : `<div class="face verso">${verso()}</div>`;
    const girar = virtual && CELULAR.matches ? ` data-acao="virar" role="button" tabindex="0" aria-pressed="false" aria-label="Virar a carta para ler o efeito"` : "";
    return `<li class="${cls}" style="--i:${i}"${trocando ? " inert" : ""}>` +
      (modo === "livre" ? `<p class="posicao">${POSICOES[i]}</p>` : "") +
      `<div class="arte"${girar}>${modo === "livre" ? "" : `<span class="magia" aria-hidden="true"></span>`}<div class="carta-3d">${costas}` +
      `<div class="face frente">${window.svgCarta(c, ori)}</div></div></div>` +
      `<p class="ori">${ori === "invertida" ? "INVERTIDA" : "NORMAL"}</p>` +
      (modo !== "livre" && estado.magica.trocou === i ? `<p class="trocada">trocada</p>` : "") +
      `<h3 class="nome">${esc(c.nome || "")}</h3>${rodape}</li>`;
  }

  // Fonte, alcance/duração/concentração e texto de um lado definido (tiragem e consulta).
  function htmlDadosEfeito(l) {
    const fonte = l.tipo === "magia" ? `<em>${esc(l.magia)}</em> · PHB p. ${esc(l.pagina)}` : "Efeito próprio";
    return `<p class="fonte">${fonte}</p>
      ${htmlCenas(l)}
      <dl>
        <div><dt>Alcance</dt><dd>${esc(l.alcance)}</dd></div>
        <div><dt>Duração</dt><dd>${esc(l.duracao)}</dd></div>
        <div><dt>Concentração</dt><dd>${l.concentracao ? "Sim" : "Não"}</dd></div>
      </dl>
      <p class="texto">${T.destacar(esc(l.efeito))}</p>`;
  }

  function htmlEfeito(sorteio, entrando) {
    const c = carta(sorteio.numero);
    const l = lado(c, sorteio.orientacao);
    // cartas.js pode ter mudado depois da escolha salva.
    if (!T.ladoDefinido(l)) return `<article class="efeito" id="efeito" tabindex="-1"><p class="texto">${SEM_EFEITO}</p></article>`;
    return `<article class="efeito${entrando ? " entrando" : ""}" id="efeito" tabindex="-1">
      <header>${selo(l.status)}<h2>${esc(c.nome)} <span>${sorteio.orientacao}</span></h2></header>
      ${htmlDadosEfeito(l)}
      <p class="custo">Custo: uma ação · Homebrew, sujeito à aprovação do mestre</p>
    </article>`;
  }

  // Monte de cartas que embaralha; a última leva o verso desenhado. Só visual.
  function htmlEmbaralhar(tag = "li") {
    return `<${tag} class="embaralhar" aria-hidden="true"><span></span><span></span><span></span><span></span><span>${verso()}</span></${tag}>`;
  }

  function renderMesa(ev) {
    const mesa = $("mesa");
    // Sem cartas.js não há o que mostrar; a tiragem pendente fica salva até o arquivo voltar.
    if (!CARTAS) { mesa.innerHTML = ""; return; }
    const entrando = ev === "tiragem" ? " entrando" : "";
    // inert: o conteúdo ainda invisível não recebe foco; sai junto com a classe (limparAnim)
    const ol = (extra = "") => `<ol class="cartas${entrando}${extra}"${entrando ? " inert" : ""} tabindex="-1" aria-label="Cartas da tiragem">${entrando ? htmlEmbaralhar() : ""}`;
    if (vista === "livre" && estado.livre) {
      mesa.innerHTML = `<div class="livre">
        <p class="faixa">Leitura livre — sem efeito mágico</p>
        ${ol()}${estado.livre.cartas.map((s, i) => htmlCarta(s, i, "livre")).join("")}</ol></div>`;
      return;
    }
    const m = estado.magica;
    if (!m || vista === "baralho") {
      // Baralho fechado: segurar o baralho é o gesto que gasta a carga (ver "segurar" abaixo).
      const sem = estado.cargas === 0;
      const aberta = !!m && m.escolha === null; // tiragem pendente: escolher antes de tirar de novo
      mesa.innerHTML = `<div class="mesa-baralho">
        <button type="button" class="baralho${sem ? " apagado" : ""}" id="baralho" aria-describedby="baralho-dica"${sem ? ' aria-disabled="true"' : ""}>
          <i class="anel" aria-hidden="true"></i><span></span><span></span><span>${verso()}</span>
        </button>
        <p class="${sem && !aberta ? "esgotadas" : "vazio dica-baralho"}" id="baralho-dica">${aberta
          ? "Há uma tiragem em aberto<small>escolha uma das três cartas antes de tirar de novo</small>"
          : sem ? "Cargas esgotadas — recuperam no descanso longo"
          : "Segure o baralho para a Tiragem dos Três<small>gasta 1 carga</small>"}</p></div>`;
      return;
    }
    // .escolhendo: só neste render a escolhida/esmaecidas animam (ver style.css)
    let html = `${ol((ev === "escolha" ? " escolhendo" : "") + (m.escolha !== null ? " resolvida" : "") +
      (m.escolha !== null && T.ladoDefinido(lado(carta(m.cartas[m.escolha].numero), m.cartas[m.escolha].orientacao)) ? " tem-verso" : ""))}${m.cartas.map((s, i) => htmlCarta(s, i, "magica", ev === "troca:" + i)).join("")}</ol>`;
    if (m.escolha !== null) {
      html += htmlEfeito(m.cartas[m.escolha], ev === "escolha");
      // No celular as outras duas saem da mesa (ver .resolvida em animacoes.css); ficam citadas aqui.
      html += `<p class="descartadas">Não escolhidas: ${m.cartas.filter((_, i) => i !== m.escolha)
        .map((s) => esc(carta(s.numero).nome) + (s.orientacao === "invertida" ? " (invertida)" : "")).join(" · ")}</p>`;
    } else if (!m.cartas.some((s) => T.ladoDefinido(lado(carta(s.numero), s.orientacao)))) {
      // Nenhuma das três tem efeito: sem isto a tiragem ficaria pendente para sempre.
      html += `<div class="nenhuma"><p>Nenhuma das três cartas tem efeito definido. A carga já foi gasta.</p>
        ${m.trocou !== null ? "" : `<p>Uma vez por tiragem, você pode trapacear e trocar uma delas antes de encerrar.</p>`}
        <button type="button" class="btn btn-sec" data-acao="encerrar">Encerrar tiragem</button></div>`;
    } else {
      html += `<p class="vazio">Escolha uma carta; as outras duas não têm efeito. ${m.trocou === null ? "Uma vez por tiragem, você pode trapacear e trocar uma delas." : ""}</p>`;
    }
    mesa.innerHTML = html;
  }

  // Tirar as classes de evento leva direto ao estado final (é também o "pular").
  function limparAnim() {
    clearTimeout(tLimpa);
    for (const el of $("mesa").querySelectorAll(".entrando, .trocando, .escolhendo")) el.classList.remove("entrando", "trocando", "escolhendo");
    for (const el of $("mesa").querySelectorAll("[inert]")) el.removeAttribute("inert");
    for (const el of $("mesa").querySelectorAll(".embaralhar")) el.remove();
  }

  // Foco depois de uma ação: o render recriou os botões. Com inert (ritual em curso) vai ao #mesa.
  function focarMesa() {
    const mesa = $("mesa"), ol = mesa.querySelector(".cartas");
    const alvo = ol ? (ol.hasAttribute("inert") ? mesa : ol) : $("acoes").querySelector("button:not(:disabled)");
    if (alvo) alvo.focus({ preventScroll: true });
  }

  function render() {
    const ev = semMovimento() ? null : evento; // movimento reduzido: sem classes, estado final direto
    evento = null;
    clearTimeout(tLimpa);
    renderCargas();
    renderAcoes();
    renderMesa(ev);
    $("tiragem").classList.toggle("fechado", !!$("mesa").querySelector(".mesa-baralho")); // secundários abaixo do baralho
    if (!ev) return;
    tIni = Date.now();
    // Reserva do animationend, pela duração total do contrato de animacoes.css (escolha: brilho 150 + 700 ms).
    const D = tempo("--t-distribuir"), V = tempo("--t-virar"), E = tempo("--t-embaralhar");
    tLimpa = setTimeout(limparAnim, (ev === "tiragem" ? E + 4 * D + 3 * V : ev === "escolha" ? 850 : 3 * D + V) + 200);
  }

  {
    const mesa = $("mesa");
    mesa.addEventListener("animationend", (e) => {
      if (!e.target.classList.contains("carta-3d")) return;
      const li = e.target.closest(".carta");
      li.classList.remove("trocando");
      li.removeAttribute("inert");
      if (!li.nextElementSibling) {
        li.parentNode.classList.remove("entrando");
        li.parentNode.removeAttribute("inert");
        li.parentNode.querySelector(".embaralhar")?.remove();
      }
    });
    // Uma vibração curta quando cada carta começa a virar (o evento só dispara ao fim do atraso;
    // sem animação ou depois de pular, não dispara).
    mesa.addEventListener("animationstart", (e) => {
      if (e.target.classList.contains("carta-3d")) navigator.vibrate?.(10);
    });
    // Pular: um toque na mesa durante o ritual vai ao estado final e não aciona mais nada.
    mesa.addEventListener("click", (e) => {
      if (!mesa.querySelector(".cartas.entrando, .carta.trocando")) return;
      e.stopPropagation();
      e.preventDefault();
      if (Date.now() - tIni >= 350) limparAnim(); // 2º toque do toque duplo no OK: engolido, não pula
    }, true);
  }

  // ---------- segurar o baralho ----------
  // pointerdown começa o anel de luar (--t-segurar); soltar antes cancela sem gastar nada.
  // Completo: clarão no baralho, e só então a carga é gasta e o ritual de sempre começa.
  {
    const mesa = $("mesa");
    let seg = null;
    const zumbir = (p) => navigator.vibrate?.(p);
    function cancelar() {
      if (!seg) return;
      seg.ts.forEach(clearTimeout);
      const { b, ini } = seg;
      seg = null;
      b.classList.remove("segurando");
      b.classList.add("cancelando");
      if (Date.now() - ini < 250) { // toque rápido: lembra o gesto
        const d = $("baralho-dica");
        if (d) { d.classList.remove("lembrar"); void d.offsetWidth; d.classList.add("lembrar"); }
      }
    }
    async function disparar(b) {
      b.classList.remove("segurando");
      b.classList.add("disparou");
      zumbir([25, 40, 60]);
      await new Promise((r) => setTimeout(r, semMovimento() ? 0 : tempo("--t-clarao")));
      if (!(await acoes.tirar(b, true))) { render(); focarMesa(); }
    }
    mesa.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(".baralho");
      if (!b || seg || e.button > 0 || b.classList.contains("apagado") || b.classList.contains("disparou")) return;
      if (!CARTAS || estado.cargas === 0 || pendente()) return;
      b.setPointerCapture?.(e.pointerId);
      b.classList.remove("cancelando");
      b.classList.add("segurando");
      const t = tempo("--t-segurar") || 700;
      zumbir(8);
      seg = { b, ini: Date.now(), ts: [
        setTimeout(() => zumbir(8), t / 3),
        setTimeout(() => zumbir(12), (2 * t) / 3),
        setTimeout(() => { seg = null; disparar(b); }, t),
      ] };
    });
    for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) mesa.addEventListener(tipo, cancelar);
    mesa.addEventListener("contextmenu", (e) => { if (e.target.closest(".baralho")) e.preventDefault(); }); // toque longo sem menu
    // Teclado e leitor de tela (clique sem ponteiro, detail 0): o caminho de sempre, com confirmação.
    mesa.addEventListener("click", async (e) => {
      const b = e.target.closest(".baralho");
      if (!b) return;
      if (pendente()) { vista = "magica"; render(); focarMesa(); return; } // tocar o baralho leva à tiragem em aberto
      if (e.detail !== 0 || b.classList.contains("apagado")) return;
      if (!(await acoes.tirar(b))) { render(); focarMesa(); }
    });
  }

  // Página restaurada da memória do navegador (voltar/avançar, aba reaberta): volta ao baralho fechado.
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    limparAnim();
    vista = "baralho";
    const raw = ler();
    if (raw !== null) estado = T.carregarEstado(raw);
    render();
    window.scrollTo(0, 0);
  });

  // Veio da ficha (?de=ficha): "← Ficha" volta pelo histórico, preservando a rolagem da ficha.
  {
    const v = document.querySelector(".voltar-ficha");
    if (v && new URLSearchParams(location.search).get("de") === "ficha") {
      v.hidden = false;
      v.addEventListener("click", (e) => {
        if (/ficha\.html/.test(document.referrer) && history.length > 1) { e.preventDefault(); history.back(); }
      });
    }
  }

  // ---------- ações ----------
  // Retorno verdadeiro = nada a renderizar (ou a ação já renderizou).
  let tLendo;
  const acoes = {
    // O gesto de segurar o baralho já é a confirmação; teclado e leitor de tela passam pelo diálogo.
    async tirar(el, segurou) {
      if (!CARTAS || estado.cargas === 0 || pendente()) return; // trava antes do diálogo (duplo toque)
      if (!segurou && !(await confirmar("Gastar 1 carga?", "Tirar"))) return true;
      const raw = ler(); // outra aba pode ter mudado o estado durante o diálogo; sem storage segue em memória
      if (raw !== null) estado = T.carregarEstado(raw);
      if (estado.cargas === 0 || pendente()) return;
      if (atualizar(T.tirarMagica(estado))) { evento = "tiragem"; vista = "magica"; } // salvo antes de animar
    },
    anterior() { if (estado.magica) vista = "magica"; },
    fechar() { if (!pendente()) vista = "baralho"; },
    escolher(el) {
      if (atualizar(T.escolher(estado, Number(el.dataset.i)))) {
        evento = "escolha";
        render();
        const ef = $("efeito");
        if (ef) ef.focus({ preventScroll: true });
        // No celular a carta escolhida ocupa a tela ("carta virtual"); o efeito fica logo abaixo, rolando.
        const alvo = CELULAR.matches ?$("mesa").querySelector(".carta.escolhida") : ef;
        if (alvo) alvo.scrollIntoView({ block: alvo === ef ? "nearest" : "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return true;
      }
    },
    async trapacear(el) {
      const m = estado.magica;
      if (!m || m.escolha !== null || m.trocou !== null) return; // trava antes do diálogo (duplo toque)
      const i = Number(el.dataset.i);
      if (!(await confirmar(`Trapacear: trocar ${carta(m.cartas[i].numero).nome}?`, "Trocar"))) return true;
      const raw = ler(); // outra aba pode ter mudado o estado durante o diálogo
      if (raw !== null) estado = T.carregarEstado(raw);
      if (atualizar(T.trocar(estado, i))) evento = "troca:" + i; // T.trocar re-checa as condições
    },
    // Só visual (não é salvo): gira a carta escolhida para mostrar o efeito no verso. Sem render.
    virar(el) {
      // Dois movimentos em sequência, nunca juntos: girar no tamanho de carta e, só depois, alongar
      // a carta até caber o texto (a página rola). Na volta: encolher e, só depois, girar.
      // O texto do verso é diagramado na largura da tela e reduzido por escala para caber na carta.
      // Abrir = a carta cresce em largura e altura e o texto amplia junto (sem requebra de linha).
      const li = el.closest(".carta"), zoom = li.querySelector(".verso-zoom");
      const virada = !li.classList.contains("virada");
      const parado = semMovimento();
      clearTimeout(tLendo);
      if (virada) {
        const cheia = li.clientWidth, w = el.offsetWidth, h = el.offsetHeight;
        el.dataset.w = w; el.dataset.h = h;
        zoom.style.transition = "none"; // posição de partida, sem animar
        zoom.style.width = cheia + "px";
        zoom.style.transform = `scale(${w / cheia})`;
        el.style.aspectRatio = "auto";
        el.style.width = w + "px";
        el.style.height = h + "px";
        zoom.offsetHeight; // aplica a partida antes de transicionar
        zoom.style.transition = "";
        li.classList.add("virada");
        tLendo = setTimeout(() => {
          el.style.width = cheia + "px";
          el.style.height = Math.max(h, zoom.offsetHeight) + "px";
          zoom.style.transform = "scale(1)";
        }, parado ? 0 : tempo("--t-virar"));
      } else {
        const w = Number(el.dataset.w), h = Number(el.dataset.h);
        const aberta = !!w && (el.offsetWidth !== w || el.offsetHeight !== h);
        if (aberta) {
          el.style.width = w + "px";
          el.style.height = h + "px";
          zoom.style.transform = `scale(${w / li.clientWidth})`;
          li.scrollIntoView({ block: "start", behavior: parado ? "auto" : "smooth" });
        }
        tLendo = setTimeout(() => {
          li.classList.remove("virada");
          el.style.width = el.style.height = el.style.aspectRatio = "";
        }, aberta && !parado ? tempo("--t-alongar") : 0);
      }
      el.setAttribute("aria-pressed", virada);
      el.setAttribute("aria-label", virada ? "Virar a carta de volta" : "Virar a carta para ler o efeito");
      if (virada) navigator.vibrate?.(10);
      return true;
    },
    encerrar() {
      atualizar({ ...estado, magica: null });
    },
    livre() {
      if (!CARTAS) return;
      if (atualizar(T.lerLivre(estado))) evento = "tiragem";
      vista = "livre";
    },
    voltar() { vista = pendente() ? "magica" : "baralho"; },
    async recuperar() {
      if (estado.cargas === T.MAX_CARGAS) return;
      if (!(await confirmar("Recuperar as 3 cargas? Use após um descanso longo.", "Recuperar"))) return true;
      const raw = ler();
      if (raw !== null) estado = T.carregarEstado(raw);
      if (estado.cargas === T.MAX_CARGAS) return;
      atualizar(T.recuperar(estado));
    },
  };

  // A carta virtual é um div com role="button": Enter e Espaço valem como toque.
  document.addEventListener("keydown", (ev) => {
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches('[data-acao="virar"]')) { ev.preventDefault(); ev.target.click(); }
  });
  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest("[data-acao]");
    if (!el || el.disabled || !acoes[el.dataset.acao]) return;
    const nome = el.dataset.acao;
    if (!(await acoes[nome](el))) { // o render vem depois do diálogo
      render();
      if (nome !== "recuperar") focarMesa();
    }
  });

  // ---------- consulta ----------
  // Sem diferenciar maiúsculas nem acentos.
  const norm = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function htmlLadoConsulta(c, ori) {
    const l = lado(c, ori);
    const status = (l && l.status) || "indefinido";
    const corpo = T.ladoDefinido(l)
      ? htmlDadosEfeito(l)
      : `<p class="indef">${SEM_EFEITO}</p>`;
    return `<section class="lado ${ori}"><h4>${ori === "invertida" ? "Invertida" : "Normal"} ${selo(status)}</h4>` +
      `<p class="simbolo">${esc((l && l.simbolo) || "")}</p>${corpo}</section>`;
  }

  let tConsulta;
  function renderConsulta(animar) {
    const filtros = $("filtros");
    const lista = $("lista");
    const contar = (t) => { if ($("contagem").textContent !== t) $("contagem").textContent = t; }; // só quando muda
    if (!CARTAS) {
      contar("");
      filtros.hidden = true;
      lista.innerHTML = ERRO_CARTAS;
      return;
    }
    const q = norm($("busca").value.trim());
    const st = $("filtro-status").value;
    const itens = CARTAS.filter((c) =>
      c && norm(c.nome || "").includes(q) &&
      (!st || ["normal", "invertida"].some((o) => ((lado(c, o) || {}).status || "indefinido") === st)));
    contar(itens.length === 0 ? "Nenhuma carta encontrada" : itens.length === 1 ? "1 carta" : `${itens.length} cartas`);
    lista.innerHTML = itens.length
      ? `<ol class="consulta${animar ? " chegando" : ""}">${animar ? htmlEmbaralhar() : ""}${itens.map((c, i) => `<li class="item" style="--i:${Math.min(i, 10)}">
          <header><div class="arte">${window.svgCarta(c, "normal")}</div>
            <h3><span class="num">${window.romanoCarta(c.numero)}</span> ${esc(c.nome || "")}</h3></header>
          <div class="lados">${htmlLadoConsulta(c, "normal")}${htmlLadoConsulta(c, "invertida")}</div></li>`).join("")}</ol>`
      : `<p class="vazio">Nenhuma carta encontrada</p>`;
    clearTimeout(tConsulta);
    if (animar) tConsulta = setTimeout(fimConsulta, tempo("--t-embaralhar") + 10 * 60 + 500);
  }
  // Fim (ou pulo) da entrada da consulta: estado final direto.
  function fimConsulta() {
    clearTimeout(tConsulta);
    const ol = $("lista").querySelector(".consulta.chegando");
    if (!ol) return;
    ol.classList.remove("chegando");
    ol.querySelector(".embaralhar")?.remove();
  }
  $("lista").addEventListener("click", fimConsulta);

  $("busca").addEventListener("input", () => renderConsulta());
  $("filtro-status").addEventListener("change", () => renderConsulta());

  // ---------- abas ----------
  const abas = [...document.querySelectorAll('.abas [role="tab"]')];
  function selecionar(aba) {
    limparAnim(); // senão o ritual recomeçaria quando a Tiragem voltasse a aparecer
    for (const b of abas) {
      const ativa = b === aba;
      b.setAttribute("aria-selected", String(ativa));
      b.tabIndex = ativa ? 0 : -1;
      $(b.getAttribute("aria-controls")).hidden = !ativa;
    }
    if (aba.id === "aba-consulta") renderConsulta(!semMovimento());
  }
  document.querySelector(".abas").addEventListener("click", (ev) => {
    const aba = ev.target.closest('[role="tab"]');
    if (aba) selecionar(aba);
  });
  document.querySelector(".abas").addEventListener("keydown", (ev) => {
    const d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    const i = abas.indexOf(ev.target);
    if (!d || i < 0) return;
    ev.preventDefault();
    const nova = abas[(i + d + abas.length) % abas.length];
    selecionar(nova);
    nova.focus();
  });

  // ---------- validação do conteúdo ----------
  function renderAviso() {
    const aviso = $("aviso");
    if (!CARTAS) {
      aviso.innerHTML = ERRO_CARTAS;
      aviso.hidden = false;
      return;
    }
    const erros = T.validarCartas(CARTAS);
    if (!erros.length) return;
    aviso.innerHTML = `<strong>Problemas em cartas.js (${erros.length})</strong><ul>${erros.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`;
    aviso.hidden = false;
  }

  renderAviso();
  render();
})();
