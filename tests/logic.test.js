const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../logic.js");

const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const ORI = ["normal", "invertida", "normal"];

const lado = (extra = {}) => ({
  simbolo: "algo", status: "rascunho", tipo: "proprio",
  alcance: "Pessoal", duracao: "Instantânea", concentracao: false, cenas: ["combate", "social"], efeito: "x", ...extra,
});
const baralho = () => Array.from({ length: 22 }, (_, n) => ({
  numero: n, nome: "Carta " + n, normal: lado(), invertida: lado(),
}));

test("constantes", () => {
  assert.deepEqual(T.ORIENTACOES, ORI);
  assert.equal(T.MAX_CARGAS, 3);
  assert.deepEqual(T.STATUS, ["rascunho", "em-revisao", "aprovado", "indefinido"]);
  assert.deepEqual(T.CENAS, ["combate", "investigacao", "social", "exploracao"]);
});

test("rngCrypto fica em [0,n)", () => {
  for (let i = 0; i < 500; i++) {
    const v = T.rngCrypto(22);
    assert.ok(Number.isInteger(v) && v >= 0 && v < 22);
  }
});

test("sortearTres: 1000 execuções distintas, 0..21, orientações fixas", () => {
  for (let i = 0; i < 1000; i++) {
    const s = T.sortearTres();
    assert.equal(s.length, 3);
    assert.equal(new Set(s.map((c) => c.numero)).size, 3);
    s.forEach((c, k) => {
      assert.ok(Number.isInteger(c.numero) && c.numero >= 0 && c.numero <= 21);
      assert.equal(c.orientacao, ORI[k]);
    });
  }
});

test("sortearTres: rng que repete 5 ainda dá distintos", () => {
  const s = T.sortearTres(() => 5);
  assert.equal(new Set(s.map((c) => c.numero)).size, 3);
});

test("tirarMagica", () => {
  const e0 = T.estadoInicial();
  assert.equal(e0.cargas, 3);
  const e1 = T.tirarMagica(e0);
  assert.equal(e1.cargas, 2);
  assert.equal(e1.magica.escolha, null);
  assert.equal(e1.magica.trocou, null);
  assert.equal(e0.cargas, 3); // não mutou
  assert.equal(e0.magica, null);
  const e2 = T.tirarMagica(e1);
  assert.equal(e2.cargas, 2);
  assert.deepEqual(e2.magica.cartas, e1.magica.cartas);
  const e3 = T.tirarMagica(T.escolher(e1, 1));
  assert.equal(e3.cargas, 1);
  assert.equal(e3.magica.escolha, null);
  const zero = { cargas: 0, magica: null, livre: null };
  assert.deepEqual(T.tirarMagica(zero), zero);
});

test("tirarMagica usa o rng recebido e não toca em livre", () => {
  const e = { ...T.estadoInicial(), livre: { cartas: T.sortearTres(seq([0, 0, 0])) } };
  const r = T.tirarMagica(e, seq([0, 0, 0]));
  assert.deepEqual(r.magica.cartas.map((c) => c.numero), [0, 1, 2]);
  assert.deepEqual(r.livre, e.livre);
});

test("escolher", () => {
  const e = T.tirarMagica(T.estadoInicial());
  assert.equal(T.escolher(e, 3), e);
  assert.equal(T.escolher(e, -1), e);
  assert.equal(T.escolher(e, 1.5), e);
  const vazio = T.estadoInicial();
  assert.deepEqual(T.escolher(vazio, 0), vazio);
  const a = T.escolher(e, 2);
  assert.equal(a.magica.escolha, 2);
  assert.equal(e.magica.escolha, null); // não mutou
  const b = T.escolher(a, 0);
  assert.equal(b.magica.escolha, 2);
});

