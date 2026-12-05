// Cena da capa: a turma no quintal, na beira da Lagoa da Pampulha. Pixel art desenhada em canvas.
function iniciarCena(canvas) {
  const W = 360, H = 255, S = 3;
  canvas.width = W * S; canvas.height = H * S;
  const c = canvas.getContext("2d");
  c.imageSmoothingEnabled = false;
  const r = (x, y, w, h, cor) => { c.fillStyle = cor; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const ruido = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  const sprites = MEMBROS.map((m) => { const i = new Image(); i.src = "sprites/" + m.id + ".png"; return i; });
  // Lugares: 2 na piscina, 1 na churrasqueira, 5 no fundo (um deles tirando chope) e 9 na frente.
  const lugares = [
    { x: 30, y: 176, agua: true }, { x: 78, y: 180, agua: true }, { x: 288, y: 163 },
    ...[0, 1, 2, 3, 4].map((i) => ({ x: 152 + i * 27, y: 165 })), // o primeiro está na chopeira
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ x: 6 + i * 39, y: 203 })),
  ];

  const CEU = ["#141a3c", "#1d2452", "#2c2c66", "#4a3573", "#7a4477", "#b85c6e", "#e88a5a", "#f6b765"];
  const estrelas = Array.from({ length: 40 }, (_, i) => ({ x: ruido(i) * W, y: ruido(i + 99) * 50, f: ruido(i + 7) * 6 }));

  function parabola(cx, base, larg, alt, cor, corDentro) {
    for (let x = -larg / 2; x < larg / 2; x++) {
      const h = Math.round(alt * (1 - Math.pow((2 * (x + 0.5)) / larg, 2)));
      r(cx + x, base - h, 1, h, cor);
      if (corDentro && h > 3) r(cx + x, base - h + 2, 1, h - 2, Math.abs(x) < larg / 2 - 2 ? corDentro : cor);
    }
  }

  function fundo(t) {
    CEU.forEach((cor, i) => r(0, i * 11, W, 12, cor));
    estrelas.forEach((e) => { if (Math.sin(t * 2 + e.f) > -0.3) r(e.x, e.y, 1, 1, "#fff8e6"); });
    // Papai Noel de trenó, com duas renas, cruzando o céu
    const nx = ((t * 14) % (W + 90)) - 60, ny = 30 + Math.round(Math.sin(t * 1.3) * 5);
    for (let i = 0; i < 7; i++) r(nx - 6 - i * 5, ny + 4 + Math.round(Math.sin(t * 4 + i) * 2), 1, 1, i % 2 ? "#ffd23f" : "#fff8e6");
    r(nx, ny + 2, 12, 4, "#c8102e"); r(nx - 1, ny + 6, 15, 1, "#ffd23f"); r(nx + 13, ny + 4, 1, 2, "#ffd23f"); r(nx, ny, 4, 3, "#7a4a2a");
    r(nx + 5, ny - 1, 4, 4, "#c8102e"); r(nx + 6, ny - 4, 3, 3, "#f0c2a0"); r(nx + 6, ny - 2, 3, 2, "#fff8e6"); r(nx + 5, ny - 6, 4, 2, "#c8102e"); r(nx + 4, ny - 6, 1, 1, "#fff8e6");
    [18, 30].forEach((d, k) => {
      const gal = Math.floor(t * 6 + k) % 2;
      r(nx + d, ny + 1, 8, 3, "#8a5a34"); r(nx + d + 7, ny - 2, 3, 3, "#8a5a34"); r(nx + d + 8, ny - 4, 1, 2, "#d9b98a"); r(nx + d + 10, ny - 4, 1, 2, "#d9b98a");
      r(nx + d + 1 - gal, ny + 4, 1, 3, "#5d3a20"); r(nx + d + 6 + gal, ny + 4, 1, 3, "#5d3a20");
      if (k) r(nx + d + 10, ny - 1, 1, 1, "#ff3b3b");
    });
    r(nx + 12, ny + 2, 18, 1, "#d9b98a");
    // serra
    for (let x = 0; x < W; x++) {
      const h = 10 + Math.sin(x * 0.03) * 5 + Math.sin(x * 0.11 + 2) * 2;
      r(x, 88 - h, 1, h + 2, "#2b2a55");
    }
    // Mineirão: anel de concreto com pilares e refletores
    r(52, 74, 96, 3, "#d9d2c0"); r(50, 77, 100, 12, "#8f8a86"); r(48, 80, 2, 9, "#8f8a86"); r(150, 80, 2, 9, "#8f8a86");
    for (let x = 52; x < 150; x += 4) r(x, 77, 1, 12, "#5d5a63");
    r(50, 73, 100, 1, "#fff8e6");
    for (let x = 51; x < 150; x += 3) r(x, 76, 1, 1, ["#ff4d4d", "#ffd23f", "#4dd27a", "#5bb8ff"][(x + Math.floor(t * 3)) % 4]);
    [58, 82, 118, 142].forEach((x, i) => { r(x, 66, 1, 8, "#5d5a63"); r(x - 1, 64, 3, 2, Math.sin(t * 3 + i) > -0.8 ? "#fff3b0" : "#d9d2c0"); });
    // Igrejinha: torre invertida, abóbada grande e as menores
    r(228, 66, 1, 4, "#fff8e6"); r(227, 67, 3, 1, "#fff8e6");
    for (let y = 0; y < 19; y++) { const l = y < 3 ? 6 : 5 - Math.floor(y / 5); r(228.5 - l / 2, 70 + y, l, 1, "#e8e2d2"); }
    parabola(247, 89, 20, 17, "#f4efe2", "#3d6fb3");
    [262, 271, 280].forEach((x) => parabola(x, 89, 9, 8, "#f4efe2", "#5b8fd0"));
    r(214, 88, 76, 1, "#3c6b46");
    // lagoa
    r(0, 89, W, 44, "#24457a");
    for (let i = 0; i < 70; i++) {
      const y = 91 + Math.floor(ruido(i) * 40), x = (ruido(i + 50) * W + t * (4 + ruido(i) * 6)) % W;
      r(x, y, 2 + Math.floor(ruido(i + 3) * 4), 1, y < 100 ? "#e88a5a" : i % 3 ? "#3b66a8" : "#8fc0f0");
    }
    // o jacaré de gorro cruzando a lagoa
    const jx = ((t * 7) % (W + 60)) - 30, jy = 116;
    r(jx, jy, 16, 2, "#3f9b46"); r(jx + 12, jy - 1, 5, 2, "#3f9b46"); r(jx + 14, jy - 2, 1, 1, "#fff"); r(jx - 4, jy + 1, 5, 1, "#3f9b46");
    r(jx + 10, jy - 4, 4, 3, "#c8102e"); r(jx + 9, jy - 2, 6, 1, "#fff8e6"); r(jx + 9, jy - 5, 1, 1, "#fff8e6");
    for (let i = 1; i < 4; i++) r(jx - 6 - i * 5, jy + 1 + (i % 2), 3, 1, "#8fc0f0");
    // orla: calçada, postes e árvores
    r(0, 133, W, 4, "#b9a98a"); r(0, 137, W, 3, "#4c4a55");
    for (let x = 12; x < W; x += 46) { r(x, 122, 1, 11, "#2a2a33"); r(x - 1, 121, 3, 2, "#fff3b0"); r(x + 20, 126, 2, 7, "#3b2a20"); r(x + 17, 120, 8, 7, "#245a36"); for (let k = 0; k < 4; k++) r(x + 18 + ((k * 5) % 6), 121 + ((k * 3) % 5), 1, 1, Math.floor(t * 2 + k + x) % 2 ? "#ffd23f" : "#ff4d4d"); }
    for (let x = 12; x < W; x += 3) r(x, 124 + Math.round(Math.sin((((x - 12) % 46) / 46) * Math.PI) * 3), 1, 1, Math.floor(t * 2 + x / 3) % 2 ? "#ffd23f" : "#5bb8ff");
    // talude: uns 8 m de barranco até o quintal
    r(0, 140, W, 16, "#1f5a34");
    for (let i = 0; i < 90; i++) r(ruido(i + 200) * W, 141 + ruido(i + 300) * 14, 2, 1, "#2f7a45");
    r(0, 155, W, 4, "#8a7a6a"); r(0, 155, W, 1, "#b9a98a");
    // quintal
    r(0, 159, W, 96, "#2f7a45");
    for (let i = 0; i < 120; i++) r(ruido(i + 400) * W, 160 + ruido(i + 500) * 94, 1, 2, "#3f9b46");
  }

  const CORES = ["#ff4d4d", "#ffd23f", "#5bb8ff", "#ff8ad1"];
  function arvore(x, base, alt, t) {
    r(x - 2, base - 4, 4, 5, "#5d3a20"); r(x - 4, base, 8, 2, "#c8102e");
    for (let y = 0; y < alt; y++) { const l = 1 + Math.floor((y % 9) * 0.9 + y / 4); r(x - l, base - 4 - alt + y, l * 2, 1, y % 9 === 8 ? "#174a2a" : "#1f6a3a"); }
    for (let k = 0; k < alt; k += 3) { const l = Math.floor((k % 9) * 0.9 + k / 4); r(x - l + ((k * 7) % (l * 2 + 1)), base - 4 - alt + k, 1, 1, Math.floor(t * 2 + k) % 3 ? CORES[k % 4] : "#fff8e6"); }
    const br = Math.sin(t * 5) > 0; r(x - 1, base - 7 - alt, 2, 3, "#ffd23f"); r(x - 2, base - 6 - alt, 4, 1, br ? "#fff8e6" : "#ffd23f");
  }

  function quintal(t) {
    arvore(246, 170, 36, t); arvore(112, 177, 32, t + 2); arvore(12, 176, 28, t + 1);
    // piscina
    r(8, 178, 118, 28, "#e8e2d2"); r(11, 181, 112, 22, "#3aa7d8");
    for (let i = 0; i < 14; i++) r(13 + ((ruido(i + 600) * 104 + t * 5) % 104), 183 + Math.floor(ruido(i + 700) * 18), 4, 1, "#bfeaff");
    // churrasqueira com fogo e fumaça
    r(318, 150, 8, 26, "#7a3b2e"); r(312, 176, 30, 26, "#a34f3c");
    for (let y = 178; y < 202; y += 4) for (let x = 312 + ((y / 4) % 2) * 3; x < 342; x += 6) r(x, y, 1, 3, "#7a3b2e");
    r(315, 180, 24, 9, "#1a1420");
    for (let i = 0; i < 6; i++) r(317 + i * 3.5, 188 - 2 - Math.floor(ruido(Math.floor(t * 8) + i) * 5), 2, 6, i % 2 ? "#f2a900" : "#ff6a2b");
    r(315, 180, 24, 1, "#5d5a63");
    for (let i = 0; i < 5; i++) { const k = (t * 0.5 + i / 5) % 1; r(320 + Math.sin(k * 6 + i) * 3, 148 - k * 40, 3 + k * 3, 2 + k * 2, `rgba(232,226,210,${0.5 - k * 0.5})`); }
    r(319, 162, 6, 6, "#1f6a3a"); r(321, 164, 2, 2, "#a34f3c"); r(321, 167, 2, 2, "#c8102e"); // guirlanda na chaminé
    // barril de chope com chopeira: o copo enche e recomeça
    c.save(); c.translate(0, -16); // mesa alta, para aparecer por cima da fileira da frente
    r(128, 204, 22, 3, "#5d3a20"); r(130, 207, 2, 22, "#5d3a20"); r(146, 207, 2, 22, "#5d3a20");
    r(129, 186, 16, 18, "#1a1420"); r(130, 187, 14, 16, "#b9772f"); r(130, 190, 14, 1, "#8a8f98"); r(130, 199, 14, 1, "#8a8f98"); r(132, 187, 1, 16, "#8a5a24"); r(140, 187, 1, 16, "#8a5a24");
    r(136, 178, 2, 8, "#c9ced6"); r(134, 176, 6, 3, "#c9ced6"); r(138, 180, 8, 2, "#c9ced6"); r(145, 182, 1, 2, "#8a8f98"); r(135, 173, 4, 3, "#c8102e");
    const nivel = Math.floor(((t * 0.6) % 1) * 7);
    r(143, 196, 6, 8, "#fff8e6"); r(144, 197, 4, 6, "#2f7a45"); r(144, 203 - nivel, 4, nivel, "#f2a900"); if (nivel > 5) r(144, 196, 4, 1, "#fff8e6");
    if (nivel < 6) r(145, 184, 1, 19 - nivel, "#f2a900");
    c.restore();
    // segunda fileira de luzes, na mureta
    for (let x = 2; x < W; x += 5) r(x, 157, 1, 1, Math.floor(t * 3 + x) % 2 ? CORES[(x / 5) % 4 | 0] : "#fff8e6");
    for (let x = 9; x < 126; x += 4) { r(x, 177, 1, 1, Math.floor(t * 2 + x) % 2 ? "#ffd23f" : "#ff4d4d"); r(x, 206, 1, 1, Math.floor(t * 2 + x) % 2 ? "#4dd27a" : "#ffd23f"); }
    // varal de luzes de Natal
    [0, 120, 240, 359].forEach((x) => r(x, 138, 1, 21, "#3b2a20"));
    for (let x = 0; x < W; x += 6) {
      const y = 141 + Math.round(Math.sin(((x % 120) / 120) * Math.PI) * 6);
      const cor = ["#ff4d4d", "#ffd23f", "#4dd27a", "#5bb8ff"][(x / 6) % 4];
      r(x, y, 2, 2, Math.floor(t * 2 + x / 6) % 3 ? cor : "#fff8e6");
    }
  }

  function turma(t) {
    lugares.map((l, i) => ({ l, i })).sort((a, b) => a.l.y - b.l.y).forEach(({ l, i }) => {
      const img = sprites[i];
      if (!img || !img.complete || !img.naturalWidth) return;
      const pulo = Math.max(0, Math.sin(t * 3 + i * 1.7)) > 0.92 ? 2 : Math.sin(t * 2 + i) > 0.3 ? 1 : 0;
      if (l.agua) {
        c.drawImage(img, 0, 0, 96, 90, l.x - 3, l.y - pulo, 32, 30);
        r(l.x - 2, l.y + 22, 30, 1, "#bfeaff"); r(l.x - 1, l.y + 23, 28, 7, "rgba(58,167,216,.75)");
      } else {
        r(l.x + 5, l.y + 49, 16, 2, "rgba(0,0,0,.25)");
        c.drawImage(img, l.x - 3, l.y - pulo, 32, 50);
      }
      if (i % 2 === 0) { // gorro de Natal em metade da turma
        const gy = l.y - pulo;
        r(l.x + 5, gy - 3, 15, 4, "#c8102e"); r(l.x + 8, gy - 5, 9, 2, "#c8102e"); r(l.x + 16, gy - 6, 5, 2, "#c8102e"); r(l.x + 21, gy - 5, 2, 2, "#fff8e6"); r(l.x + 4, gy + 1, 17, 2, "#fff8e6");
      }
    });
  }

  let quadro;
  (function passo(ms) {
    if (!canvas.isConnected) return; // saiu da capa: para de desenhar
    const t = ms / 1000;
    c.setTransform(S, 0, 0, S, 0, 0);
    fundo(t); quintal(t); turma(t);
    quadro = setTimeout(() => requestAnimationFrame(passo), 80);
  })(0);
}
