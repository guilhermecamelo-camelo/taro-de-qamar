// Didicos Awards: guarda os votos num Redis da Upstash (plano grátis, ligado pelo painel da Vercel).
// POST  /api/didicos                 grava a cédula de um votante (a última enviada substitui a anterior)
// GET   /api/didicos?senha=...       devolve todas as cédulas; só funciona com a senha de DIDICOS_SENHA
// Ninguém consegue ler o acumulado sem a senha, e a senha não fica no código.
const crypto = require("crypto");

const URL_BANCO = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CHAVE = "didicos:2026:cedulas";
const ID = /^[a-z][a-z-]{1,24}$/;

async function redis(...comando) {
  const r = await fetch(URL_BANCO, { method: "POST", headers: { Authorization: "Bearer " + TOKEN }, body: JSON.stringify(comando) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "banco respondeu " + r.status);
  return j.result;
}

// Devolve a cédula limpa, ou null se o formato não for o esperado.
function validar(d) {
  if (!d || typeof d !== "object" || !ID.test(d.votante) || !Array.isArray(d.votos) || d.votos.length < 1 || d.votos.length > 30) return null;
  const votos = [];
  for (const v of d.votos) {
    const ok = v && ID.test(v.pergunta) && Array.isArray(v.ranking) && v.ranking.length === 3
      && v.ranking.every((x) => ID.test(x)) && new Set(v.ranking).size === 3;
    if (!ok) return null;
    votos.push({ bloco: String(v.bloco || "").slice(0, 30), pergunta: v.pergunta, ranking: v.ranking, causo: String(v.causo || "").slice(0, 280) });
  }
  return { votante: d.votante, votos, palpite: String(d.palpite || "").slice(0, 30), faltou: String(d.faltou || "").slice(0, 400) };
}

const mesmaSenha = (a, b) => {
  const [x, y] = [a, b].map((s) => crypto.createHash("sha256").update(String(s)).digest());
  return crypto.timingSafeEqual(x, y);
};

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_BANCO || !TOKEN) return res.status(500).json({ ok: false, erro: "banco não configurado" });
  try {
    if (req.method === "POST") {
      let corpo = req.body;
      if (typeof corpo === "string") { try { corpo = JSON.parse(corpo); } catch { corpo = null; } }
      const cedula = validar(corpo);
      if (!cedula) return res.status(400).json({ ok: false, erro: "cédula inválida" });
      cedula.data = new Date().toISOString();
      await redis("HSET", CHAVE, cedula.votante, JSON.stringify(cedula));
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const senha = process.env.DIDICOS_SENHA;
      if (!senha || !req.query.senha || !mesmaSenha(req.query.senha, senha)) return res.status(401).json({ ok: false, erro: "senha errada" });
      const bruto = (await redis("HGETALL", CHAVE)) || [];
      const cedulas = [];
      for (let i = 1; i < bruto.length; i += 2) cedulas.push(JSON.parse(bruto[i]));
      cedulas.sort((a, b) => a.votante.localeCompare(b.votante));
      return res.status(200).json({ ok: true, total: cedulas.length, recebidos: cedulas.map((c) => c.votante), cedulas });
    }
    return res.status(405).json({ ok: false, erro: "método não aceito" });
  } catch (e) {
    return res.status(500).json({ ok: false, erro: "falha ao falar com o banco" });
  }
};
module.exports.validar = validar;