test("lerLivre não toca em cargas nem magica", () => {
  const e = T.tirarMagica(T.estadoInicial());
  const r = T.lerLivre(e);
  assert.equal(r.cargas, e.cargas);
  assert.deepEqual(r.magica, e.magica);
  assert.equal(r.livre.cartas.length, 3);
  assert.equal(e.livre, null);
  const r2 = T.lerLivre(r, seq([0, 0, 0]));
  assert.deepEqual(r2.livre.cartas.map((c) => c.numero), [0, 1, 2]);
});

test("recuperar", () => {
  const e = T.tirarMagica({ cargas: 1, magica: null, livre: null });
  assert.equal(e.cargas, 0);
  const r = T.recuperar(e);
  assert.equal(r.cargas, 3);
  assert.deepEqual(r.magica, e.magica);
  assert.equal(e.cargas, 0);
});

test("ladoDefinido", () => {
  assert.equal(T.ladoDefinido({ status: "rascunho", efeito: "x" }), true);
  assert.equal(T.ladoDefinido({ status: "indefinido", efeito: "x" }), false);
  assert.equal(T.ladoDefinido({ status: "rascunho", efeito: "  " }), false);
  assert.equal(T.ladoDefinido({ status: "rascunho" }), false);
  assert.equal(T.ladoDefinido(undefined), false);
  assert.equal(T.ladoDefinido(null), false);
});

test("validarCartas", () => {
  assert.deepEqual(T.validarCartas(baralho()), []);

  assert.ok(T.validarCartas(baralho().slice(0, 21)).length >= 1);
  assert.ok(T.validarCartas("lixo").length >= 1);

  const rep = baralho(); rep[5].numero = 4;
  assert.ok(T.validarCartas(rep).length >= 1);

  const st = baralho(); st[3].invertida.status = "aprovada";
  const m1 = T.validarCartas(st);
  assert.ok(m1.length >= 1);
  assert.ok(m1.some((m) => m.includes("3") && m.includes("invertida")));

  const mg = baralho(); mg[7].normal = lado({ tipo: "magia" });
  assert.ok(T.validarCartas(mg).length >= 1);
  const mg2 = baralho(); mg2[7].normal = lado({ tipo: "magia", magia: "Sono", pagina: 0 });
  assert.ok(T.validarCartas(mg2).length >= 1);
  const mg3 = baralho(); mg3[7].normal = lado({ tipo: "magia", magia: "Sono", pagina: 276 });
  assert.deepEqual(T.validarCartas(mg3), []);

  const sim = baralho(); delete sim[9].normal.simbolo;
  const m2 = T.validarCartas(sim);
  assert.ok(m2.length >= 1);
  assert.ok(m2.some((m) => m.includes("9") && m.includes("normal")));

  const ind = baralho(); ind[2].normal = { simbolo: "s", status: "indefinido" };
  assert.deepEqual(T.validarCartas(ind), []);

  const conc = baralho(); conc[1].normal.concentracao = "sim";
  assert.ok(T.validarCartas(conc).length >= 1);

  const nome = baralho(); nome[0].nome = " ";
  assert.ok(T.validarCartas(nome).length >= 1);

  const semLado = baralho(); delete semLado[4].invertida;
  assert.ok(T.validarCartas(semLado).length >= 1);

  const sc = baralho(); delete sc[6].invertida.cenas;
  assert.ok(T.validarCartas(sc).some((m) => m.includes("6") && m.includes("invertida") && m.includes("cenas")));
  for (const cenas of [[], ["combat", "social"], ["social", "social"], "social"]) {
    const b = baralho(); b[8].normal.cenas = cenas;
    assert.ok(T.validarCartas(b).some((m) => m.includes("8") && m.includes("normal")), JSON.stringify(cenas));
  }
  // uma cena só é válida
  const uma = baralho(); uma[8].normal.cenas = ["combate"];
  assert.deepEqual(T.validarCartas(uma), []);
  // carta com lado(s) definido(s) mas nenhum com combate
  const sc2 = baralho(); sc2[5].normal.cenas = ["social", "exploracao"]; sc2[5].invertida.cenas = ["investigacao", "social"];
  assert.ok(T.validarCartas(sc2).some((m) => m.includes("5") && m.includes("combate")));
  const um = baralho(); um[5].normal.cenas = ["social", "exploracao"]; um[5].invertida = { simbolo: "x", status: "indefinido" };
  assert.ok(T.validarCartas(um).some((m) => m.includes("5") && m.includes("combate")));
  const tudoInd = baralho(); tudoInd[5].normal = { simbolo: "x", status: "indefinido" }; tudoInd[5].invertida = { simbolo: "y", status: "indefinido" };
  assert.deepEqual(T.validarCartas(tudoInd), []);
  const okc = baralho(); okc[8].normal.cenas = ["investigacao", "exploracao", "combate"];
  assert.deepEqual(T.validarCartas(okc), []);
});

