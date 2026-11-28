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
  const ROTULO_CENA = { combate: "Combate", investigacao: "Investigação", social: "Social", exploracao: "Exploração" };

  // ---------- persistência (falha em silêncio: o app segue só em memória) ----------
  function ler() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function salvar(estado) { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) { /* sem storage */ } }

  let estado = T.carregarEstado(ler());
  // ponytail: outra aba mudou as cargas → recarrega, para duas abas não gastarem a mesma carga
  window.addEventListener("storage", (e) => { if (e.key === KEY) { estado = T.carregarEstado(e.newValue); render(); } });
  let vista = "magica"; // "magica" | "livre"; só de interface, não é salva
  // O que a ação acabou de fazer: "tiragem" | "troca:<i>" | "escolha". O próximo render consome
  // e anima uma única vez; qualquer outro render (F5, storage, voltar) mostra o estado final.
  let evento = null;
  let tLimpa = 0;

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
        `<span class="cargas-num"></span><button type="button" class="link" data-acao="recuperar">Recuperar cargas</button>`;
    }
    el.querySelectorAll(".lua").forEach((l, i) => {
      l.classList.toggle("cheia", i < estado.cargas);
      l.classList.toggle("nova", i >= estado.cargas);
    });
    el.querySelector(".cargas-num").textContent = `${estado.cargas}/${T.MAX_CARGAS} cargas`;
  }

  function renderAcoes() {
    const bloqueado = !CARTAS;
    let html;
    if (vista === "livre") {
      html =
        `<button type="button" class="btn btn-livre" data-acao="livre"${bloqueado ? " disabled" : ""}>Nova leitura livre</button>` +
        `<button type="button" class="btn btn-sec" data-acao="voltar">Voltar à tiragem</button>`;
    } else {
      const rotulo = estado.magica && !pendente() ? "Nova tiragem" : "Tirar cartas";
      const off = bloqueado || estado.cargas === 0 || pendente();
      html =
        `<button type="button" class="btn btn-magica" data-acao="tirar"${off ? " disabled" : ""}>${rotulo}</button>` +
        `<button type="button" class="btn btn-sec" data-acao="livre"${bloqueado ? " disabled" : ""}>Leitura livre</button>`;
      if (estado.cargas === 0 && !bloqueado) html += `<p class="esgotadas">Cargas esgotadas — recuperam no descanso longo</p>`;
    }
    $("acoes").innerHTML = html;
  }

  function htmlCarta(sorteio, i, modo, trocando) {
    const c = carta(sorteio.numero);
    const ori = sorteio.orientacao;
    const l = lado(c, ori);
    const def = T.ladoDefinido(l);
    let cls = "carta " + ori + (trocando ? " trocando" : "");
    let rodape = "";
    if (modo === "livre") {
      rodape = `<p class="simbolo">${esc((l && l.simbolo) || "")}</p>`;
    } else {
      const esc_ = estado.magica.escolha;
      if (esc_ !== null) cls += i === esc_ ? " escolhida" : " esmaecida";
      if (!def) rodape = `<p class="indef">${SEM_EFEITO}</p>`;
      else rodape = htmlCenas(l);
      if (esc_ === null) {
        if (def) rodape += `<button type="button" class="btn-escolher" data-acao="escolher" data-i="${i}">Escolher</button>`;
        if (estado.magica.trocou === null) rodape += `<button type="button" class="btn-trapacear" data-acao="trapacear" data-i="${i}">Trapacear</button>`;
      }
    }
    return `<li class="${cls}" style="--i:${i}">` +
      (modo === "livre" ? `<p class="posicao">${POSICOES[i]}</p>` : "") +
      `<div class="arte"><div class="carta-3d"><div class="face verso">${window.svgVerso()}</div>` +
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
    if (!T.ladoDefinido(l)) return `<article class="efeito" id="efeito"><p class="texto">${SEM_EFEITO}</p></article>`;
    return `<article class="efeito${entrando ? " entrando" : ""}" id="efeito">
      <header>${selo(l.status)}<h2>${esc(c.nome)} <span>${sorteio.orientacao}</span></h2></header>
      ${htmlDadosEfeito(l)}
      <p class="custo">Custo: uma ação · Homebrew, sujeito à aprovação do mestre</p>
    </article>`;
  }

  function renderMesa(ev) {
    const mesa = $("mesa");
    // Sem cartas.js não há o que mostrar; a tiragem pendente fica salva até o arquivo voltar.
    if (!CARTAS) { mesa.innerHTML = ""; return; }
    const entrando = ev === "tiragem" ? " entrando" : "";
    if (vista === "livre" && estado.livre) {
      mesa.innerHTML = `<div class="livre">
        <p class="faixa">Leitura livre — sem efeito mágico</p>
        <ol class="cartas${entrando}">${estado.livre.cartas.map((s, i) => htmlCarta(s, i, "livre")).join("")}</ol></div>`;
      return;
    }
    const m = estado.magica;
    if (!m) {
      mesa.innerHTML = `<div class="baralho" aria-hidden="true"><span></span><span></span><span></span></div>
        <p class="vazio">${estado.cargas > 0 ? "Toque em Tirar cartas para a Tiragem dos Três." : ""}</p>`;
      return;
    }
    // .escolhendo: só neste render a escolhida/esmaecidas animam (ver style.css)
    let html = `<ol class="cartas${entrando}${ev === "escolha" ? " escolhendo" : ""}">${m.cartas.map((s, i) => htmlCarta(s, i, "magica", ev === "troca:" + i)).join("")}</ol>`;
    if (m.escolha !== null) {
      html += htmlEfeito(m.cartas[m.escolha], ev === "escolha");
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
  }

  function render() {
    const ev = semMovimento() ? null : evento; // movimento reduzido: sem classes, estado final direto
    evento = null;
    clearTimeout(tLimpa);
    renderCargas();
    renderAcoes();
    renderMesa(ev);
    if (!ev) return;
    // Reserva do animationend, pela duração total do contrato de animacoes.css (escolha: brilho 150 + 700 ms).
    const D = tempo("--t-distribuir"), V = tempo("--t-virar");
    tLimpa = setTimeout(limparAnim, (ev === "tiragem" ? 4 * D + 3 * V : ev === "escolha" ? 850 : 3 * D + V) + 200);
  }

  {
    const mesa = $("mesa");
    mesa.addEventListener("animationend", (e) => {
      if (!e.target.classList.contains("carta-3d")) return;
      const li = e.target.closest(".carta");
      li.classList.remove("trocando");
      if (!li.nextElementSibling) li.parentNode.classList.remove("entrando");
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
      limparAnim();
    }, true);
  }

  // ---------- ações ----------
  // Retorno verdadeiro = nada a renderizar (ou a ação já renderizou).
  const acoes = {
    async tirar() {
      if (!CARTAS || estado.cargas === 0 || pendente()) return; // trava antes do diálogo (duplo toque)
      if (!(await confirmar("Gastar 1 carga?", "Tirar"))) return true;
      estado = T.carregarEstado(ler()); // outra aba pode ter mudado o estado durante o diálogo
      if (estado.cargas === 0 || pendente()) return;
      if (atualizar(T.tirarMagica(estado))) evento = "tiragem"; // salvo antes de animar
    },
    escolher(el) {
      if (atualizar(T.escolher(estado, Number(el.dataset.i)))) {
        evento = "escolha";
        render();
        const ef = $("efeito");
        if (ef) ef.scrollIntoView({ block: "nearest" });
        return true;
      }
    },
    async trapacear(el) {
      const m = estado.magica;
      if (!m || m.escolha !== null || m.trocou !== null) return; // trava antes do diálogo (duplo toque)
      const i = Number(el.dataset.i);
      if (!(await confirmar("Trapacear: trocar esta carta?", "Trocar"))) return true;
      estado = T.carregarEstado(ler()); // outra aba pode ter mudado o estado durante o diálogo
      if (atualizar(T.trocar(estado, i))) evento = "troca:" + i; // T.trocar re-checa as condições
    },
    encerrar() {
      atualizar({ ...estado, magica: null });
    },
    livre() {
      if (!CARTAS) return;
      if (atualizar(T.lerLivre(estado))) evento = "tiragem";
      vista = "livre";
    },
    voltar() { vista = "magica"; },
    async recuperar() {
      if (estado.cargas === T.MAX_CARGAS) return;
      if (!(await confirmar("Recuperar as 3 cargas? Use após um descanso longo.", "Recuperar"))) return true;
      estado = T.carregarEstado(ler());
      if (estado.cargas === T.MAX_CARGAS) return;
      atualizar(T.recuperar(estado));
    },
  };

  document.addEventListener("click", async (ev) => {
    const el = ev.target.closest("[data-acao]");
    if (!el || el.disabled || !acoes[el.dataset.acao]) return;
    if (!(await acoes[el.dataset.acao](el))) render(); // o render vem depois do diálogo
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

  function renderConsulta() {
    const filtros = $("filtros");
    const lista = $("lista");
    if (!CARTAS) {
      filtros.hidden = true;
      lista.innerHTML = ERRO_CARTAS;
      return;
    }
    const q = norm($("busca").value.trim());
    const st = $("filtro-status").value;
    const itens = CARTAS.filter((c) =>
      c && norm(c.nome || "").includes(q) &&
      (!st || ["normal", "invertida"].some((o) => ((lado(c, o) || {}).status || "indefinido") === st)));
    lista.innerHTML = itens.length
      ? `<ol class="consulta">${itens.map((c) => `<li class="item">
          <header><div class="arte">${window.svgCarta(c, "normal")}</div>
            <h3><span class="num">${window.romanoCarta(c.numero)}</span> ${esc(c.nome || "")}</h3></header>
          <div class="lados">${htmlLadoConsulta(c, "normal")}${htmlLadoConsulta(c, "invertida")}</div></li>`).join("")}</ol>`
      : `<p class="vazio">Nenhuma carta encontrada</p>`;
  }

  $("busca").addEventListener("input", renderConsulta);
  $("filtro-status").addEventListener("change", renderConsulta);

  // ---------- abas ----------
  document.querySelector(".abas").addEventListener("click", (ev) => {
    const aba = ev.target.closest('[role="tab"]');
    if (!aba) return;
    limparAnim(); // senão o ritual recomeçaria quando a Tiragem voltasse a aparecer
    for (const b of document.querySelectorAll('.abas [role="tab"]')) {
      const ativa = b === aba;
      b.setAttribute("aria-selected", String(ativa));
      $(b.getAttribute("aria-controls")).hidden = !ativa;
    }
    if (aba.id === "aba-consulta") renderConsulta();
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
