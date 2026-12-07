// Didicos Awards: guarda os votos num Redis da Upstash (plano grátis, ligado pelo painel da Vercel).
// POST  /api/didicos                 grava a cédula de um votante (a última enviada substitui a anterior)
// GET   /api/didicos?votante=id      diz só em quais votações essa pessoa já votou, sem mostrar o voto
// POST  /api/didicos {acao:"iniciou"} marca que a pessoa começou uma votação (para o painel)
// GET   /api/didicos?cedulas=id      o voto dessa pessoa nas três votações, para editar em outro aparelho (sem senha)
// GET   /api/didicos?painel=1        quem começou e quem fechou cada votação, aberto para todos, sem mostrar o voto
// GET   /api/didicos?senha=...&historico=1  todos os envios, inclusive os que foram substituídos por uma edição
// GET   /api/didicos?senha=...       devolve todas as cédulas; só funciona com a senha de DIDICOS_SENHA
//                                    (&votacao=classicas ou &votacao=analytics para as outras votações)
// Ninguém consegue ler o acumulado sem a senha, e a senha não fica no código.
const crypto = require("crypto");

const URL_BANCO = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
// Uma gaveta por votação. Cédula sem "votacao" é do Didicos Awards (a primeira).
const CHAVES = { awards: "didicos:2026:cedulas", classicas: "didicos:2026:classicas", analytics: "didicos:2026:analytics" };
const chaveDe = (votacao) => (votacao == null ? CHAVES.awards : Object.hasOwn(CHAVES, votacao) ? CHAVES[votacao] : null);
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
    if (!v || !ID.test(v.pergunta) || !Array.isArray(v.ranking)) return null;
    // Notas (Didicos Analytics): duas notas inteiras de 0 a 10 para outra pessoa, nunca para si.
    if (Array.isArray(v.notas)) {
      const ok = v.notas.length === 2 && v.notas.every((n) => Number.isInteger(n) && n >= 0 && n <= 10) && v.ranking.length === 0 && v.pergunta !== d.votante;
      if (!ok) return null;
      votos.push({ bloco: String(v.bloco || "").slice(0, 30), pergunta: v.pergunta, ranking: [], notas: v.notas });
      continue;
    }
    // Um pódio de três, um voto único ou uma resposta escrita.
    const texto = String(v.texto || "").trim().slice(0, 280);
    const podio = [1, 3].includes(v.ranking.length) && v.ranking.every((x) => ID.test(x)) && new Set(v.ranking).size === v.ranking.length;
    if (!podio && !(v.ranking.length === 0 && texto)) return null;
    const voto = { bloco: String(v.bloco || "").slice(0, 30), pergunta: v.pergunta, ranking: v.ranking, causo: String(v.causo || "").slice(0, 280) };
    if (!podio) voto.texto = texto;
    votos.push(voto);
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
      if (corpo && corpo.acao === "iniciou") {
        const chave = chaveDe(corpo.votacao);
        if (!chave || !ID.test(corpo.votante)) return res.status(400).json({ ok: false, erro: "pedido inválido" });
        await redis("SADD", chave + ":iniciou", corpo.votante);
        return res.status(200).json({ ok: true });
      }
      const cedula = validar(corpo);
      const chave = chaveDe(corpo && corpo.votacao);
      if (!cedula || !chave) return res.status(400).json({ ok: false, erro: "cédula inválida" });
      cedula.data = new Date().toISOString();
      await redis("HSET", chave, cedula.votante, JSON.stringify(cedula));
      // Histórico: cada envio fica guardado, na ordem em que chegou. Para o resultado só vale o último.
      await redis("RPUSH", chave + ":historico", JSON.stringify(cedula));
      return res.status(200).json({ ok: true, data: cedula.data });
    }
    if (req.method === "GET" && req.query.painel) {
      const painel = {};
      for (const [id, chave] of Object.entries(CHAVES)) {
        painel[id] = { iniciou: (await redis("SMEMBERS", chave + ":iniciou")) || [], votou: (await redis("HKEYS", chave)) || [] };
      }
      // No Analytics, quantas pessoas cada um já avaliou (só a contagem, nunca as notas). Com isso a capa mostra
      // em amarelo quem enviou sem avaliar todo mundo, como quem votou antes de entrar alguém novo no grupo.
      const linhas = (await redis("HGETALL", CHAVES.analytics)) || [];
      painel.analytics.avaliados = {};
      for (let i = 0; i < linhas.length; i += 2) {
        try { painel.analytics.avaliados[linhas[i]] = JSON.parse(linhas[i + 1]).votos.filter((v) => Array.isArray(v.notas)).length; } catch {}
      }
      return res.status(200).json({ ok: true, painel });
    }
    // O voto de uma pessoa, para ela editar em outro aparelho. Não há senha nem login: quem escolher o nome
    // de alguém no site recebe o voto dessa pessoa. O acumulado de todos continua só com a senha.
    if (req.method === "GET" && req.query.cedulas) {
      if (!ID.test(req.query.cedulas)) return res.status(400).json({ ok: false, erro: "votante inválido" });
      const cedulas = {};
      for (const [id, chave] of Object.entries(CHAVES)) {
        const bruto = await redis("HGET", chave, req.query.cedulas);
        cedulas[id] = bruto ? JSON.parse(bruto) : null;
      }
      return res.status(200).json({ ok: true, cedulas });
    }
    if (req.method === "GET" && req.query.votante) {
      if (!ID.test(req.query.votante)) return res.status(400).json({ ok: false, erro: "votante inválido" });
      const votou = {};
      for (const [id, chave] of Object.entries(CHAVES)) votou[id] = (await redis("HEXISTS", chave, req.query.votante)) === 1;
      return res.status(200).json({ ok: true, votou });
    }
    if (req.method === "GET") {
      const chave = chaveDe(req.query.votacao);
      if (!chave) return res.status(400).json({ ok: false, erro: "votação desconhecida" });
      const senha = process.env.DIDICOS_SENHA;
      if (!senha || !req.query.senha || !mesmaSenha(req.query.senha, senha)) return res.status(401).json({ ok: false, erro: "senha errada" });
      if (req.query.historico) {
        const envios = ((await redis("LRANGE", chave + ":historico", 0, -1)) || []).map((x) => JSON.parse(x));
        return res.status(200).json({ ok: true, total: envios.length, envios });
      }
      const bruto = (await redis("HGETALL", chave)) || [];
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
