(function (root) {
  "use strict";

  const ORIENTACOES = ["normal", "invertida", "normal"];
  const MAX_CARGAS = 3;
  const STATUS = ["rascunho", "em-revisao", "aprovado", "indefinido"];
  const CENAS = ["combate", "investigacao", "social", "exploracao"];
  const TOTAL = 22;

  // Inteiro uniforme em [0, n) por amostragem com rejeição (sem viés de módulo).
  function rngCrypto(n) {
    const lim = 0x100000000 - (0x100000000 % n);
    const buf = new Uint32Array(1);
    let x;
    do { root.crypto.getRandomValues(buf); x = buf[0]; } while (x >= lim);
    return x % n;
  }

  // Fisher–Yates parcial: 3 números distintos de 0..21.
  function sortearTres(rng = rngCrypto) {
    const pool = Array.from({ length: TOTAL }, (_, i) => i);
    return ORIENTACOES.map((orientacao, i) => {
      const j = i + rng(TOTAL - i);
      [pool[i], pool[j]] = [pool[j], pool[i]];
      return { numero: pool[i], orientacao };
    });
  }

  const estadoInicial = () => ({ cargas: MAX_CARGAS, magica: null, livre: null });

  function tirarMagica(estado, rng) {
    if (estado.cargas <= 0) return estado;
    if (estado.magica && estado.magica.escolha === null) return estado;
    return { ...estado, cargas: estado.cargas - 1, magica: { cartas: sortearTres(rng), escolha: null, trocou: null } };
  }

  // Trapacear o Destino: troca a carta i por uma que não está na mesa (nem volta a que saiu).
  function trocar(estado, i, rng = rngCrypto) {
    const m = estado.magica;
    if (!m || m.escolha !== null || m.trocou !== null) return estado;
    if (i !== 0 && i !== 1 && i !== 2) return estado;
    const usados = m.cartas.map((c) => c.numero);
    let k = rng(TOTAL - usados.length);
    let numero = 0;
    for (; numero < TOTAL; numero++) {
      if (usados.includes(numero)) continue;
      if (k-- === 0) break;
    }
    const cartas = m.cartas.map((c, j) => (j === i ? { ...c, numero } : c));
    return { ...estado, magica: { ...m, cartas, trocou: i } };
  }

  function escolher(estado, i) {
    if (!estado.magica || estado.magica.escolha !== null) return estado;
    if (i !== 0 && i !== 1 && i !== 2) return estado;
    return { ...estado, magica: { ...estado.magica, escolha: i } };
  }

  const lerLivre = (estado, rng) => ({ ...estado, livre: { cartas: sortearTres(rng) } });

  const recuperar = (estado) => ({ ...estado, cargas: MAX_CARGAS });

  const texto = (v) => typeof v === "string" && v.trim() !== "";

  function ladoDefinido(lado) {
    return !!lado && lado.status !== "indefinido" && texto(lado.efeito);
  }

  function validarCartas(cartas) {
    if (!Array.isArray(cartas)) return ["cartas.js: CARTAS não é uma lista."];
    const erros = [];
    if (cartas.length !== TOTAL) erros.push(`Esperadas ${TOTAL} cartas, encontradas ${cartas.length}.`);
    const vistos = new Set();
    cartas.forEach((c, idx) => {
      const n = c && c.numero;
      const id = Number.isInteger(n) ? `Carta ${n}` : `Carta na posição ${idx + 1}`;
      if (!c || typeof c !== "object") { erros.push(`${id}: item inválido.`); return; }
      if (!Number.isInteger(n) || n < 0 || n > 21) erros.push(`${id}: número deve ser inteiro de 0 a 21.`);
      else if (vistos.has(n)) erros.push(`Carta ${n}: número repetido.`);
      else vistos.add(n);
      if (!texto(c.nome)) erros.push(`${id}: nome vazio.`);
      for (const ori of ["normal", "invertida"]) {
        const l = c[ori];
        const p = `${id}, ${ori}`;
        if (!l || typeof l !== "object") { erros.push(`${p}: lado ausente.`); continue; }
        if (!texto(l.simbolo)) erros.push(`${p}: falta o símbolo.`);
        if (!STATUS.includes(l.status)) { erros.push(`${p}: status inválido (${JSON.stringify(l.status)}).`); continue; }
        if (l.status === "indefinido") continue;
        if (!Array.isArray(l.cenas) || l.cenas.length < 1 || new Set(l.cenas).size !== l.cenas.length || !l.cenas.every((c) => CENAS.includes(c))) {
          erros.push(`${p}: cenas deve ter 1 ou mais valores distintos e válidos entre ${CENAS.join(", ")}.`);
        }
        if (l.tipo !== "magia" && l.tipo !== "proprio") erros.push(`${p}: tipo deve ser "magia" ou "proprio".`);
        if (!texto(l.efeito)) erros.push(`${p}: falta o efeito.`);
        if (!texto(l.alcance)) erros.push(`${p}: falta o alcance.`);
        if (!texto(l.duracao)) erros.push(`${p}: falta a duração.`);
        if (typeof l.concentracao !== "boolean") erros.push(`${p}: concentração deve ser verdadeiro ou falso.`);
        if (l.tipo === "magia") {
          if (!texto(l.magia)) erros.push(`${p}: falta o nome da magia.`);
          if (!Number.isInteger(l.pagina) || l.pagina <= 0) erros.push(`${p}: página da magia deve ser maior que 0.`);
        }
      }
      const def = ["normal", "invertida"].map((o) => c[o]).filter((l) => l && l.status !== "indefinido" && Array.isArray(l.cenas));
      if (def.length && !def.some((l) => l.cenas.includes("combate"))) erros.push(`${id}: nenhum lado definido serve em combate.`);
    });
    return erros;
  }

  // Devolve [{numero, orientacao}] limpo, ou null se não for um sorteio válido.
  function sorteioValido(cartas) {
    if (!Array.isArray(cartas) || cartas.length !== 3) return null;
    const nums = new Set();
    const out = [];
    for (let i = 0; i < 3; i++) {
      const c = cartas[i];
      if (!c || !Number.isInteger(c.numero) || c.numero < 0 || c.numero > 21) return null;
      if (c.orientacao !== ORIENTACOES[i]) return null;
      nums.add(c.numero);
      out.push({ numero: c.numero, orientacao: c.orientacao });
    }
    return nums.size === 3 ? out : null;
  }

  function carregarEstado(raw) {
    let o;
    try { o = JSON.parse(raw); } catch (e) { return estadoInicial(); }
    if (!o || typeof o !== "object" || Array.isArray(o)) return estadoInicial();
    if (!Number.isInteger(o.cargas) || o.cargas < 0 || o.cargas > MAX_CARGAS) return estadoInicial();
    let magica = null;
    if (o.magica && typeof o.magica === "object") {
      const cartas = sorteioValido(o.magica.cartas);
      const esc = o.magica.escolha;
      // trocou: índice da carta trocada ou null; undefined/false (estado antigo) = ainda não trocou
      const tr = o.magica.trocou === undefined || o.magica.trocou === false ? null : o.magica.trocou;
      if (cartas && (tr === null || tr === 0 || tr === 1 || tr === 2) && (esc === null || esc === 0 || esc === 1 || esc === 2)) magica = { cartas, escolha: esc, trocou: tr };
    }
    let livre = null;
    if (o.livre && typeof o.livre === "object") {
      const cartas = sorteioValido(o.livre.cartas);
      if (cartas) livre = { cartas };
    }
    return { cargas: o.cargas, magica, livre };
  }

  // *Nome* -> <em>Nome</em>. Recebe texto já escapado para HTML.
  function destacar(s) {
    return String(s).replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>");
  }

  const api = {
    ORIENTACOES, MAX_CARGAS, STATUS, CENAS, rngCrypto, sortearTres, estadoInicial,
    tirarMagica, trocar, escolher, lerLivre, recuperar, ladoDefinido, validarCartas, carregarEstado,
    destacar,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.Tarot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