test("carregarEstado: lixo vira estado inicial", () => {
  const ini = T.estadoInicial();
  for (const raw of [null, undefined, "", "{", "[]", "null", '{"cargas":"7"}', '{"cargas":-1}', '{"cargas":4}', '{"cargas":1.5}', '{"cargas":null}', "{}"]) {
    assert.deepEqual(T.carregarEstado(raw), ini, String(raw));
  }
});

test("carregarEstado: ida e volta", () => {
  let e = T.tirarMagica(T.estadoInicial());
  e = T.lerLivre(e);
  assert.deepEqual(T.carregarEstado(JSON.stringify(e)), e);
  e = T.escolher(e, 1);
  assert.deepEqual(T.carregarEstado(JSON.stringify(e)), e);
  const f = { cargas: 0, magica: null, livre: null };
  assert.deepEqual(T.carregarEstado(JSON.stringify(f)), f);
});

test("carregarEstado: descarta pedaços inválidos", () => {
  const ok = [{ numero: 1, orientacao: "normal" }, { numero: 2, orientacao: "invertida" }, { numero: 3, orientacao: "normal" }];
  const mk = (magica, livre) => JSON.stringify({ cargas: 2, magica, livre });
  const load = (m, l) => T.carregarEstado(mk(m, l));

  assert.equal(load({ cartas: [{ ...ok[0], numero: 22 }, ok[1], ok[2]], escolha: null }, null).magica, null);
  assert.equal(load({ cartas: [{ ...ok[0], numero: -1 }, ok[1], ok[2]], escolha: null }, null).magica, null);
  assert.equal(load({ cartas: [{ ...ok[0], numero: 1.5 }, ok[1], ok[2]], escolha: null }, null).magica, null);
  assert.equal(load({ cartas: [ok[0], { ...ok[1], numero: 1 }, ok[2]], escolha: null }, null).magica, null);
  assert.equal(load({ cartas: ok.slice(0, 2), escolha: null }, null).magica, null);
  assert.equal(load({ cartas: [ok[0], { ...ok[1], orientacao: "normal" }, ok[2]], escolha: null }, null).magica, null);
  assert.equal(load({ cartas: ok, escolha: 3 }, null).magica, null);
  assert.equal(load({ cartas: ok, escolha: "1" }, null).magica, null);
  assert.equal(load("x", null).magica, null);
  assert.deepEqual(load({ cartas: ok, escolha: 2 }, null).magica, { cartas: ok, escolha: 2, trocou: null });
  // pedaço inválido não derruba o outro
  const r = load({ cartas: ok, escolha: 9 }, { cartas: ok });
  assert.equal(r.magica, null);
  assert.deepEqual(r.livre, { cartas: ok });
  assert.equal(r.cargas, 2);
  assert.equal(load(null, { cartas: ok.slice(1) }).livre, null);
});

