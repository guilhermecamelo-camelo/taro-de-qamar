// Junta os códigos de voto num JSON.
// Uso: cole todas as mensagens recebidas num arquivo (ex.: codigos.txt) e rode
//   node apurar.js codigos.txt
// Sai o votos.json (Quem é mais provável de…) e o votos-classicas.json (Clássicos do Ano). Se alguém mandou duas vezes, vale o último código do arquivo.
const fs = require("fs");
const vm = require("vm");

const { MEMBROS, VOTAVEIS, VOTACOES } = vm.runInNewContext(fs.readFileSync(__dirname + "/dados.js", "utf8") + "; ({ MEMBROS, VOTAVEIS, VOTACOES })");

// votacao: "awards" (padrão) ou "classicas". Código de outra votação é pulado em silêncio.
function ler(texto, votacao = "awards") {
  const PERGUNTAS = VOTACOES.find((v) => v.id === votacao).blocos.flatMap((b) => b.perguntas.map((p) => ({ id: p.id, bloco: b.id, texto: p.texto, candidatos: p.opcoes || VOTAVEIS })));
  const porVotante = {};
  for (const [, b64] of texto.matchAll(/DIDICOS:([A-Za-z0-9_-]+)/g)) {
    let d;
    try { d = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")); } catch { console.warn("Código quebrado, ignorado:", b64.slice(0, 20) + "…"); continue; }
    if ((d.k || "awards") !== votacao) continue;
    const votante = MEMBROS[d.e];
    if (!votante || !Array.isArray(d.r) || d.r.length !== PERGUNTAS.length) { console.warn("Código inválido, ignorado:", b64.slice(0, 20) + "…"); continue; }
    porVotante[votante.id] = {
      votante: votante.id,
      votos: PERGUNTAS.map((q, n) => ({ pergunta: q.id, bloco: q.bloco, ranking: d.r[n].map((i) => q.candidatos[i].id), causo: (d.c || {})[n] || "", ...((d.t || {})[n] ? { texto: d.t[n] } : {}), ...((d.n || {})[n] ? { notas: d.n[n] } : {}) })),
      palpite: d.p || "",
      faltou: d.f || "",
    };
  }
  const recebidos = Object.keys(porVotante);
  return { perguntas: PERGUNTAS.map(({ candidatos, ...q }) => q), recebidos, faltam: MEMBROS.map((m) => m.id).filter((id) => !recebidos.includes(id)), cedulas: Object.values(porVotante) };
}

if (require.main === module) {
  const arquivo = process.argv[2];
  if (!arquivo) { console.error("Uso: node apurar.js codigos.txt"); process.exit(1); }
  const texto = fs.readFileSync(arquivo, "utf8");
  for (const v of VOTACOES) {
    const saida = ler(texto, v.id);
    const nome = v.id === "awards" ? "votos.json" : `votos-${v.id}.json`;
    fs.writeFileSync(nome, JSON.stringify(saida, null, 2));
    console.log(`${v.titulo}: ${saida.recebidos.length} de ${MEMBROS.length} votaram. Faltam: ${saida.faltam.join(", ") || "ninguém"}. Gravado em ${nome}`);
  }
}
module.exports = { ler };
