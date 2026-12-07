// Didicos Awards: uma tela por vez, estado salvo no aparelho, envio no final.
// Fora de uma votação existem duas telas: a capa, que também lista as votações, e o "quem é você". Dentro, cada votação tem o seu roteiro.
const CHAVE = "didicos-awards-2026";
const MEDALHAS = ["🥇", "🥈", "🥉"];
const app = document.getElementById("app");
const membro = (id) => MEMBROS.find((m) => m.id === id);

// Roteiro de cada votação: para cada bloco uma abertura seguida das perguntas, depois o fechamento e o comprovante.
for (const v of VOTACOES) {
  v.escolhas ||= 3;
  v.perguntas = v.blocos.flatMap((b) => b.perguntas.map((p) => ({ ...p, bloco: b })));
  v.passos = [
    ...v.blocos.flatMap((b) => [{ tipo: "abertura", bloco: b }, ...b.perguntas.map((p) => ({ tipo: "pergunta", bloco: b, pergunta: p }))]),
    { tipo: "extras" },
    { tipo: "fim" },
  ];
}
const votacao = (id) => VOTACOES.find((v) => v.id === id);
const candidatos = (p) => p.opcoes || VOTAVEIS;
const novaCedula = () => ({ passo: 0, votos: {}, palpite: "", faltou: "", enviado: false, viaCodigo: false });
const votoVazio = () => ({ ranking: [], causo: "", texto: "" });
const respondida = (p, voto, v = atual()) => !!voto && (p.nota ? Array.isArray(voto.notas) && voto.notas.every((n) => n != null) : p.livre ? !!(voto.texto || "").trim() : voto.ranking.length === v.escolhas);
// Na votação de notas ninguém avalia a si mesmo: a própria pessoa sai do roteiro.
const passosDe = (v) => v.passos.filter((p) => !(p.pergunta && p.pergunta.alvo === estado.eu));
const perguntasDe = (v) => v.perguntas.filter((p) => p.alvo !== estado.eu);

let estado = { eu: null, fora: "capa", atual: null, v: {} };
try {
  const salvo = JSON.parse(localStorage.getItem(CHAVE)) || {};
  if (salvo.v) Object.assign(estado, salvo);
  else if (salvo.eu) {
    // Formato antigo, de quando só existia o Didicos Awards (a capa e o "quem é você" eram os passos 0 e 1).
    const c = { ...novaCedula(), votos: salvo.votos || {}, palpite: salvo.palpite || "", faltou: salvo.faltou || "", enviado: !!salvo.enviado, viaCodigo: !!salvo.viaCodigo };
    c.passo = Math.max(0, (salvo.passo || 0) - 2);
    estado = { eu: salvo.eu, fora: "capa", atual: null, v: { awards: c } };
  }
} catch {}
for (const v of VOTACOES) {
  const c = (estado.v[v.id] = { ...novaCedula(), ...estado.v[v.id] });
  c.passo = Math.min(c.passo, passosDe(v).length - 1);
  // Se a votação mudou depois de alguém começar (menos escolhas, pergunta retirada), o que sobrou é aparado.
  for (const voto of Object.values(c.votos)) if (voto.ranking.length > v.escolhas) voto.ranking.length = v.escolhas;
  // Quem já tem votos volta para a primeira categoria sem resposta. Vale também para quem tinha fechado
  // o voto antes de entrar uma categoria nova: a votação reabre só para ela.
  const falta = passosDe(v).findIndex((p) => p.tipo === "pergunta" && !p.pergunta.livre && !respondida(p.pergunta, c.votos[p.pergunta.id], v));
  if (Object.keys(c.votos).length && falta >= 0) { c.passo = falta; c.enviado = false; }
  // Tudo respondido mas ainda não enviado (uma edição pela metade): volta para a revisão.
  if (Object.keys(c.votos).length && falta < 0 && !c.enviado) c.passo = passosDe(v).length - 2;
  c.revisando = false;
}
// Abrir ou recarregar o link sempre cai na capa: é ela que mostra onde a pessoa parou em cada votação.
estado.atual = null;
estado.fora = "capa";

