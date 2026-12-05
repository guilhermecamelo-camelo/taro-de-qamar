// Didicos Awards: uma tela por vez, estado salvo no aparelho, envio no final.
const CHAVE = "didicos-awards-2026";
const MEDALHAS = ["🥇", "🥈", "🥉"];
const app = document.getElementById("app");
const membro = (id) => MEMBROS.find((m) => m.id === id);
const PERGUNTAS = BLOCOS.flatMap((b) => b.perguntas.map((p) => ({ ...p, bloco: b })));

// Roteiro: capa, quem é você, e para cada bloco uma abertura seguida das perguntas.
const PASSOS = [
  { tipo: "capa" },
  { tipo: "quem" },
  ...BLOCOS.flatMap((b) => [{ tipo: "abertura", bloco: b }, ...b.perguntas.map((p) => ({ tipo: "pergunta", bloco: b, pergunta: p }))]),
  { tipo: "extras" },
  { tipo: "fim" },
];

let estado = { eu: null, passo: 0, votos: {}, palpite: "", faltou: "", enviado: false, viaCodigo: false };
try { Object.assign(estado, JSON.parse(localStorage.getItem(CHAVE)) || {}); } catch {}

// Link pessoal: ?eu=jayjay já entra identificado.
const daUrl = new URLSearchParams(location.search).get("eu");
if (daUrl && membro(daUrl) && estado.eu !== daUrl) estado = { ...estado, eu: daUrl, passo: 0, votos: {}, enviado: false };
if (estado.eu && !membro(estado.eu)) estado.eu = null;

// Sem servidor, o voto viaja como um código: o JSON compacto em base64, que o apurar.js sabe ler.
function codigo() {
  const i = (id) => MEMBROS.findIndex((m) => m.id === id);
  const causos = {};
  PERGUNTAS.forEach((q, n) => { if (estado.votos[q.id].causo.trim()) causos[n] = estado.votos[q.id].causo.trim(); });
  const dados = { v: 1, e: i(estado.eu), r: PERGUNTAS.map((q) => estado.votos[q.id].ranking.map(i)), c: causos, p: estado.palpite, f: estado.faltou.trim() };
  const bytes = new TextEncoder().encode(JSON.stringify(dados));
  return "DIDICOS:" + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(estado));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const jacare = (mini) => {
  const svg = document.getElementById("tpl-jacare").content.firstElementChild.cloneNode(true);
  if (mini) svg.classList.add("mini");
  return svg.outerHTML;
};
// gorro: usa a versão natalina do boneco; brinde: a pose de copo erguido (quem está no pódio).
const rosto = (m, gorro, brinde) => `<img class="boneco" src="sprites/${gorro ? (brinde ? "gorro-brinde/" : "gorro/") : brinde ? "brinde/" : ""}${m.id}.png" alt="">`;
const fala = (texto) => `<div class="fala">${jacare(true)}<div class="balao">${esc(texto)}</div></div>`;

function ir(n) {
  estado.passo = Math.max(0, Math.min(PASSOS.length - 1, n));
  salvar();
  desenhar();
  window.scrollTo(0, 0);
}

function topo(passo) {
  const i = PERGUNTAS.findIndex((p) => p.id === passo.pergunta.id);
  return `<div class="topo"><button class="voltar" data-acao="voltar" aria-label="Voltar">‹</button>
    <span>${i + 1}/${PERGUNTAS.length}</span><div class="copo"><i style="width:${((i + 1) / PERGUNTAS.length) * 100}%"></i></div></div>`;
}

