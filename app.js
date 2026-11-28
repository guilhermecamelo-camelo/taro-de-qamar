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
  const KEY_TROCADA = KEY + ":trocada"; // só de interface: qual carta foi trocada (logic.js guarda apenas trocou=true)

  // ---------- persistência (falha em silêncio: o app segue só em memória) ----------
  function ler() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function salvar(estado) { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) { /* sem storage */ } }

  function lerTrocada() { try { return JSON.parse(localStorage.getItem(KEY_TROCADA)); } catch (e) { return null; } }
  function salvarTrocada(i, numero) { try { localStorage.setItem(KEY_TROCADA, JSON.stringify({ i, numero })); } catch (e) { /* sem storage */ } }

  let estado = T.carregarEstado(ler());
  // ponytail: outra aba mudou as cargas → recarrega, para duas abas não gastarem a mesma carga
  window.addEventListener("storage", (e) => { if (e.key === KEY) { estado = T.carregarEstado(e.newValue); render(); } });
  let vista = "magica"; // "magica" | "livre"; só de interface, não é salva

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

  // A carta i é a trocada? Confere o número para não marcar a carta errada se o estado mudou.
  function foiTrocada(i) {
    const m = estado.magica;
    const t = m && m.trocou ? lerTrocada() : null;
    return !!t && t.i === i && m.cartas[i].numero === t.numero;
  }

  function lua(cheia) {
    return `<svg viewBox="0 0 24 24" class="lua${cheia ? " cheia" : ""}" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>`;
  }

  // ---------- render ----------
  function renderCargas() {
    let luas = "";
    for (let i = 0; i < T.MAX_CARGAS; i++) luas += lua(i < estado.cargas);
    $("cargas").innerHTML =
      `<span class="luas">${luas}</span><span class="cargas-num">${estado.cargas}/${T.MAX_CARGAS} cargas</span>` +
      `<button type="button" class="link" data-acao="recuperar">Recuperar cargas</button>`;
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

  function htmlCarta(sorteio, i, modo) {
    const c = carta(sorteio.numero);
    const ori = sorteio.orientacao;
    const l = lado(c, ori);
    const def = T.ladoDefinido(l);
    let cls = "carta " + ori;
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
        if (estado.magica.trocou !== true) rodape += `<button type="button" class="btn-trapacear" data-acao="trapacear" data-i="${i}">Trapacear</button>`;
      }
    }
    return `<li class="${cls}">` +
      (modo === "livre" ? `<p class="posicao">${POSICOES[i]}</p>` : "") +
      `<div class="arte">${window.svgCarta(c, ori)}</div>` +
      `<p class="ori">${ori === "invertida" ? "INVERTIDA" : "NORMAL"}</p>` +
      (modo !== "livre" && foiTrocada(i) ? `<p class="trocada">trocada</p>` : "") +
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

  function htmlEfeito(sorteio) {
    const c = carta(sorteio.numero);
    const l = lado(c, sorteio.orientacao);
    // cartas.js pode ter mudado depois da escolha salva.
    if (!T.ladoDefinido(l)) return `<article class="efeito" id="efeito"><p class="texto">${SEM_EFEITO}</p></article>`;
    return `<article class="efeito" id="efeito">
      <header>${selo(l.status)}<h2>${esc(c.nome)} <span>${sorteio.orientacao}</span></h2></header>
      ${htmlDadosEfeito(l)}
      <p class="custo">Custo: uma ação · Homebrew, sujeito à aprovação do mestre</p>
    </article>`;
  }

  function renderMesa() {
    const mesa = $("mesa");
    // Sem cartas.js não há o que mostrar; a tiragem pendente fica salva até o arquivo voltar.
    if (!CARTAS) { mesa.innerHTML = ""; return; }
    if (vista === "livre" && estado.livre) {
      mesa.innerHTML = `<div class="livre">
        <p class="faixa">Leitura livre — sem efeito mágico</p>
        <ol class="cartas">${estado.livre.cartas.map((s, i) => htmlCarta(s, i, "livre")).join("")}</ol></div>`;
      return;
    }
    const m = estado.magica;
    if (!m) {
      mesa.innerHTML = `<ol class="cartas vazias" aria-hidden="true"><li></li><li></li><li></li></ol>
        <p class="vazio">${estado.cargas > 0 ? "Toque em Tirar cartas para a Tiragem dos Três." : ""}</p>`;
      return;
    }
    let html = `<ol class="cartas">${m.cartas.map((s, i) => htmlCarta(s, i, "magica")).join("")}</ol>`;
    if (m.escolha !== null) {
      html += htmlEfeito(m.cartas[m.escolha]);
    } else if (!m.cartas.some((s) => T.ladoDefinido(lado(carta(s.numero), s.orientacao)))) {
      // Nenhuma das três tem efeito: sem isto a tiragem ficaria pendente para sempre.
      html += `<div class="nenhuma"><p>Nenhuma das três cartas tem efeito definido. A carga já foi gasta.</p>
        ${m.trocou ? "" : `<p>Uma vez por tiragem, você pode trapacear e trocar uma delas antes de encerrar.</p>`}
        <button type="button" class="btn btn-sec" data-acao="encerrar">Encerrar tiragem</button></div>`;
    } else {
      html += `<p class="vazio">Escolha uma carta. ${m.trocou ? "As outras duas não têm efeito." : "Uma vez por tiragem, você pode trapacear e trocar uma delas."}</p>`;
    }
    mesa.innerHTML = html;
  }

  function render() {
    renderCargas();
    renderAcoes();
    renderMesa();
  }

  // ---------- ações ----------
  const acoes = {
    tirar() {
      if (!CARTAS || estado.cargas === 0 || pendente()) return; // trava antes do confirm (duplo toque)
      if (!confirm("Gastar 1 carga?")) return;
      atualizar(T.tirarMagica(estado));
    },
    escolher(el) {
      if (atualizar(T.escolher(estado, Number(el.dataset.i)))) {
        render();
        const ef = $("efeito");
        if (ef) ef.scrollIntoView({ block: "nearest" });
        return true;
      }
    },
    trapacear(el) {
      const m = estado.magica;
      if (!m || m.escolha !== null || m.trocou === true) return; // trava antes do confirm (duplo toque)
      if (!confirm("Trapacear: trocar esta carta?")) return;
      const i = Number(el.dataset.i);
      if (atualizar(T.trocar(estado, i))) salvarTrocada(i, estado.magica.cartas[i].numero);
    },
    encerrar() {
      atualizar({ ...estado, magica: null });
    },
    livre() {
      if (!CARTAS) return;
      atualizar(T.lerLivre(estado));
      vista = "livre";
    },
    voltar() { vista = "magica"; },
    recuperar() {
      if (estado.cargas === T.MAX_CARGAS) return;
      if (!confirm("Recuperar as 3 cargas? Use após um descanso longo.")) return;
      atualizar(T.recuperar(estado));
    },
  };

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-acao]");
    if (!el || el.disabled || !acoes[el.dataset.acao]) return;
    if (!acoes[el.dataset.acao](el)) render();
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
