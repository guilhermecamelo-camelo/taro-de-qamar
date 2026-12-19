// O telão: a cerimônia na festa, adaptada do telão do OSPARS. Abre por cima da página de resultados, em tela cheia.
// Primeiro escolhe-se a cerimônia completa (os 7 atos de cerimonia/SEQUENCIA.md) ou um bloco avulso. Depois, cada toque
// (clique, espaço ou →) dá um passo; ← volta um passo sem animação; Esc fecha.
// Música: P pausa e retoma (para o discurso), M corta. Avançar para outra categoria corta sozinho.
//
// Os roteiros do Dani estão em ../cerimonia/roteiro.js. Os 15 Clássicos principais têm duas telas: título e frase,
// depois a montagem de IA com a música, à qual o pódio se junta. Os blocos rápidos (rapido: true) também têm duas:
// título com suspense e o pódio, que entra com a música da categoria. Sem roteiro, o pódio usa uma trilha de pódio.
// Os arquivos de imagem e som ficam em ../cerimonia/ (ver cerimonia/MUSICAS.md). O que faltar não trava nada:
// sem montagem, a tela 2 mostra o boneco do vencedor; sem música, segue em silêncio.
// Usa o que a página de resultados já tem: dados, contar, tituloDe, esc, unidade, MEDALHAS, COM_CATEGORIAS.
const telao = (() => {
  const LETRA = 38; // milissegundos por letra
  const SO_IMAGEM = 7000; // na revelação, quanto tempo a montagem fica sozinha antes de o pódio entrar
  const MIDIA = "../cerimonia/";
  // As trilhas que se revezam (cerimonia/audio/): a tensão da tela 1 e a música do pódio das categorias simples.
  const TENSAO = ["tensao-teatro", "tensao-cinema", "tensao-circo"];
  const PODIO = ["podio-teatro", "podio-cinema", "podio-circo"];
  let passos = [], i = 0, el = null, palco = null, tela = null, corrida = 0, rodape = null, antecipa = null;

  // ---------- som ----------
  // Um áudio por vez. Pedir de novo o que já está tocando não reinicia: é assim que a música passa da tela 2
  // para a 3 sem voltar ao começo.
  const som = (() => {
    const cache = {};
    let atual = null, nome = null, corte = 0, esvai = 0;
    function arquivo(n) {
      if (!cache[n]) { const a = new Audio(`${MIDIA}audio/${n}.mp3`); a.preload = "auto"; a.addEventListener("error", () => { a.falhou = true; }); cache[n] = a; }
      return cache[n];
    }
    function parar() {
      clearTimeout(corte); clearInterval(esvai);
      if (atual) { atual.pause(); atual.volume = 1; }
      atual = null; nome = null;
      mostrar();
    }
    // Some em 1,5 s e para.
    function sumir() {
      const a = atual;
      if (!a) return;
      clearInterval(esvai);
      esvai = setInterval(() => {
        if (a !== atual) return clearInterval(esvai);
        a.volume = Math.max(0, a.volume - 0.07);
        if (a.volume <= 0) { clearInterval(esvai); a.pause(); a.volume = 1; mostrar(); }
      }, 100);
    }
    // Devolve false quando o arquivo não existe, para quem chamou tocar outra coisa.
    function tocar(n, { loop = false, dur = 0 } = {}) {
      if (n === nome) return true;
      parar();
      const a = arquivo(n);
      if (a.falhou) return false;
      nome = n; atual = a;
      a.loop = loop; a.volume = 1; a.currentTime = 0;
      a.play().catch(() => {});
      a.onended = mostrar;
      if (dur) corte = setTimeout(sumir, dur * 1000);
      mostrar();
      return true;
    }
    function pausar() {
      if (!atual) return;
      if (atual.paused) { atual.play().catch(() => {}); } else atual.pause();
      mostrar();
    }
    const tocando = () => !!atual && !atual.paused;
    function preparar(ns) { ns.forEach(arquivo); }
    return { tocar, parar, pausar, tocando, preparar, temNome: () => nome };
  })();
  function mostrar() {
    if (!rodape) return;
    const b = rodape.querySelector(".pausa");
    if (b) { b.textContent = som.tocando() ? "⏸ pausar música" : "▶ retomar música"; b.hidden = !som.temNome(); }
  }

  // ---------- montagens ----------
  // Procura ../cerimonia/img/ID com .jpg, .png, .webp ou .jpeg; guarda o que achou.
  const achadas = {};
  function montagem(id) {
    if (!achadas[id]) achadas[id] = new Promise((ok) => {
      const exts = ["jpg", "png", "webp", "jpeg"];
      const tenta = (k) => {
        if (k >= exts.length) return ok(null);
        const im = new Image();
        im.onload = () => ok(im.src);
        im.onerror = () => tenta(k + 1);
        im.src = `${MIDIA}img/${id}.${exts[k]}`;
      };
      tenta(0);
    });
    return achadas[id];
  }

  // ---------- roteiro ----------
  // A cerimônia completa (cerimonia/SEQUENCIA.md): sete atos, do leve para o pesado. Cada ato abre com uma
  // cartela. Os atos 1 e 5 são páginas do site (Em números e o gráfico do Analytics), abertas dentro do telão.
  // A música de encerramento só toca no fim da cerimônia completa; um bloco avulso termina numa tela de fim de bloco.
  const roteiro = (p) => (typeof ROTEIRO !== "undefined" && ROTEIRO[p.id]) || null;
  const completo = (p) => !!roteiro(p) && !roteiro(p).rapido;
  const demoUrl = () => (typeof ensaio !== "undefined" && ensaio ? "?demo=1" : "");
  function grupo(id) {
    for (const v of COM_CATEGORIAS) for (const b of v.blocos) {
      const qs = b.perguntas.filter((p) => !p.nota && !p.livre);
      if (id === "esquenta" && v.id === "classicas") return { v, b, rotulo: "🍻 Esquenta", perguntas: qs.filter((p) => !completo(p)) };
      if (id === "classicos" && v.id === "classicas") return { v, b, rotulo: "🏆 Clássicos do Ano", perguntas: qs.filter(completo) };
      if (b.id === id) return { v, b, rotulo: `${b.tema === "vorcaro" ? "💸" : "🐊"} ${b.titulo}`, perguntas: qs };
    }
    return null;
  }
  const GRUPOS = [
    { id: "esquenta", menu: "🍻 Esquenta: Rolê, Bar e Acontecimento" },
    { id: "provavel", menu: "🐊 Quem é mais provável de…" },
    { id: "vorcaro", menu: "💸 Vorcaro Awards" },
    { id: "classicos", menu: "🏆 Clássicos do Ano (as 15)" },
  ];
  const ATOS = [
    { titulo: "Didicos em números", frase: "Nove anos de conversa viraram uma base de dados.", pagina: () => "../numeros/", foco: true },
    { titulo: "Esquenta", frase: "Rolê, bar e acontecimento do ano.", grupo: "esquenta" },
    { titulo: "Quem é mais provável de…", frase: "Sete perguntas. Ninguém sai ileso.", grupo: "provavel" },
    { titulo: "Vorcaro Awards", frase: "Bon vivant & crimes financeiros.", grupo: "vorcaro" },
    { titulo: "Didicos Analytics", frase: "Presença × resenha: quem é quem no grupo.", pagina: () => "../analytics/" + demoUrl() },
    { titulo: "Clássicos do Ano", frase: "Os 15 troféus de sempre, do deboche ao carinho.", grupo: "classicos" },
  ];
  let nTensao = 0, nPodio = 0, audios = [];
  // As categorias de um grupo: título e, depois, a revelação (roteiro principal) ou o pódio.
  function categorias(id) {
    const g = grupo(id);
    if (!g) return [];
    const { v, b, rotulo } = g, cedulas = dados[v.id] || [], saida = [];
    const total = g.perguntas.length;
    g.perguntas.forEach((p, n) => {
      const { ordem, causos } = contar(v, p, cedulas);
      if (!ordem.length) return;
      const grupos = [1, 2, 3].map((pos) => ordem.filter((x) => x.pos === pos)).filter((gr) => gr.length);
      const r = roteiro(p);
      // Nos Clássicos, os títulos saem em caixa alta, como no PDF. Nos outros blocos, a pergunta é o próprio título.
      const caixaAlta = r && (!r.rapido || v.id === "classicas");
      const cat = { v, b, p, r, rotulo, titulo: caixaAlta ? (r.titulo || p.texto).toUpperCase() : tituloDe(p, b), grupos, causos, conta: `${n + 1}/${total}` };
      // A tensão da tela 1 e a trilha de pódio de reserva se revezam: teatro, cinema, circo, de novo teatro...
      if (!(r && r.desdeTela1)) cat.tensao = TENSAO[nTensao++ % TENSAO.length];
      if (!r || r.rapido) cat.festa = PODIO[nPodio++ % PODIO.length];
      saida.push({ tipo: "titulo", cat });
      // No roteiro principal, a revelação já traz o pódio (depois de uns segundos só com a montagem).
      saida.push({ tipo: completo(p) ? "revela" : "podio", cat });
      if (completo(p)) montagem(p.id);
      if (r) audios.push(p.id);
    });
    return saida;
  }
  function montar(qual) {
    nTensao = 0; nPodio = 0; audios = [];
    if (qual === "cerimonia") {
      passos = [];
      ATOS.forEach((a, k) => {
        passos.push({ tipo: "ato", n: k + 1, ato: a });
        if (a.pagina) passos.push({ tipo: "pagina", n: k + 1, ato: a });
        else passos.push(...categorias(a.grupo));
      });
      passos.push({ tipo: "fim" });
    } else if (qual === "fim") passos = [{ tipo: "fim" }];
    else passos = [...categorias(qual), { tipo: "fimBloco" }];
    som.preparar([...TENSAO, ...PODIO, "tetra", "natal", ...audios]);
  }

  // ---------- telas ----------
  async function digitar(alvo, texto, minha) {
    for (let n = 1; n <= texto.length; n++) {
      if (minha !== corrida) return false;
      alvo.textContent = texto.slice(0, n);
      await new Promise((r) => setTimeout(r, LETRA));
    }
    return minha === corrida;
  }
  const espera = (ms, minha) => new Promise((r) => setTimeout(() => r(minha === corrida), ms));
  const nomes = (g) => g.map((x) => (x.icone ? `${x.icone} ` : "") + x.nome).join(" e ");
  const vencedores = (cat) => cat.grupos[0];

  function moldura(html, classe = "") {
    el.className = classe;
    el.innerHTML = `${html}<span class="conta">${i + 1} / ${passos.length}</span>`;
    el.append(tela);
    rodape = document.createElement("div");
    rodape.className = "rodape";
    rodape.innerHTML = `<span class="dica">clique ou espaço: avança · ←: volta · P: pausa · M: corta a música · Esc: sai</span><button class="pausa" hidden></button><button class="volta" aria-label="Voltar">◀</button><button class="avanca" aria-label="Avançar">▶</button>`;
    el.append(rodape);
    mostrar();
  }

  async function desenhar(anima) {
    const minha = ++corrida, passo = passos[i];
    antecipa = null;
    if (!anima) som.parar(); // voltando, nada toca sozinho
    if (passo.tipo === "fim") {
      // A música de encerramento: "Então é Natal", de Dani e Camelo (audio/natal.mp3), inteira e sem repetir.
      if (anima) som.tocar("natal"); else som.parar();
      palco.categoria(null);
      moldura(`<div class="fim"><img src="../sprites/mascote-bebe.png" alt=""><p class="t"></p></div>`, "fim");
      const t = el.querySelector(".t"), txt = "Feliz Natal, Didicos! 🎄🍻";
      return anima ? digitar(t, txt, minha) : (t.textContent = txt);
    }
    if (passo.tipo === "fimBloco") {
      som.parar();
      palco.categoria(null);
      moldura(`<div class="fim"><p class="t">Fim do bloco</p><p class="vot">Esc fecha o telão</p></div>`, "fim");
      return;
    }
    if (passo.tipo === "ato") {
      som.parar(); // a cartela corta o que estava tocando
      palco.categoria(null);
      moldura(`<p class="vot">Ato ${passo.n} de ${ATOS.length + 1}</p><h1 class="cat"><span class="t"></span></h1><p class="frase"><span class="f"></span></p>`, "tela-titulo tela-ato");
      const t = el.querySelector(".t"), f = el.querySelector(".f");
      if (!anima) { t.textContent = passo.ato.titulo; f.textContent = passo.ato.frase; return; }
      if (!(await digitar(t, passo.ato.titulo, minha))) return;
      if (await espera(400, minha)) await digitar(f, passo.ato.frase, minha);
      return;
    }
    if (passo.tipo === "pagina") {
      // Em números e o Analytics, dentro do telão. Nos slides, as setas valem lá dentro; passar do último slide
      // segue a cerimônia. O botão "seguir" vale nos dois.
      som.parar();
      palco.categoria(null);
      moldura(`<iframe class="pagina" src="${esc(passo.ato.pagina())}" title="${esc(passo.ato.titulo)}"></iframe><button class="seguir">seguir para o ato ${passo.n + 1} ▶</button>`, "tela-pagina");
      const fr = el.querySelector("iframe");
      if (passo.ato.foco) fr.addEventListener("load", () => { if (minha === corrida) { fr.focus(); fr.contentWindow?.focus(); } });
      return;
    }
    const { cat } = passo, { r, p } = cat;
    const topo = `<p class="vot">${esc(cat.rotulo)} · ${cat.conta}</p>`;

    if (passo.tipo === "titulo") {
      palco.categoria(null);
      moldura(`${topo}<h1 class="cat"><span class="t"></span></h1>${r && r.frase ? `<p class="frase"><span class="f"></span></p>` : ""}`, "tela-titulo");
      if (anima) {
        if (r && r.desdeTela1) som.tocar(p.id, { dur: r.dur });
        else som.tocar(cat.tensao, { loop: true });
      }
      const t = el.querySelector(".t"), f = el.querySelector(".f"), frase = r && r.frase ? `“${r.frase}”` : "";
      if (!anima) { t.textContent = cat.titulo; if (f) f.textContent = frase; return; }
      if (!(await digitar(t, cat.titulo, minha))) return;
      if (f && (await espera(500, minha))) await digitar(f, frase, minha);
      return;
    }

    if (passo.tipo === "revela") {
      palco.categoria(null);
      const g = vencedores(cat), src = await montagem(p.id);
      if (minha !== corrida) return;
      // A imagem e a música entram juntas, cortando o suspense.
      if (anima) som.tocar(p.id, { dur: r.dur });
      const figura = src
        ? `<img class="montagem" src="${esc(src)}" alt="">`
        : `<div class="bonecos">${g.map((x) => `<img src="../sprites/brinde/${esc(x.id)}.png" alt="">`).join("")}</div>`;
      // Voltando, já mostra a tela completa, com a imagem e o pódio.
      if (!anima) return mostrarPodio(cat, false, minha, figura);
      // Primeiro só a imagem, por SO_IMAGEM ms (um clique antecipa). Sem montagem, o boneco precisa do nome embaixo.
      moldura(`<div class="revela">${figura}${src ? "" : `<p class="quem"><span class="n"></span></p>`}</div>`, `tela-revela${src ? " com-montagem" : ""} anima`);
      if (!src) { const n = el.querySelector(".n"); espera(500, minha).then((ok) => ok && digitar(n, `🥇 ${nomes(g)}`, minha)); }
      await new Promise((ok) => { antecipa = ok; setTimeout(ok, SO_IMAGEM); });
      antecipa = null;
      if (minha !== corrida) return;
      return mostrarPodio(cat, true, minha, figura);
    }
    return mostrarPodio(cat, anima, minha);
  }

  // O pódio: colocações, votos e causos, com os bonecos correndo para os degraus. Nas categorias do roteiro,
  // a montagem fica à esquerda (figura) e o pódio à direita, na mesma tela.
  async function mostrarPodio(cat, anima, minha, figura) {
    const { r, p } = cat;
    const topo = `<p class="vot">${esc(cat.rotulo)} · ${cat.conta}</p>`;

    // O pódio: colocações, votos e causos. Embaixo, os bonecos correndo para os degraus.
    // Com outro áudio na tela 3 (o "É TETRA!" do Humorista), o roteiro pede nada de animação: o pódio já aparece montado.
    const quieto = !!(r && r.tela3);
    const linhas = cat.grupos.map((g) => {
      const pos = g[0].pos;
      return `<div class="l p${pos}"><span>${MEDALHAS[pos - 1]} ${esc(nomes(g))}${g.length > 1 ? ` <small>(empate)</small>` : ""}</span><span class="pts">${g[0].pontos} ${unidade(cat.v, g[0].pontos)}</span></div>`;
    }).join("");
    // Todos os causos, primeiro os do 1º lugar, depois os do 2º e do 3º, e por fim os de quem ficou fora do pódio.
    const noPodio = cat.grupos.flat().map((x) => x.nome), lugar = (c) => (noPodio.includes(c.para) ? noPodio.indexOf(c.para) : 99);
    const causos = [...cat.causos].sort((a, b) => lugar(a) - lugar(b));
    const texto = `${topo}<h1 class="cat pequeno">${esc(cat.titulo)}</h1><div class="lugares">${linhas}</div>
      ${causos.length ? `<ul class="causos${causos.length > 4 ? " muitos" : ""}">${causos.map((c) => `<li><b>${esc(c.para)}:</b> ${esc(c.texto)}</li>`).join("")}</ul>` : ""}`;
    const anim = anima && !quieto ? " anima" : "";
    if (figura) moldura(`<div class="junto-img${anima ? " entra" : ""}">${figura}</div><div class="junto-txt">${texto}</div>`, `tela-podio tela-junto${anim}`);
    else moldura(texto, `tela-podio${anim}`);
    if (anima) {
      if (r && r.tela3) som.tocar(r.tela3, { dur: 0 });
      else if (r && !r.rapido) som.tocar(p.id, { dur: r.dur }); // já está tocando desde a revelação: segue
      else if (r) { if (!som.tocar(p.id, { dur: r.dur })) som.tocar(cat.festa, { dur: 25 }); } // rápida: corta o suspense
      else som.tocar(cat.festa, { dur: 25 });
    }
    const chave = `${cat.v.id}|${p.id}`;
    palco.categoria("");
    palco.categoria(chave);
    cat.grupos.forEach((g) => palco.preparar(g));
    // Sem animação, todos já em cima. Com, entram do 3º para o 1º, e a festa começa quando todos sobem.
    const ordem = [...cat.grupos].reverse();
    if (!anima || quieto) { ordem.forEach((g) => palco.lugar(g[0].pos, g, false)); palco.festa(false); return; }
    for (const [k, g] of ordem.entries()) {
      if (k && !(await espera(650, minha))) return;
      palco.lugar(g[0].pos, g, true);
    }
    palco.festa(true);
  }

  // ---------- controle ----------
  function ir(d) {
    if (!passos.length) return;
    if (d > 0 && antecipa) { const ok = antecipa; antecipa = null; return ok(); }
    const novo = Math.max(0, Math.min(passos.length - 1, i + d));
    if (novo === i) return;
    i = novo;
    desenhar(d > 0);
  }
  function tecla(e) {
    if (e.key === "Escape") return fechar();
    if (!passos.length) return;
    if (e.key === "p" || e.key === "P") { e.preventDefault(); return som.pausar(); }
    if (e.key === "m" || e.key === "M") { e.preventDefault(); return som.parar(); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ir(-1); }
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter" || e.key === "PageDown") { e.preventDefault(); ir(1); }
  }
  // Os slides de Em números avisam quando passam do último (ou voltam do primeiro).
  function recado(e) {
    if (e.origin !== location.origin || !passos.length || passos[i].tipo !== "pagina") return;
    if (e.data === "didicos-proximo") { ir(1); window.focus(); }
    if (e.data === "didicos-anterior") ir(-1);
  }
  function fechar() {
    corrida++;
    som.parar();
    palco?.parar(); palco = null;
    el?.remove(); el = null; passos = [];
    document.removeEventListener("keydown", tecla);
    window.removeEventListener("message", recado);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  // A primeira tela: escolher o bloco. O clique que escolhe também libera o som no navegador.
  function menu() {
    passos = []; corrida++;
    som.parar();
    palco.categoria(null);
    const op = [["cerimonia", "🎬 Cerimônia completa (7 atos)"], ...GRUPOS.map((g) => [g.id, g.menu]), ["fim", "🎄 Só o encerramento"]];
    el.className = "tela-menu";
    el.innerHTML = `<h1>🐊 Didicos Awards 2026</h1><p class="vot">O que vai para o telão?</p>
      <div class="menu">${op.map(([id, nome], k) => `<button data-bloco="${id}"${k ? "" : ` class="principal"`}>${esc(nome)}</button>`).join("")}</div>
      <p class="dica">A cerimônia completa segue cerimonia/SEQUENCIA.md. Os blocos avulsos servem para repetir ou pular um ato. Esc: sai</p>`;
    el.append(tela);
    el.querySelectorAll("[data-bloco]").forEach((bt) => bt.addEventListener("click", (e) => {
      e.stopPropagation();
      montar(bt.dataset.bloco);
      i = 0;
      desenhar(true);
    }));
  }
  function abrir() {
    if (!dados) return;
    el = document.createElement("div");
    el.id = "telao";
    tela = document.createElement("canvas");
    palco = podio(tela);
    // No celular, o toque também é lido direto (touchend), porque o Safari do iPhone nem sempre entrega o click.
    // O que chegar primeiro vale; o outro é ignorado por 700 ms. Botões têm o próprio click.
    let toque = 0;
    el.addEventListener("touchend", (e) => {
      if (e.target.closest("button, iframe") || !passos.length) return;
      if (Date.now() - toque < 700) return;
      toque = Date.now(); ir(1);
    }, { passive: true });
    el.addEventListener("click", (e) => {
      if (e.target.closest(".volta")) { e.stopPropagation(); return ir(-1); }
      if (e.target.closest(".avanca")) { e.stopPropagation(); return ir(1); }
      if (!e.target.closest("button") && Date.now() - toque < 700) return;
      if (!e.target.closest("button")) toque = Date.now();
      if (e.target.closest(".pausa")) { e.stopPropagation(); return som.pausar(); }
      if (e.target.closest(".seguir")) { e.stopPropagation(); return ir(1); }
      if (passos.length) ir(1);
    });
    document.body.append(el);
    document.addEventListener("keydown", tecla);
    window.addEventListener("message", recado);
    document.documentElement.requestFullscreen?.().catch(() => {});
    menu();
  }
  return { abrir, fechar };
})();
