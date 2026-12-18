// O pódio do telão, adaptado do OSPARS: a cada lugar revelado, quem ganhou entra correndo, pula no degrau e vira
// de frente. Quando todos estão em cima, comemoram de braços para cima e cai confete.
// Usa os bonecos que já existem: sprites/corre/ID-1..3.png (correndo, de lado), sprites/ID.png (de frente) e
// sprites/comemora/ID.png (braços para cima). Quem não tem a corrida (Picinin e Lucas) entra pulando de frente.
// Uma opção (rolê, bar, acontecimento) entra como o ícone dela.
//
// Uso (telao.js):  const p = podio(canvas);
//   p.categoria(chave)            pódio vazio para uma categoria nova (a mesma chave não reinicia)
//   p.lugar(pos, membros, anima)  põe um lugar no degrau: correndo (anima) ou já em cima
//   p.festa(anima)                a comemoração, quando todos estiverem em cima
//   p.preparar(membros)           carrega as imagens antes, para ninguém entrar invisível
//   p.parar()                     fecha
function podio(canvas) {
  const c = canvas.getContext("2d");
  const ALTURA = 150;                                 // altura de um boneco, em pixels da imagem
  const DEGRAU = { 1: 80, 2: 52, 3: 30 };
  const COR = { 1: "#f2a900", 2: "#c9ccd1", 3: "#c27a45" };
  const CONFETE = ["#f2a900", "#fff8e6", "#c8102e", "#2f9e5a", "#7fc8f8", "#ff7ab8"];
  const VEL = 360;        // corrida, pixels da imagem por segundo
  const PASSADA = 24;     // troca o quadro da corrida a cada 24 pixels andados
  const PULO = 0.55;      // segundos no ar
  const MAX_POR_DEGRAU = 4;
  const imgs = new Map();
  let chave = null, bonecos = [], confete = [], festa = null, rodando = 0, ultimo = 0, S = 1, W = 0, H = 0;

  function imagem(src) {
    if (!imgs.has(src)) {
      const im = new Image();
      im.onerror = () => { im.falhou = true; };
      im.src = src;
      imgs.set(src, im);
    }
    const im = imgs.get(src);
    return im.complete && im.naturalWidth ? im : null;
  }
  const falhou = (src) => imgs.get(src)?.falhou;
  const corre = (id, i) => `../sprites/corre/${id}-${i + 1}.png`;
  function preparar(membros) {
    for (const m of membros) if (!m.icone) {
      imagem(`../sprites/${m.id}.png`); imagem(`../sprites/comemora/${m.id}.png`);
      for (let i = 0; i < 3; i++) imagem(corre(m.id, i));
    }
  }

  // Geometria: o boneco ocupa ~27% da altura da tela.
  function medir() {
    const r = devicePixelRatio || 1, w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    S = (h * 0.27) / ALTURA;
    // Se o pódio (com empates, fica largo) não couber na largura do canvas, encolhe tudo até caber.
    const largura = [1, 2, 3].reduce((t, pos) => t + larguraDe(pos), 0) + 60;
    if (largura * S > w) S = w / largura;
    W = w / S; H = h / S;
  }
  const chao = () => H - 8;
  const larguraDe = (pos) => Math.max(130, Math.min(MAX_POR_DEGRAU, bonecos.filter((b) => b.pos === pos).length) * 100 + 30);
  // Da esquerda para a direita: 2º, 1º, 3º.
  function degraus() {
    const l2 = larguraDe(2), l1 = larguraDe(1), l3 = larguraDe(3), x0 = W / 2 - l1 / 2 - l2;
    return { 2: { x: x0, w: l2 }, 1: { x: x0 + l2, w: l1 }, 3: { x: x0 + l2 + l1, w: l3 } };
  }
  function vaga(b) {
    const d = degraus()[b.pos], doLugar = bonecos.filter((x) => x.pos === b.pos), n = Math.min(MAX_POR_DEGRAU, doLugar.length);
    return { x: d.x + (d.w * (doLugar.indexOf(b) + 0.5)) / n, y: chao() - DEGRAU[b.pos], d };
  }

  function categoria(nova) {
    if (nova === chave) return;
    chave = nova; bonecos = []; confete = []; festa = null;
    if (!nova) desenhar(0);
  }
  function lugar(pos, membros, anima) {
    if (bonecos.some((b) => b.pos === pos)) return; // já está no pódio
    preparar(membros);
    medir();
    membros.slice(0, MAX_POR_DEGRAU).forEach((m, k) => {
      // O 3º entra pela direita, para não cruzar o pódio inteiro; os outros, pela esquerda, um atrás do outro.
      const dir = pos === 3 ? -1 : 1;
      bonecos.push({ m, pos, dir, x: dir > 0 ? -60 - k * 90 : W + 60 + k * 90, y: chao(), fase: anima ? "corre" : "em cima", t: 0, andou: 0, k });
    });
    if (membros.length > MAX_POR_DEGRAU) bonecos[bonecos.length - 1].mais = membros.length - MAX_POR_DEGRAU + 1;
    if (!anima) for (const b of bonecos.filter((x) => x.pos === pos)) { const v = vaga(b); b.x = v.x; b.y = v.y; }
    ligar();
  }
  function comemorar(anima) {
    festa = { t: anima ? -1 : 99, anima, estourou: !anima };
    ligar();
  }

  function ligar() { if (!rodando) { ultimo = performance.now(); rodando = requestAnimationFrame(quadro); } }
  function parar() { cancelAnimationFrame(rodando); rodando = 0; chave = null; bonecos = []; confete = []; festa = null; c.clearRect(0, 0, canvas.width, canvas.height); }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    medir();
    andar(dt);
    if (festa) celebrar(dt);
    mover(dt);
    desenhar(agora / 1000);
    rodando = requestAnimationFrame(quadro);
  }

  function andar(dt) {
    for (const b of bonecos) {
      const v = vaga(b);
      if (b.fase === "corre") {
        // corre até ficar a um passo do degrau, do lado de onde veio
        const pe = b.dir > 0 ? v.d.x - 40 - b.k * 6 : v.d.x + v.d.w + 40 + b.k * 6;
        const passo = VEL * dt * b.dir;
        b.x += passo; b.andou += Math.abs(passo); b.y = chao();
        if ((b.dir > 0 && b.x >= pe) || (b.dir < 0 && b.x <= pe)) { b.x = pe; b.fase = "pula"; b.t = 0; b.de = { x: b.x, y: chao() }; }
      } else if (b.fase === "pula") {
        b.t += dt / PULO;
        const t = Math.min(1, b.t), alto = 60 + DEGRAU[b.pos] * 0.5;
        b.x = b.de.x + (v.x - b.de.x) * t;
        b.y = b.de.y + (v.y - b.de.y) * t - alto * 4 * t * (1 - t);
        if (t >= 1) { b.fase = "chega"; b.t = 0; b.x = v.x; b.y = v.y; }
      } else if (b.fase === "chega") {
        b.t += dt; b.x = v.x; b.y = v.y;
        if (b.t > 0.25) b.fase = "em cima";
      } else { b.x = v.x; b.y = v.y; }
    }
  }

  function celebrar(dt) {
    const todos = bonecos.length && bonecos.every((b) => b.fase === "em cima");
    if (festa.t < 0) { if (todos) festa.t = 0; else return; }
    festa.t += dt;
    if (!festa.anima) return;
    if (!festa.estourou && festa.t > 0.35) {
      festa.estourou = true;
      for (let i = 0; i < 220; i++) confete.push(papel(true));
    }
    if (festa.estourou && festa.t < 9 && Math.random() < dt * 30) confete.push(papel(false));
  }
  function papel(estouro) {
    return estouro
      ? { x: W / 2 + (Math.random() - 0.5) * 120, y: chao() - 220, vx: (Math.random() - 0.5) * 900, vy: -300 - Math.random() * 500, gira: Math.random() * 6, cor: CONFETE[(Math.random() * CONFETE.length) | 0], vida: 7 }
      : { x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 60, gira: Math.random() * 6, cor: CONFETE[(Math.random() * CONFETE.length) | 0], vida: 12 };
  }
  function mover(dt) {
    for (const p of confete) {
      p.vy = Math.min(p.vy + 520 * dt, 110); p.vx *= 1 - 1.6 * dt;
      p.x += (p.vx + Math.sin(p.gira * 2) * 28) * dt; p.y += p.vy * dt; p.gira += dt * 5; p.vida -= dt;
    }
    confete = confete.filter((p) => p.vida > 0 && p.y < H + 5);
  }

  // ---------- desenho ----------
  const quicaDe = (b, tempo) => (festa && festa.estourou && festa.anima && b.fase === "em cima" ? Math.abs(Math.sin(tempo * 6 + b.pos + b.k)) * 8 * Math.max(0, 1 - festa.t / 8) : 0);
  function desenhar(tempo) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (!chave) return;
    c.setTransform(S, 0, 0, S, 0, 0);
    c.imageSmoothingEnabled = false;
    desenharPodio();
    // quem está em cima, depois quem ainda corre (passa na frente do pódio)
    const naFrente = (b) => (b.fase === "em cima" || b.fase === "chega" ? 0 : 1);
    for (const b of [...bonecos].sort((a, b) => naFrente(a) - naFrente(b))) desenharBoneco(b, tempo);
    for (const p of confete) { c.fillStyle = p.cor; const l = 8 * Math.abs(Math.cos(p.gira)) + 1.5; c.fillRect(p.x - l / 2, p.y - 2.5, l, 5); }
  }
  function desenharPodio() {
    const d = degraus(), y0 = chao();
    c.fillStyle = "#0a1f14"; c.fillRect(0, y0, W, H - y0);
    c.textAlign = "center"; c.textBaseline = "middle";
    for (const pos of [1, 2, 3]) {
      const { x, w } = d[pos], h = DEGRAU[pos], topo = y0 - h;
      c.fillStyle = "#14382a"; c.fillRect(Math.round(x), topo, Math.round(w), h);
      c.fillStyle = COR[pos]; c.fillRect(Math.round(x), topo, Math.round(w), 5);
      c.fillStyle = "#0a1f14"; c.fillRect(Math.round(x + w) - 2, topo + 5, 2, h - 5); // a junta entre os degraus
      c.fillStyle = COR[pos]; c.font = `700 ${Math.min(40, h - 8)}px Georgia, serif`;
      c.fillText(`${pos}º`, x + w / 2, topo + 5 + (h - 5) / 2 + 1);
    }
    c.textBaseline = "alphabetic";
  }
  function desenharBoneco(b, tempo) {
    const pula = b.fase === "pula", correndo = b.fase === "corre", deFrente = !correndo && !pula;
    const amassa = b.fase === "chega" ? 1 - Math.sin((b.t / 0.25) * Math.PI) * 0.12 : 1;
    const y = b.y - quicaDe(b, tempo);
    if (b.m.icone) {
      const hop = correndo ? Math.abs(Math.sin(b.andou / 30)) * 24 : 0;
      c.save(); c.translate(b.x, y - hop); c.scale(1, amassa);
      c.font = "96px serif"; c.textAlign = "center"; c.textBaseline = "bottom"; c.fillText(b.m.icone, 0, 0);
      c.restore(); c.textBaseline = "alphabetic";
      return;
    }
    let src, vira = false, hop = 0;
    const temCorrida = !falhou(corre(b.m.id, 0));
    if (deFrente) {
      const comemora = festa && festa.t >= 0 && !falhou(`../sprites/comemora/${b.m.id}.png`);
      src = comemora ? `../sprites/comemora/${b.m.id}.png` : `../sprites/${b.m.id}.png`;
    } else if (temCorrida) {
      src = corre(b.m.id, pula ? 2 : Math.floor(b.andou / PASSADA) % 3);
      vira = b.dir < 0; // a corrida olha para a direita
    } else {
      src = `../sprites/${b.m.id}.png`;
      hop = correndo ? Math.abs(Math.sin(b.andou / 30)) * 22 : 0;
    }
    const img = imagem(src) || (deFrente ? null : imagem(`../sprites/${b.m.id}.png`));
    if (!img) return;
    c.save(); c.translate(b.x, y - hop); c.scale(vira ? -1 : 1, amassa);
    c.drawImage(img, -img.width / 2, -img.height, img.width, img.height);
    c.restore();
    if (b.mais && deFrente) { c.fillStyle = "#fff8e6"; c.font = "700 26px Georgia, serif"; c.textAlign = "center"; c.fillText(`+${b.mais}`, b.x + 50, b.y - 140); }
  }

  return { categoria, lugar, festa: comemorar, parar, preparar };
}