const telas = {
  capa: () => `
    <div class="pilha centro">
      <div class="cena"><img src="${eDia() ? "fundo-dia.webp" : "fundo.webp"}" width="1536" height="1024" alt="A turma no quintal da casa, na beira da Lagoa da Pampulha, com o Mineirão e a Igrejinha ao fundo"><canvas></canvas></div>
      <h1><small>🍻 Natal 19/12 🎅</small>Didicos Awards 2026</h1>
      <p class="suave">${PERGUNTAS.length} categorias. Em cada uma você monta o pódio: ouro, prata e bronze.<br>Leva uns 5 minutos. O voto é secreto.</p>
      <button class="btn" data-acao="avancar">${estado.eu ? `Entrar como ${esc(membro(estado.eu).nome)}` : "Começar"}</button>
      ${estado.eu ? `<button class="link" data-acao="trocar">Não sou ${esc(membro(estado.eu).nome)}</button>` : ""}
    </div>`,

  quem: () => `
    <div class="pilha">
      ${fala("Antes de tudo: quem é você na fila do pão?")}
      <h2>Quem está votando?</h2>
      <div class="grade">${MEMBROS.map((m) => `<button class="carta" data-eu="${m.id}">${rosto(m)}<div class="nome">${esc(m.nome)}</div></button>`).join("")}</div>
    </div>`,

  abertura: (p) => `
    <div class="capa pilha centro">
      ${jacare()}
      <p class="selo">${p.bloco.tema === "vorcaro" ? "Sigiloso" : "Rodada 1"}</p>
      <h1>${esc(p.bloco.titulo)}</h1>
      ${p.bloco.subtitulo ? `<p class="display">${esc(p.bloco.subtitulo)}</p>` : ""}
      <p class="suave">${esc(p.bloco.abertura)}</p>
      <button class="btn" data-acao="avancar">Bora</button>
      <button class="link" data-acao="voltar">Voltar</button>
    </div>`,

  pergunta: (p) => {
    const v = estado.votos[p.pergunta.id] || { ranking: [], causo: "" };
    return `
    <div class="pilha">
      ${topo(p)}
      <div><p class="suave">${esc(p.bloco.tema === "vorcaro" ? p.bloco.titulo + ": quem é mais provável de…" : p.bloco.titulo)}</p>
      <h2>${esc(p.pergunta.texto)}</h2></div>
      ${fala(p.pergunta.fala)}
      <div class="grade">${MEMBROS.map((m) => {
        const pos = v.ranking.indexOf(m.id);
        return `<button class="carta ${pos >= 0 ? "escolhida" : ""} ${m.id === estado.eu ? "eu" : ""}" data-voto="${m.id}" aria-pressed="${pos >= 0}">
          ${pos >= 0 ? `<span class="medalha">${MEDALHAS[pos]}</span>` : ""}${rosto(m, p.bloco.tema !== "vorcaro", pos >= 0)}<div class="nome">${esc(m.nome)}</div></button>`;
      }).join("")}</div>
      <div><label for="causo">Conta o causo <span class="suave">(opcional)</span></label>
      <textarea id="causo" rows="2" maxlength="280" placeholder="Por que o ouro vai para essa pessoa?"></textarea></div>
    </div>
    <div class="rodape"><div>
      <div class="podio">${MEDALHAS.map((md, i) => `<span class="${v.ranking[i] ? "ok" : ""}">${md} ${v.ranking[i] ? esc(membro(v.ranking[i]).nome) : "toque em alguém"}</span>`).join("")}</div>
      <button class="btn" data-acao="avancar" ${v.ranking.length < 3 ? "disabled" : ""}>${v.ranking.length < 3 ? `Faltam ${3 - v.ranking.length} no pódio` : "Próxima"}</button>
    </div></div>`;
  },

  extras: () => `
    <div class="pilha">
      ${fala("Últimas duas. Depois disso pode voltar a beber.")}
      <h2>Saideira</h2>
      <div><label for="palpite">Em qual categoria você acha que VOCÊ leva o ouro?</label>
      <select id="palpite"><option value="">Nenhuma, sou um santo</option>${PERGUNTAS.map((q) => `<option value="${q.id}">${esc(q.texto)}</option>`).join("")}</select></div>
      <div><label for="faltou">Que categoria faltou, e quem levaria? <span class="suave">(opcional)</span></label>
      <textarea id="faltou" rows="3" maxlength="400"></textarea></div>
      <p id="erro" class="aviso" hidden></p>
      <button id="planob" class="link" data-acao="planob" hidden>Mandar pelo WhatsApp mesmo assim</button>
      <button class="btn" data-acao="enviar">Fechar meus votos</button>
      <button class="link" data-acao="voltar">Voltar e revisar</button>
    </div>`,

  fim: () => `
    <div class="capa pilha centro">
      ${jacare()}
      <h1><small>${ENDPOINT && !estado.viaCodigo ? "Voto computado" : "Voto fechado"}</small>Valeu, ${esc(membro(estado.eu).nome)}!</h1>
      <div class="comprovante">
        COMPROVANTE DE VOTAÇÃO<br>DIDICOS AWARDS 2026<hr>
        Eleitor: ${esc(membro(estado.eu).nome).toUpperCase()}<br>Categorias: ${PERGUNTAS.length}<br>Crimes atribuídos: ${BLOCOS.find((b) => b.tema === "vorcaro").perguntas.length * 3}<hr>
        Resultado na festa de Natal, 19/12.<br>Delações não serão aceitas.
      </div>
      ${ENDPOINT && !estado.viaCodigo ? `<button class="btn" data-acao="compartilhar">Avisar no grupo que votei</button>` : `
      <p class="aviso"><b>Falta um passo.</b> Seu voto só conta quando o código secreto chegar no privado do Guilherme. Ninguém consegue ler o código a olho nu.</p>
      <button class="btn" data-acao="mandar">Mandar meu voto no WhatsApp</button>
      <button class="link" data-acao="copiar">Copiar o código</button>`}
      <button class="link" data-acao="refazer">Mudar meus votos</button>
    </div>`,
};

