// Capa animada: o fundo é a imagem da casa (fundo.webp); por cima, num canvas, a turma anda pelo
// gramado, o Papai Noel cruza o céu, o jacaré aparece na lagoa e as luzes de Natal piscam.
// Todas as coordenadas estão em pixels da imagem de fundo (1536 x 1024).
// De dia (6h às 18h no relógio de quem abre) usa fundo-dia.webp; à noite, fundo.webp. ?hora=dia ou ?hora=noite força um dos dois.
function eDia() {
  const forcado = new URLSearchParams(location.search).get("hora");
  if (forcado) return forcado === "dia";
  const h = new Date().getHours();
  return h >= 6 && h < 18;
}

function iniciarCena(canvas) {
  const dia = eDia();
  const W = 1536, H = 1024;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");
  const img = (src) => { const i = new Image(); i.src = src; return i; };
  const pronta = (i) => i.complete && i.naturalWidth > 0;
  const sorteio = (a, b) => a + Math.random() * (b - a);

  // Gramado onde dá para andar: desvia da piscina e do deck (em cima, à esquerda), do canteiro,
  // do barril e da churrasqueira (à direita) e das plantas dos cantos de baixo.
  const Y0 = 708, Y1 = 990;
  const xMin = (y) => (y < 800 ? 590 : y < 900 ? 150 : 190);
  const xMax = (y) => (y < 740 ? 990 : y < 850 ? 1255 : 1235);
  const turma = [];
  // Sorteia um lugar longe dos destinos dos outros, para a turma não se amontoar.
  const ponto = () => {
    let p;
    for (let n = 0; n < 12; n++) {
      const y = sorteio(Y0, Y1); p = { x: sorteio(xMin(y), xMax(y)), y };
      if (turma.every((o) => Math.hypot(o.alvo.x - p.x, (o.alvo.y - p.y) * 2) > 120)) break;
    }
    return p;
  };

  MEMBROS.forEach((m, i) => {
    const p = ponto();
    turma.push({ img: img("sprites/gorro/" + m.id + ".png"), x: p.x, y: p.y, alvo: p, espera: sorteio(0, 5), vel: sorteio(34, 58), fase: i * 1.3, lado: 1, pulo: 0 });
  });
  const noel = { img: img("sprites/noel.png"), t0: 2 };
  const jacare = { img: img("sprites/jacare.png"), t0: 4, x: 1150 };

  // As lâmpadas já estão desenhadas no fundo; aqui só entra o brilho piscando em cima delas.
  const CORES = ["#ff5a4d", "#ffd23f", "#4dd27a", "#5bb8ff", "#ff8ad1"];
  const luzes = [[452, 103], [411, 125], [366, 140], [322, 153], [278, 160], [236, 175], [193, 185], [158, 202], [118, 215], [78, 232], [40, 245], [13, 262]];
  for (let x = 225; x < 1065; x += 38) luzes.push([x, 497 + (x - 225) * 0.066]);
  const estrelas = Array.from({ length: 22 }, () => [sorteio(640, W), sorteio(8, 150), sorteio(0, 6)]);
  const fumaca = Array.from({ length: 6 }, (_, i) => i / 6);

  function ceu(t) {
    if (!dia) estrelas.forEach(([x, y, f]) => { c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + f)); c.fillStyle = "#fff8e6"; c.fillRect(x, y, 4, 4); });
    c.globalAlpha = 1;
    // Papai Noel: atravessa da esquerda para a direita a cada ~22 s
    const k = ((t - noel.t0) % 22) / 9;
    if (t > noel.t0 && k < 1 && pronta(noel.img)) {
      const w = 470, h = w * noel.img.naturalHeight / noel.img.naturalWidth;
      // recorte do céu: o trenó surge de trás do telhado
      c.save(); c.beginPath(); c.moveTo(W, 0); c.lineTo(612, 0); c.lineTo(602, 50); c.lineTo(0, 176);
      c.lineTo(0, H); c.lineTo(W, H); c.closePath(); c.clip();
      c.drawImage(noel.img, -w + k * (W + w), 62 + Math.sin(k * Math.PI * 3) * 24, w, h);
      c.restore();
    }
  }

  function lagoa(t) {
    // Jacaré: sobe da água, nada um trecho para a esquerda e afunda; depois reaparece em outro ponto.
    const ciclo = 12, k = ((t - jacare.t0) % ciclo) / 7;
    if (t < jacare.t0 || !pronta(jacare.img)) return;
    if (k >= 1) { jacare.novo = true; return; }
    if (jacare.novo) { jacare.x = sorteio(1090, 1210); jacare.novo = false; }
    const w = 150, h = w * jacare.img.naturalHeight / jacare.img.naturalWidth;
    const fora = Math.min(1, k / 0.15, (1 - k) / 0.15); // 0 = submerso, 1 = todo à mostra
    const x = jacare.x - k * 90, linha = 436;
    c.save(); c.beginPath(); c.rect(0, 0, W, linha); c.clip();
    c.drawImage(jacare.img, x, linha - h * fora + 2, w, h);
    c.restore();
    c.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 4; i++) c.fillRect(x + w + 6 + i * 16, linha - 3 + (i % 2) * 3, 10, 2);
    c.fillRect(x - 6, linha - 2, w + 12, 2);
  }

  function pisca(t) {
    luzes.forEach(([x, y], i) => {
      const f = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 2.1); // cada lâmpada pulsa no seu tempo
      const g = c.createRadialGradient(x, y, 0, x, y, 26);
      g.addColorStop(0, CORES[i % CORES.length]); g.addColorStop(1, "rgba(0,0,0,0)");
      c.globalAlpha = (0.15 + 0.6 * f) * (dia ? 0.45 : 1); c.fillStyle = g; c.fillRect(x - 26, y - 26, 52, 52);
    });
    // fogo da churrasqueira tremulando e fumaça subindo
    const fg = c.createRadialGradient(1426, 632, 0, 1426, 632, 70);
    fg.addColorStop(0, "#ffb347"); fg.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)); c.fillStyle = fg; c.fillRect(1356, 562, 140, 140);
    fumaca.forEach((f0) => {
      const k = (t * 0.12 + f0) % 1, lado = 12 + k * 26;
      c.globalAlpha = 0.5 * (1 - k); c.fillStyle = "#e8ecf2";
      c.fillRect(Math.round((1378 - k * 40 + Math.sin(k * 9 + f0 * 20) * 10) / 4) * 4, Math.round((470 - k * 150) / 4) * 4, lado, lado);
    });
    c.globalAlpha = 1;
  }

  function gente(t, dt) {
    turma.forEach((p) => {
      if (p.espera > 0) { // parado, batendo papo; de vez em quando ergue o copo com um pulinho
        p.espera -= dt;
        p.pulo = Math.max(0, Math.sin(t * 5 + p.fase)) > 0.97 ? 12 : 0;
        if (p.espera <= 0) p.alvo = ponto();
        return;
      }
      const dx = p.alvo.x - p.x, dy = p.alvo.y - p.y, d = Math.hypot(dx, dy);
      if (d < 4) { p.espera = sorteio(1.5, 6); return; }
      p.x += (dx / d) * p.vel * dt; p.y += (dy / d) * p.vel * 0.6 * dt;
      p.lado = dx < 0 ? -1 : 1;
      p.pulo = Math.abs(Math.sin(t * 9 + p.fase)) * 9; // passinho
    });
    [...turma].sort((a, b) => a.y - b.y).forEach((p) => {
      if (!pronta(p.img)) return;
      const esc = 0.8 + ((p.y - Y0) / (Y1 - Y0)) * 0.32; // quem está mais perto aparece maior
      const w = p.img.naturalWidth * esc, h = p.img.naturalHeight * esc;
      c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(p.x, p.y, w * 0.3, h * 0.045, 0, 0, 7); c.fill();
      c.save(); c.translate(p.x, p.y - p.pulo); c.scale(p.lado, 1);
      c.drawImage(p.img, -w / 2, -h, w, h);
      c.restore();
    });
  }

  let antes = 0;
  (function passo(ms) {
    if (!canvas.isConnected) return; // saiu da capa: para de desenhar
    const t = ms / 1000, dt = Math.min(0.1, t - antes); antes = t;
    c.clearRect(0, 0, W, H);
    c.imageSmoothingEnabled = false;
    ceu(t); lagoa(t); pisca(t); gente(t, dt);
    requestAnimationFrame(passo);
  })(0);
}