test("carregarEstado: trocou", () => {
  const ok = [{ numero: 1, orientacao: "normal" }, { numero: 2, orientacao: "invertida" }, { numero: 3, orientacao: "normal" }];
  const load = (m) => T.carregarEstado(JSON.stringify({ cargas: 2, magica: m, livre: null }));
  const base = { cartas: ok, escolha: null };
  assert.deepEqual(load(base).magica, { ...base, trocou: null }); // sem o campo
  assert.deepEqual(load({ ...base, trocou: false }).magica, { ...base, trocou: null });
  for (const v of [null, 0, 1, 2]) assert.deepEqual(load({ ...base, trocou: v }).magica, { ...base, trocou: v });
  for (const v of [true, 3, -1, 1.5, "1", "sim"]) assert.equal(load({ ...base, trocou: v }).magica, null, String(v));
  const e = T.trocar(T.tirarMagica(T.estadoInicial()), 0);
  assert.deepEqual(T.carregarEstado(JSON.stringify(e)), e);
});

test("trocar", () => {
  const e = T.tirarMagica(T.estadoInicial(), seq([0, 0, 0])); // 0,1,2
  const r = T.trocar(e, 1, seq([0]));
  assert.notEqual(r, e);
  assert.deepEqual(r.magica.cartas.map((c) => c.numero), [0, 3, 2]); // pula 0,1,2 -> 3
  assert.deepEqual(r.magica.cartas.map((c) => c.orientacao), ORI);
  assert.equal(r.magica.trocou, 1);
  assert.equal(r.magica.escolha, null);
  assert.equal(r.cargas, e.cargas);
  assert.equal(r.livre, e.livre);
  assert.equal(e.magica.trocou, null); // não mutou
  assert.equal(e.magica.cartas[1].numero, 1);
  // rng alto: último disponível (21) também é válido
  const r2 = T.trocar(e, 0, seq([18]));
  assert.equal(r2.magica.cartas[0].numero, 21);

  for (let k = 0; k < 500; k++) {
    const t = T.tirarMagica(T.estadoInicial());
    const i = k % 3;
    const u = T.trocar(t, i);
    const antes = t.magica.cartas.map((c) => c.numero);
    const depois = u.magica.cartas.map((c) => c.numero);
    assert.equal(new Set(depois).size, 3);
    assert.ok(depois[i] >= 0 && depois[i] <= 21 && !antes.includes(depois[i]));
    depois.forEach((n, j) => { if (j !== i) assert.equal(n, antes[j]); });
    assert.deepEqual(u.magica.cartas.map((c) => c.orientacao), ORI);
    assert.equal(u.cargas, t.cargas);
    assert.equal(u.magica.trocou, i);
  }
});

test("trocar: não age fora das regras", () => {
  const e = T.tirarMagica(T.estadoInicial());
  const t = T.trocar(e, 0);
  assert.equal(T.trocar(t, 1), t); // segunda troca
  const t0 = T.trocar(e, 0);
  assert.equal(t0.magica.trocou, 0); // índice 0 também bloqueia (não é falsy-bug)
  assert.equal(T.trocar(t0, 0), t0);
  const esc = T.escolher(e, 0);
  assert.equal(T.trocar(esc, 1), esc); // depois de escolher
  const vazio = T.estadoInicial();
  assert.equal(T.trocar(vazio, 0), vazio);
  for (const i of [3, -1, "1", 1.5, null, undefined]) assert.equal(T.trocar(e, i), e, String(i));
  // nova tiragem após escolha zera trocou
  const n = T.tirarMagica(T.escolher(t, 0));
  assert.equal(n.magica.trocou, null);
});

test("destacar: *texto* vira <em>texto</em>; resto intacto", () => {
  assert.equal(T.destacar("Conjura *Sono*: alvo dorme."), "Conjura <em>Sono</em>: alvo dorme.");
  assert.equal(T.destacar("a *b* c *d*"), "a <em>b</em> c <em>d</em>");
  assert.equal(T.destacar("sem destaque"), "sem destaque");
  assert.equal(T.destacar("2 * 3"), "2 * 3");
});