// Link pessoal: ?eu=jayjay já entra identificado.
const daUrl = new URLSearchParams(location.search).get("eu");
if (daUrl && membro(daUrl) && estado.eu !== daUrl) trocarDe(daUrl);
if (estado.eu && !membro(estado.eu)) trocarDe(null);

function trocarDe(id) {
  estado.eu = id;
  estado.atual = null;
  estado.fora = "capa";
  for (const v of VOTACOES) estado.v[v.id] = novaCedula();
}

const atual = () => votacao(estado.atual);
const cedula = () => estado.v[estado.atual];
const passoAtual = () => passosDe(atual())[cedula().passo];

// O que o servidor sabe: quem começou e quem fechou cada votação. É o painel da capa, aberto para todos.
// Só diz a situação de cada um, nunca o voto.
let painel = null;
const noPainel = (v, lista, id) => !!painel && ((painel[v.id] || {})[lista] || []).includes(id);
// Terminou de verdade: enviou e, numa votação de notas, avaliou todos os outros (inclusive quem entrou depois).
// Sem a contagem do servidor (versão antiga da função), vale só ter enviado.
const completo = (v, id) => {
  if (!noPainel(v, "votou", id)) return false;
  const avaliados = ((painel[v.id] || {}).avaliados || {})[id];
  return avaliados == null || avaliados >= v.perguntas.filter((p) => p.nota && p.alvo !== id).length;
};
async function consultar() {
  if (!ENDPOINT) return;
  try {
    const r = await (await fetch(ENDPOINT + "?painel=1")).json();
    if (!r.ok) return;
    painel = r.painel;
    // Só os cartões e a tabela são refeitos, para a animação da capa não recomeçar.
    const urnas = document.getElementById("urnas");
    if (urnas) urnas.innerHTML = cartoes();
    const quadro = document.getElementById("painel");
    if (quadro) quadro.innerHTML = tabela();
    await trazerVotos();
  } catch {}
}

// Traz do servidor o voto de quem está identificado, para editar em qualquer aparelho.
// Não mexe em votação que a pessoa está preenchendo ou editando aqui; só preenche a que está vazia
// ou a que foi enviada daqui e depois mudou em outro aparelho.
async function trazerVotos() {
  const eu = estado.eu;
  if (!eu || !VOTACOES.some((v) => noPainel(v, "votou", eu))) return;
  const r = await (await fetch(ENDPOINT + "?cedulas=" + encodeURIComponent(eu))).json();
  if (!r.ok || estado.eu !== eu || estado.atual) return;
  let mudou = false;
  for (const v of VOTACOES) {
    const doServidor = r.cedulas[v.id], c = estado.v[v.id];
    const vazia = !Object.keys(c.votos).length && c.passo === 0;
    if (!doServidor || !(vazia || (c.enviado && c.data !== doServidor.data))) continue;
    const votos = {};
    for (const p of perguntasDe(v)) {
      const voto = doServidor.votos.find((x) => x.pergunta === p.id);
      if (!voto) continue;
      const validos = (voto.ranking || []).filter((id) => candidatos(p).some((x) => x.id === id)).slice(0, v.escolhas);
      votos[p.id] = { ...votoVazio(), ranking: validos, causo: voto.causo || "", texto: voto.texto || "" };
      if (p.nota && Array.isArray(voto.notas)) votos[p.id].notas = voto.notas;
    }
    Object.assign(c, novaCedula(), { votos, palpite: doServidor.palpite || "", faltou: doServidor.faltou || "", data: doServidor.data });
    // Se entrou categoria nova depois do voto, a votação reabre nela; senão fica como enviada.
    const falta = passosDe(v).findIndex((p) => p.tipo === "pergunta" && !respondida(p.pergunta, c.votos[p.pergunta.id], v));
    if (falta >= 0) c.passo = falta;
    else { c.enviado = true; c.passo = passosDe(v).length - 1; }
    mudou = true;
  }
  if (!mudou) return;
  salvar();
  const urnas = document.getElementById("urnas");
  if (urnas) urnas.innerHTML = cartoes();
}

