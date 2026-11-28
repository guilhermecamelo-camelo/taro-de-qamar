const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { validarCartas } = require("../logic.js");

const src = fs.readFileSync(path.join(__dirname, "..", "cartas.js"), "utf8");
const ctx = {};
vm.runInNewContext(src, { window: ctx });

// Normaliza objetos de outro realm (vm) para comparar com deepEqual.
const cartas = JSON.parse(JSON.stringify(ctx.CARTAS));

const NOMES = {
  0: "O Louco",
  1: "O Mago",
  2: "A Sacerdotisa",
  3: "A Imperatriz",
  4: "O Imperador",
  5: "O Hierofante",
  6: "Os Enamorados",
  7: "A Carruagem",
  8: "A Força",
  9: "O Eremita",
  10: "A Roda da Fortuna",
  11: "A Justiça",
  12: "O Enforcado",
  13: "A Morte",
  14: "A Temperança",
  15: "O Diabo",
  16: "A Torre",
  17: "A Estrela",
  18: "A Lua",
  19: "O Sol",
  20: "O Julgamento",
  21: "O Mundo",
};

test("cartas.js passa na validação", () => {
  assert.deepEqual(validarCartas(ctx.CARTAS), []);
});

test("22 Arcanos com os nomes esperados por número", () => {
  assert.equal(cartas.length, 22);
  const nomes = Object.fromEntries(cartas.map((c) => [c.numero, c.nome]));
  assert.deepEqual(nomes, NOMES);
});
