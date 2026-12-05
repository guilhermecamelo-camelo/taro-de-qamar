// Capa animada: o fundo é a imagem da casa (fundo.webp); por cima, num canvas, a turma anda pelo
// gramado, o Papai Noel cruza o céu, o jacaré aparece na lagoa e as luzes de Natal piscam.
// Todas as coordenadas estão em pixels da imagem de fundo (1672 x 941).
function iniciarCena(canvas) {
  const W = 1672, H = 941;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");
  const img = (src) => { const i = new Image(); i.src = src; return i; };
  const pronta = (i) => i.complete && i.naturalWidth > 0;
  const sorteio = (a, b) => a + Math.random() * (b - a);

  // Gramado onde dá para andar: uma faixa que estreita para baixo (caminho à esquerda, plantas à direita).
  const Y0 = 668, Y1 = 905;
  const xMin = (y) => Math.max(560, 440 + (y - 740) * 2.3);
  const xMax = (y) => 1500 - Math.max(0, y - 760) * 2;
  const turma = [];
  // Sorteia um lugar longe dos destinos dos outros, para a turma não se amontoar.
  const ponto = () => {
    let p;
    for (let n = 0; n < 12; n++) {
      const y = sorteio(Y0, Y1); p = { x: sorteio(xMin(y), xMax(y)), y };
      if (turma.every((o) => Math.hypot(o.alvo.x - p.x, (o.alvo.y - p.y) * 2) > 95)) break;
    }
    return p;
  };

  MEMBROS.forEach((m, i) => {
    const p = ponto();
    turma.push({ img: img("sprites/gorro/" + m.id + ".png"), x: p.x, y: p.y, alvo: p, espera: sorteio(0, 5), vel: sorteio(26, 44), fase: i * 1.3, lado: 1, pulo: 0 });
  });
  const noel = { img: img("sprites/noel.png"), t0: 2 };
  const jacare = { img: img("sprites/jacare.png"), t0: 4, x: 1000 };

  // Varal de luzes pendurado nas pontas das vigas do telhado, e outro na mureta.
  const VIGAS = [[40, 318], [175, 282], [285, 248], [405, 215], [500, 188], [630, 160], [815, 128], [1040, 80], [1285, 22]];
  const CORES = ["#ff4d4d", "#ffd23f", "#4dd27a", "#5bb8ff", "#ff8ad1"];
  const luzes = [];
  for (let i = 0; i < VIGAS.length - 1; i++) {
    const [ax, ay] = VIGAS[i], [bx, by] = VIGAS[i + 1], n = Math.max(3, Math.round((bx - ax) / 34));
    for (let k = 0; k <= n; k++) { const f = k / n; luzes.push([ax + (bx - ax) * f, ay + (by - ay) * f + Math.sin(f * Math.PI) * 16 + 10]); }
  }
  for (let x = 470; x < 1660; x += 30) luzes.push([x, x < 900 ? 492 + (x - 470) * 0.08 : 560 + Math.sin(x / 90) * 4 + (x - 900) * 0.03]);
  const estrelas = Array.from({ length: 26 }, () => [sorteio(520, W), sorteio(10, 190), sorteio(0, 6)]);

  function ceu(t) {
    estrelas.forEach(([x, y, f]) => { c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + f)); c.fillStyle = "#fff8e6"; c.fillRect(x, y, 4, 4); });
    c.globalAlpha = 1;
    // Papai Noel: atravessa da esquerda para a direita a cada ~22 s
    const k = ((t - noel.t0) % 22) / 9;
    if (t > noel.t0 && k < 1 && pronta(noel.img)) {
      const w = 430, h = w * noel.img.naturalHeight / noel.img.naturalWidth;
      // recorte do céu: o trenó surge de trás do telhado
      c.save(); c.beginPath(); c.moveTo(W, 0); c.lineTo(1300, 0);
      [[1040, 62], [815, 110], [630, 142], [500, 170], [405, 197], [285, 230], [175, 264], [40, 300], [0, 310]].forEach(([x, y]) => c.lineTo(x, y));
      c.lineTo(0, H); c.lineTo(W, H); c.closePath(); c.clip();
      c.drawImage(noel.img, -w + k * (W + w), 80 + Math.sin(k * Math.PI * 3) * 26, w, h);
      c.restore();
    }
  }

  function lagoa(t) {
    // Jacaré: sobe da água, nada um trecho para a esquerda e afunda; depois reaparece em outro ponto.
    const ciclo = 12, k = ((t - jacare.t0) % ciclo) / 7;
    if (t < jacare.t0 || !pronta(jacare.img)) return;
    if (k >= 1) { jacare.novo = true; return; }
    if (jacare.novo) { jacare.x = sorteio(760, 1180); jacare.novo = false; }
    const w = 120, h = w * jacare.img.naturalHeight / jacare.img.naturalWidth;
    const fora = Math.min(1, k / 0.15, (1 - k) / 0.15); // 0 = submerso, 1 = todo à mostra
    const x = jacare.x - k * 150, linha = 440;
    c.save(); c.beginPath(); c.rect(0, 0, W, linha); c.clip();
    c.drawImage(jacare.img, x, linha - h * fora + 2, w, h);
    c.restore();
    c.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 4; i++) c.fillRect(x + w + 6 + i * 16, linha - 3 + (i % 2) * 3, 10, 2);
    c.fillRect(x - 6, linha - 2, w + 12, 2);
  }

  function pisca(t) {
    luzes.forEach(([x, y], i) => {
      const acesa = Math.floor(t * 2.5 + i * 0.7) % 3 !== 0;
      c.fillStyle = "rgba(20,20,30,.55)"; c.fillRect(x - 1, y - 6, 2, 6);
      c.fillStyle = acesa ? CORES[i % CORES.length] : "#5a4a4a";
      if (acesa) { c.shadowColor = CORES[i % CORES.length]; c.shadowBlur = 14; }
      c.fillRect(x - 4, y, 8, 10); c.shadowBlur = 0;
    });
  }

  function gente(t, dt) {
    turma.forEach((p) => {
      if (p.espera > 0) { // parado, batendo papo; de vez em quando ergue o copo com um pulinho
        p.espera -= dt;
        p.pulo = Math.max(0, Math.sin(t * 5 + p.fase)) > 0.97 ? 8 : 0;
        if (p.espera <= 0) p.alvo = ponto();
        return;
      }
      const dx = p.alvo.x - p.x, dy = p.alvo.y - p.y, d = Math.hypot(dx, dy);
      if (d < 4) { p.espera = sorteio(1.5, 6); return; }
      p.x += (dx / d) * p.vel * dt; p.y += (dy / d) * p.vel * 0.6 * dt;
      p.lado = dx < 0 ? -1 : 1;
      p.pulo = Math.abs(Math.sin(t * 9 + p.fase)) * 6; // passinho
    });
    [...turma].sort((a, b) => a.y - b.y).forEach((p) => {
      if (!pronta(p.img)) return;
      const esc = 0.56 + ((p.y - Y0) / (Y1 - Y0)) * 0.34; // quem está mais perto aparece maior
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