// Avisa o servidor que a pessoa começou uma votação (uma vez só por votação).
function avisarInicio(v) {
  const c = estado.v[v.id], eu = estado.eu;
  if (!ENDPOINT || !eu || c.avisou || c.enviado || !Object.values(c.votos).some((x) => x.ranking.length || (x.notas || []).some((n) => n != null))) return;
  c.avisou = true;
  fetch(ENDPOINT, { method: "POST", body: JSON.stringify({ acao: "iniciou", votacao: v.id, votante: eu }) })
    .then((r) => { if (!r.ok) throw 0; salvar(); })
    .catch(() => { c.avisou = false; });
}

// Sem servidor, o voto viaja como um código: o JSON compacto em base64, que o apurar.js sabe ler.
function codigo() {
  const v = atual(), c = cedula();
  const causos = {}, textos = {}, notas = {};
  const r = v.perguntas.map((q, n) => {
    const voto = c.votos[q.id] || votoVazio();
    if ((voto.causo || "").trim()) causos[n] = voto.causo.trim();
    if ((voto.texto || "").trim()) textos[n] = voto.texto.trim();
    if (voto.notas) notas[n] = voto.notas;
    return voto.ranking.map((id) => candidatos(q).findIndex((x) => x.id === id));
  });
  const dados = { v: 1, e: MEMBROS.findIndex((m) => m.id === estado.eu), r, c: causos, p: c.palpite, f: c.faltou.trim() };
  if (v.id !== "awards") Object.assign(dados, { k: v.id, t: textos, n: notas });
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

function mostrar() {
  salvar();
  desenhar();
  window.scrollTo(0, 0);
}
function ir(n) {
  cedula().passo = Math.max(0, Math.min(passosDe(atual()).length - 1, n));
  mostrar();
}
function sair(tela) {
  if (estado.atual) cedula().revisando = false;
  estado.atual = null;
  estado.fora = tela;
  mostrar();
}

function topo(passo) {
  const qs = perguntasDe(atual());
  const i = qs.findIndex((p) => p.id === passo.pergunta.id);
  return `<div class="topo"><button class="voltar" data-acao="voltar" aria-label="Voltar">‹</button>
    <span>${i + 1}/${qs.length}</span><div class="copo"><i style="width:${((i + 1) / qs.length) * 100}%"></i></div></div>`;
}

// Situação de uma votação para quem está identificado: o que este aparelho guarda e o que o servidor diz.
function situacao(v) {
  const c = estado.v[v.id];
  const feitas = perguntasDe(v).filter((p) => respondida(p, c.votos[p.id], v)).length;
  if (c.enviado && c.viaCodigo) return { classe: "ok", selo: "✅ Voto fechado", texto: "Confira se o código chegou no privado do Camelo.", botao: "Ver comprovante" };
  if (c.enviado) return { classe: "ok", selo: "✅ Você já votou", texto: "Dá para mudar o voto até a festa.", botao: "Ver comprovante" };
  if (feitas === perguntasDe(v).length) {
    return { classe: "meio", selo: "✏️ Falta fechar o voto", texto: noPainel(v, "votou", estado.eu) ? "Sua edição ainda não foi enviada. Vale o voto anterior." : "Tudo respondido. Falta enviar.", botao: "Revisar e enviar" };
  }
  if (feitas || c.passo > 0) {
    const parou = passosDe(v)[c.passo].pergunta;
    return { classe: "meio", selo: `⏳ Em andamento: ${feitas}/${perguntasDe(v).length}`, texto: parou ? `Você parou em: ${parou.texto}` : "Seus votos estão salvos neste aparelho.", botao: "Continuar" };
  }
  if (noPainel(v, "votou", estado.eu)) return { classe: "ok", selo: "✅ Você já votou", texto: "", botao: "Carregando…" };
  return { classe: "", selo: "Você ainda não votou", texto: "", botao: "Votar" };
}

// Os cartões das votações, com a situação de cada uma.
const cartoes = () => VOTACOES.map((v) => {
  const s = situacao(v);
  return `
      <button class="urna ${s.classe}" data-votacao="${v.id}">
        <span class="icone">${v.icone}</span>
        <span class="miolo"><b>${esc(v.titulo)}</b>
        <span class="status">${esc(s.selo)}</span>${s.classe === "meio" ? `<span class="suave">${esc(s.texto)}</span>` : ""}</span>
        <span class="seta">${esc(s.botao)} ›</span>
      </button>`;
}).join("");

// Painel: uma linha por pessoa, uma coluna por votação.
const SINAIS = { nada: ["⚪", "não começou"], meio: ["🟡", "começou"], ok: ["✅", "terminou"] };
function tabela() {
  if (!painel) return `<p class="suave">Carregando o painel…</p>`;
  const sinal = (v, m) => SINAIS[completo(v, m.id) ? "ok" : noPainel(v, "iniciou", m.id) || noPainel(v, "votou", m.id) ? "meio" : "nada"];
  // Cobrar: abre o WhatsApp com a mensagem pronta e o link pessoal de quem falta; quem clica escolhe a conversa.
  const cobrar = (m) => {
    const faltam = VOTACOES.filter((v) => !completo(v, m.id));
    if (!faltam.length || m.id === estado.eu) return "<span></span>";
    const texto = `🐊🍻 ${m.nome}, falta você votar no Didicos Awards 2026: ${faltam.map((v) => v.titulo).join(" e ")}. Leva uns minutos:\n${location.origin}${location.pathname}?eu=${m.id}`;
    return `<a class="cobrar" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener" aria-label="Cobrar ${esc(m.nome)} no WhatsApp">Cobrar</a>`;
  };
  return `
    <div class="linha cab"><span></span>${VOTACOES.map((v) => `<span title="${esc(v.titulo)}">${v.icone}</span>`).join("")}<span></span></div>
    ${MEMBROS.map((m) => `<div class="linha ${m.id === estado.eu ? "eu" : ""}"><span>${esc(m.nome)}</span>${VOTACOES.map((v) => { const [e, t] = sinal(v, m); return `<span title="${t}" aria-label="${esc(v.titulo)}: ${t}">${e}</span>`; }).join("")}${cobrar(m)}</div>`).join("")}
    <p class="suave legenda">${VOTACOES.map((v) => `${v.icone} ${esc(v.titulo)}`).join(" · ")}<br>${Object.values(SINAIS).map(([e, t]) => `${e} ${t}`).join(" · ")}</p>`;
}

// Quem veio da revisão para mexer numa categoria volta direto para ela, sem passar pelas outras.
const proxima = () => (cedula().revisando ? "Salvar e voltar à revisão" : "Próxima");
const passoRevisao = () => passosDe(atual()).length - 2;

// Uma linha da revisão: o que a pessoa escolheu naquela categoria.
function resumo(q, voto) {
  if (!respondida(q, voto)) return "sem resposta";
  if (q.nota) return EIXOS.map((e, i) => `${e.curto} ${voto.notas[i]}`).join(" · ");
  const nome = (id) => { const x = candidatos(q).find((c) => c.id === id); return x ? (x.icone ? x.icone + " " : "") + x.nome : id; };
  return voto.ranking.length === 1 ? nome(voto.ranking[0]) : voto.ranking.map((id, i) => `${MEDALHAS[i]} ${nome(id)}`).join(" · ");
}
const revisao = () => `
      <div class="revisao">${passosDe(atual()).map((p, i) => (p.tipo !== "pergunta" ? "" : `
        <button data-ir="${i}"><span class="suave">${esc(p.pergunta.texto)}</span><span>${esc(resumo(p.pergunta, cedula().votos[p.pergunta.id]))}</span><i>editar ›</i></button>`)).join("")}</div>`;

const telas = {
  capa: () => `
    <div class="pilha centro">
      <div class="cena"><canvas role="img" aria-label="A turma no quintal da casa, na beira da Lagoa da Pampulha, com o Mineirão e a Igrejinha ao fundo"></canvas></div>
      <h1><small>🍻 Natal 19/12 🎅</small>Didicos Awards 2026</h1>
      ${estado.eu ? `
      <p class="suave">Oi, ${esc(membro(estado.eu).nome)}. São ${VOTACOES.length} urnas, e o voto é secreto.</p>
      <div id="urnas" class="pilha">${cartoes()}</div>
      <button class="link" data-acao="trocar">Não sou ${esc(membro(estado.eu).nome)}</button>` : `
      <p class="suave">${VOTACOES.length} votações abertas: pódio, voto único e notas de 0 a 10.<br>O voto é secreto.</p>
      <button class="btn" data-acao="entrar">Começar</button>`}
      ${ENDPOINT ? `<h2 class="titulo-painel">Quem já votou</h2><div id="painel" class="painel" style="--cols:${VOTACOES.length}">${tabela()}</div>` : ""}
    </div>`,

  quem: () => `
    <div class="pilha">
      <div class="topo"><button class="voltar" data-acao="inicio" aria-label="Voltar">‹</button><span>Início</span></div>
      ${fala("Antes de tudo: quem é você na fila do pão?")}
      <h2>Quem está votando?</h2>
      <div class="grade">${MEMBROS.map((m) => `<button class="carta" data-eu="${m.id}">${rosto(m)}<div class="nome">${esc(m.nome)}</div></button>`).join("")}</div>
    </div>`,

  abertura: (p) => `
    <div class="capa pilha centro">
      ${jacare()}
      <p class="selo">${esc(p.bloco.selo)}</p>
      <h1>${esc(p.bloco.titulo)}</h1>
      ${p.bloco.subtitulo ? `<p class="display">${esc(p.bloco.subtitulo)}</p>` : ""}
      <p class="suave">${esc(p.bloco.abertura)}</p>
      <button class="btn" data-acao="avancar">Bora</button>
      <button class="link" data-acao="voltar">Voltar</button>
    </div>`,

  pergunta: (p) => {
    const q = p.pergunta;
    const v = cedula().votos[q.id] || votoVazio();
    const cabeca = `
      ${topo(p)}
      <div><p class="suave">${esc(p.bloco.tema === "vorcaro" ? p.bloco.titulo + ": quem é mais provável de…" : p.bloco.titulo)}</p>
      <h2>${esc(q.texto)}</h2></div>
      ${fala(q.fala)}`;
    if (q.nota) {
      // Régua que ainda não foi tocada não tem nota (null): aparece apagada, parada no meio.
      const notas = v.notas || EIXOS.map(() => null);
      const faltam = notas.filter((n) => n == null).length;
      return `
    <div class="pilha">
      ${topo(p)}
      <div class="centro"><p class="suave">${esc(p.bloco.titulo)}</p>
      <img class="boneco grande" src="sprites/${q.alvo}.png" alt="">
      <h2>${esc(q.texto)}</h2></div>
      ${EIXOS.map((e, i) => `
      <div class="regua ${notas[i] == null ? "virgem" : ""}"><label for="nota-${i}">${esc(e.titulo)} <output id="valor-${i}">${notas[i] ?? "–"}</output></label>
      <input type="range" id="nota-${i}" min="0" max="10" step="1" value="${notas[i] ?? 5}">
      <div class="pontas suave"><span>0 · ${esc(e.min)}</span><span>${esc(e.max)} · 10</span></div></div>`).join("")}
    </div>
    <div class="rodape"><div>
      <button class="btn" data-acao="avancar" ${faltam ? "disabled" : ""}>${rotuloNotas(faltam)}</button>
    </div></div>`;
    }
    if (q.livre) return `
    <div class="pilha">${cabeca}
      <div><label for="texto">${esc(q.rotulo)}</label>
      <textarea id="texto" rows="4" maxlength="280" placeholder="Escreve do jeito que foi dita."></textarea></div>
    </div>
    <div class="rodape"><div>
      <button class="btn" data-acao="avancar">${respondida(q, v) ? "Próxima" : "Pular"}</button>
    </div></div>`;
    const nome = (id) => candidatos(q).find((x) => x.id === id).nome;
    const n = atual().escolhas, falta = n - v.ranking.length;
    const marcas = n === 1 ? ["✅"] : MEDALHAS;
    return `
    <div class="pilha">${cabeca}
      <div class="grade ${q.opcoes ? "opcoes" : ""}">${candidatos(q).map((m) => {
        const pos = v.ranking.indexOf(m.id);
        return `<button class="carta ${pos >= 0 ? "escolhida" : ""} ${!q.opcoes && m.id === estado.eu ? "eu" : ""}" data-voto="${m.id}" aria-pressed="${pos >= 0}">
          ${pos >= 0 ? `<span class="medalha">${marcas[pos]}</span>` : ""}${q.opcoes ? `<span class="icone">${m.icone}</span>` : rosto(m, p.bloco.gorro, pos >= 0)}
          <div class="nome">${esc(m.nome)}${m.detalhe ? `<small>${esc(m.detalhe)}</small>` : ""}</div></button>`;
      }).join("")}</div>
      <div><label for="causo">Conta o causo <span class="suave">(opcional)</span></label>
      <textarea id="causo" rows="2" maxlength="280" placeholder="${n === 1 ? "Por que" : "Por que o ouro vai para"} ${q.opcoes ? "essa escolha" : "essa pessoa"}?"></textarea></div>
    </div>
    <div class="rodape"><div>
      <div class="podio">${marcas.map((md, i) => `<span class="${v.ranking[i] ? "ok" : ""}">${md} ${v.ranking[i] ? esc(nome(v.ranking[i])) : q.opcoes ? "toque em um" : "toque em alguém"}</span>`).join("")}</div>
      <button class="btn" data-acao="avancar" ${falta ? "disabled" : ""}>${!falta ? proxima() : n === 1 ? "Escolha um" : `Faltam ${falta} no pódio`}</button>
    </div></div>`;
  },

  extras: () => `
    <div class="pilha">
      ${atual().saideira ? `
      ${fala("Últimas duas. Depois disso pode voltar a beber.")}
      <h2>Saideira</h2>
      <div><label for="palpite">Em qual categoria você acha que VOCÊ leva o ouro?</label>
      <select id="palpite"><option value="">Nenhuma, sou um santo</option>${perguntasDe(atual()).map((q) => `<option value="${q.id}">${esc(q.texto)}</option>`).join("")}</select></div>
      <div><label for="faltou">Que categoria faltou, e quem levaria? <span class="suave">(opcional)</span></label>
      <textarea id="faltou" rows="3" maxlength="400"></textarea></div>` : `
      ${fala("Acabou. Confere se não foi injusto com ninguém. Ou foi de propósito?")}
      <h2>Fechar a urna</h2>
      <p class="suave">Depois de fechar ainda dá para editar o voto até a festa.</p>`}
      <h2>Seus votos</h2>
      <p class="suave">Toque numa linha para editar só aquela categoria.</p>
      ${revisao()}
      <p id="erro" class="aviso" hidden></p>
      <button id="planob" class="link" data-acao="planob" hidden>Mandar pelo WhatsApp mesmo assim</button>
      <button class="btn" data-acao="enviar">Fechar meus votos</button>
      <button class="link" data-acao="inicio">Sair sem enviar</button>
    </div>`,

  fim: () => {
    const v = atual(), online = ENDPOINT && !cedula().viaCodigo;
    const outra = VOTACOES.find((x) => x.id !== v.id && situacao(x).classe !== "ok");
    const vorcaro = v.blocos.find((b) => b.tema === "vorcaro");
    const deNotas = v.perguntas.every((q) => q.nota);
    return `
    <div class="capa pilha centro">
      ${jacare()}
      <h1><small>${online ? "Voto computado" : "Voto fechado"}</small>Valeu, ${esc(membro(estado.eu).nome)}!</h1>
      <div class="comprovante">
        COMPROVANTE DE VOTAÇÃO<br>DIDICOS AWARDS 2026<br>${esc(v.titulo).toUpperCase()}<hr>
        Eleitor: ${esc(membro(estado.eu).nome).toUpperCase()}<br>${deNotas ? "Didicos avaliados" : "Categorias"}: ${perguntasDe(v).length}<br>${vorcaro ? `Crimes atribuídos: ${vorcaro.perguntas.length * 3}` : deNotas ? `Notas dadas: ${perguntasDe(v).length * EIXOS.length}` : `Troféus em disputa: ${perguntasDe(v).length}`}<hr>
        ${deNotas ? "Gráfico" : "Resultado"} na festa de Natal, 19/12.<br>${vorcaro ? "Delações não serão aceitas." : deNotas ? "A média não aceita recurso." : "Recursos só no bar."}
      </div>
      ${online ? "" : `
      <p class="aviso"><b>Falta um passo.</b> Seu voto só conta quando o código secreto chegar no privado do Camelo. Ninguém consegue ler o código a olho nu.</p>
      <button class="btn" data-acao="mandar">Mandar meu voto no WhatsApp</button>
      <button class="link" data-acao="copiar">Copiar o código</button>`}
      ${outra ? `<button class="btn" data-votacao="${outra.id}">Agora vota em: ${esc(outra.titulo)}</button>` : ""}
      ${online ? `<button class="${outra ? "link" : "btn"}" data-acao="compartilhar">Avisar no grupo que votei</button>` : ""}
      <button class="link" data-acao="inicio">Voltar ao início</button>
      <button class="link" data-acao="refazer">Editar meus votos</button>
    </div>`;
  },
};

function desenhar() {
  if (!estado.eu) estado.atual = null;
  let tipo = estado.fora, passo;
  if (estado.atual) {
    const c = cedula();
    if (c.enviado) c.passo = passosDe(atual()).length - 1;
    passo = passoAtual();
    tipo = passo.tipo;
  }
  document.body.dataset.tema = passo && passo.bloco ? passo.bloco.tema : "boteco";
  app.innerHTML = `<div class="entra">${telas[tipo](passo)}</div>`;
  // Textos digitados entram por propriedade, não por HTML.
  if (tipo === "pergunta" && !passo.pergunta.nota) {
    const v = cedula().votos[passo.pergunta.id] || votoVazio();
    const campo = document.getElementById(passo.pergunta.livre ? "texto" : "causo");
    campo.value = (passo.pergunta.livre ? v.texto : v.causo) || "";
  }
  if (tipo === "capa") iniciarCena(app.querySelector(".cena canvas"));
  if (tipo === "capa") { consultar(); VOTACOES.forEach(avisarInicio); }
  if (tipo === "extras" && atual().saideira) {
    document.getElementById("palpite").value = cedula().palpite;
    document.getElementById("faltou").value = cedula().faltou;
  }
}

// Tela de notas: só vale a régua que a pessoa tocou. Sem tocar nas duas, não avança.
const rotuloNotas = (faltam) => (faltam === 0 ? proxima() : faltam === 1 ? "Falta mexer em uma régua" : "Mexa nas duas réguas");
function tocarRegua(campo) {
  const q = passoAtual().pergunta, i = Number(campo.id.replace("nota-", ""));
  const voto = (cedula().votos[q.id] ||= votoVazio());
  voto.notas ||= EIXOS.map(() => null);
  voto.notas[i] = Number(campo.value);
  salvar();
  avisarInicio(atual());
  document.getElementById("valor-" + i).textContent = campo.value;
  campo.closest(".regua").classList.remove("virgem");
  const faltam = voto.notas.filter((n) => n == null).length, botao = app.querySelector(".rodape .btn");
  botao.disabled = faltam > 0;
  botao.textContent = rotuloNotas(faltam);
}

function votar(id) {
  const pid = passoAtual().pergunta.id;
  const v = (cedula().votos[pid] ||= votoVazio());
  const pos = v.ranking.indexOf(id);
  if (pos >= 0) v.ranking.splice(pos, 1);
  else if (atual().escolhas === 1) v.ranking = [id]; // voto único: tocar em outro troca a escolha
  else if (v.ranking.length < atual().escolhas) v.ranking.push(id);
  else return;
  salvar();
  avisarInicio(atual());
  const y = window.scrollY;
  desenhar();
  window.scrollTo(0, y);
}

async function enviar(botao) {
  const erro = document.getElementById("erro");
  const v = atual(), c = cedula();
  // Pergunta de texto que ficou em branco não entra na cédula.
  const votos = perguntasDe(v).filter((q) => respondida(q, c.votos[q.id])).map((q) => {
    const voto = c.votos[q.id];
    if (q.nota) return { bloco: q.bloco.id, pergunta: q.id, ranking: [], notas: voto.notas };
    return q.livre ? { bloco: q.bloco.id, pergunta: q.id, ranking: [], texto: voto.texto.trim() } : { bloco: q.bloco.id, pergunta: q.id, ranking: voto.ranking, causo: voto.causo };
  });
  const dados = { votacao: v.id, votante: estado.eu, votos, palpite: c.palpite, faltou: c.faltou };
  if (ENDPOINT) {
    botao.disabled = true;
    botao.textContent = "Enviando…";
    try {
      // Sem cabeçalho de tipo: assim o navegador não faz preflight.
      const r = await (await fetch(ENDPOINT, { method: "POST", body: JSON.stringify(dados) })).json();
      if (!r.ok) throw new Error(r.erro || "resposta inesperada");
      c.data = r.data; // horário do envio no servidor: é por ele que outro aparelho sabe que o voto mudou
    } catch (e) {
      erro.hidden = false;
      erro.textContent = "Não consegui enviar. Seus votos estão salvos neste aparelho: confira a internet e tente de novo.";
      botao.disabled = false;
      botao.textContent = "Tentar de novo";
      document.getElementById("planob").hidden = false;
      return;
    }
  }
  c.viaCodigo = !ENDPOINT;
  c.enviado = true;
  ir(passosDe(v).length - 1);
}

app.addEventListener("click", (e) => {
  const alvo = e.target.closest("button");
  if (!alvo) return;
  if (alvo.dataset.eu) {
    if (estado.eu !== alvo.dataset.eu) trocarDe(alvo.dataset.eu);
    return sair("capa");
  }
  if (alvo.dataset.votacao) {
    estado.atual = alvo.dataset.votacao;
    return mostrar();
  }
  if (alvo.dataset.voto) return votar(alvo.dataset.voto);
  if (alvo.dataset.ir) { cedula().revisando = true; return ir(Number(alvo.dataset.ir)); }
  const acoes = {
    // Quem já está identificado pula a tela "quem é você".
    entrar: () => sair("quem"),
    inicio: () => sair("capa"),
    avancar: () => {
      const c = cedula();
      if (c.revisando && passoAtual().tipo === "pergunta") { c.revisando = false; return ir(passoRevisao()); }
      ir(c.passo + 1);
    },
    voltar: () => {
      const c = cedula();
      if (c.revisando) { c.revisando = false; return ir(passoRevisao()); }
      c.passo === 0 ? sair("capa") : ir(c.passo - 1);
    },
    trocar: () => { trocarDe(null); sair("quem"); },
    enviar: () => enviar(alvo),
    planob: () => { cedula().viaCodigo = true; cedula().enviado = true; ir(passosDe(atual()).length - 1); },
    // Editar: reabre o voto na revisão, com tudo que a pessoa já tinha escolhido.
    refazer: () => { cedula().enviado = false; ir(passoRevisao()); },
    mandar: () => { location.href = "https://wa.me/?text=" + encodeURIComponent(`Meu voto no Didicos Awards (${atual().titulo}) 🐊\n` + codigo()); },
    copiar: () => navigator.clipboard.writeText(codigo()).then(() => { alvo.textContent = "Código copiado. Cola no privado do Camelo."; }),
    compartilhar: () => {
      const texto = atual().aviso;
      if (navigator.share) navigator.share({ text: texto }).catch(() => {});
      else location.href = "https://wa.me/?text=" + encodeURIComponent(texto);
    },
  };
  acoes[alvo.dataset.acao]?.();
});

// Tocar na régua sem arrastar também conta: é assim que se dá nota 5, que é onde ela começa.
app.addEventListener("click", (e) => { if (e.target.type === "range" && estado.atual) tocarRegua(e.target); });

app.addEventListener("input", (e) => {
  if (!estado.atual) return;
  const passo = passoAtual(), c = cedula();
  if (e.target.type === "range") return tocarRegua(e.target);
  if (e.target.id === "causo") (c.votos[passo.pergunta.id] ||= votoVazio()).causo = e.target.value;
  if (e.target.id === "texto") {
    (c.votos[passo.pergunta.id] ||= votoVazio()).texto = e.target.value;
    app.querySelector(".rodape .btn").textContent = e.target.value.trim() ? "Próxima" : "Pular";
  }
  if (e.target.id === "palpite") c.palpite = e.target.value;
  if (e.target.id === "faltou") c.faltou = e.target.value;
  salvar();
});

desenhar();