function desenhar() {
  if (estado.enviado) estado.passo = PASSOS.length - 1;
  if (!estado.eu && estado.passo > 1) estado.passo = 1;
  const passo = PASSOS[estado.passo];
  document.body.dataset.tema = passo.bloco ? passo.bloco.tema : "boteco";
  app.innerHTML = `<div class="entra">${telas[passo.tipo](passo)}</div>`;
  // Textos digitados entram por propriedade, não por HTML.
  if (passo.tipo === "pergunta") document.getElementById("causo").value = (estado.votos[passo.pergunta.id] || {}).causo || "";
  if (passo.tipo === "capa") iniciarCena(app.querySelector(".cena canvas"));
  if (passo.tipo === "extras") {
    document.getElementById("palpite").value = estado.palpite;
    document.getElementById("faltou").value = estado.faltou;
  }
}

function votar(id) {
  const pid = PASSOS[estado.passo].pergunta.id;
  const v = (estado.votos[pid] ||= { ranking: [], causo: "" });
  const pos = v.ranking.indexOf(id);
  if (pos >= 0) v.ranking.splice(pos, 1);
  else if (v.ranking.length < 3) v.ranking.push(id);
  else return;
  salvar();
  const y = window.scrollY;
  desenhar();
  window.scrollTo(0, y);
}

async function enviar(botao) {
  const erro = document.getElementById("erro");
  const dados = {
    votante: estado.eu,
    votos: PERGUNTAS.map((q) => ({ bloco: q.bloco.id, pergunta: q.id, ranking: estado.votos[q.id].ranking, causo: estado.votos[q.id].causo })),
    palpite: estado.palpite,
    faltou: estado.faltou,
  };
  if (ENDPOINT) {
    botao.disabled = true;
    botao.textContent = "Enviando…";
    try {
      // Sem cabeçalho de tipo: assim o navegador não faz preflight e o Apps Script aceita.
      const r = await (await fetch(ENDPOINT, { method: "POST", body: JSON.stringify(dados) })).json();
      if (!r.ok) throw new Error(r.erro || "resposta inesperada");
    } catch (e) {
      erro.hidden = false;
      erro.textContent = "Não consegui enviar. Seus votos estão salvos neste aparelho: confira a internet e tente de novo.";
      botao.disabled = false;
      botao.textContent = "Tentar de novo";
      document.getElementById("planob").hidden = false;
      return;
    }
  }
  estado.viaCodigo = !ENDPOINT;
  estado.enviado = true;
  ir(PASSOS.length - 1);
}

app.addEventListener("click", (e) => {
  const alvo = e.target.closest("button");
  if (!alvo) return;
  if (alvo.dataset.eu) {
    if (estado.eu !== alvo.dataset.eu) estado.votos = {};
    estado.eu = alvo.dataset.eu;
    return ir(estado.passo + 1);
  }
  if (alvo.dataset.voto) return votar(alvo.dataset.voto);
  const acoes = {
    // Quem já está identificado pula a tela "quem é você".
    avancar: () => ir(estado.passo + (PASSOS[estado.passo].tipo === "capa" && estado.eu ? 2 : 1)),
    voltar: () => ir(estado.passo - (PASSOS[estado.passo - 1].tipo === "quem" ? 2 : 1)),
    trocar: () => { estado.eu = null; estado.votos = {}; ir(1); },
    enviar: () => enviar(alvo),
    planob: () => { estado.viaCodigo = true; estado.enviado = true; ir(PASSOS.length - 1); },
    refazer: () => { estado.enviado = false; ir(PASSOS.findIndex((p) => p.tipo === "pergunta")); },
    mandar: () => { location.href = "https://wa.me/?text=" + encodeURIComponent("Meu voto no Didicos Awards 🐊\n" + codigo()); },
    copiar: () => navigator.clipboard.writeText(codigo()).then(() => { alvo.textContent = "Código copiado. Cola no privado do Guilherme."; }),
    compartilhar: () => {
      const texto = "🐊🍻 Já votei no Didicos Awards 2026. E você, vai deixar os outros decidirem quem é o mais criminoso do grupo?";
      if (navigator.share) navigator.share({ text: texto }).catch(() => {});
      else location.href = "https://wa.me/?text=" + encodeURIComponent(texto);
    },
  };
  acoes[alvo.dataset.acao]?.();
});

app.addEventListener("input", (e) => {
  const passo = PASSOS[estado.passo];
  if (e.target.id === "causo") (estado.votos[passo.pergunta.id] ||= { ranking: [], causo: "" }).causo = e.target.value;
  if (e.target.id === "palpite") estado.palpite = e.target.value;
  if (e.target.id === "faltou") estado.faltou = e.target.value;
  salvar();
});

desenhar();
