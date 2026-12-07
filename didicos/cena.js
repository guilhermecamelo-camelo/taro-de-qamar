// Capa animada: o fundo é a imagem da casa (fundo.webp), desenhada num canvas; por cima, a turma anda pelo
// gramado e brinda, o jacaré serve o chope, o Papai Noel cruza o céu (com fogos, à noite), barcos passam na lagoa,
// carros passam na avenida, boias flutuam na piscina, a caixa de som toca, outro jacaré aparece na água e as luzes de Natal piscam.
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
  const peca = (nome) => img("sprites/" + nome + ".png");
  const pronta = (i) => i.complete && i.naturalWidth > 0;
  const sorteio = (a, b) => a + Math.random() * (b - a);

  // ---------- Camada de trás: lagoa e avenida ----------
  // Barcos, carros e o jacaré da lagoa são desenhados numa camada separada. Depois apagamos dela
  // tudo o que no fundo é planta, tronco ou flor: assim eles passam por trás das palmeiras.
  const tras = document.createElement("canvas"); tras.width = W; tras.height = H;
  const ct = tras.getContext("2d");
  const FAIXA = [365, 560]; // só essa faixa de altura tem coisa passando atrás de planta
  let frente = null;
  // O fundo é desenhado no próprio canvas. Se o carregamento falhar, tenta de novo (até 3 vezes).
  const arquivoFundo = dia ? "fundo-dia.webp" : "fundo.webp";
  const fundo = img(arquivoFundo);
  let tentativas = 0;
  fundo.onerror = () => { if (++tentativas <= 3) setTimeout(() => { fundo.src = arquivoFundo + "?t=" + tentativas; }, 800 * tentativas); };
  fundo.onload = () => {
    const m = document.createElement("canvas"); m.width = W; m.height = H;
    const cm = m.getContext("2d");
    cm.drawImage(fundo, 0, 0, W, H);
    const dados = cm.getImageData(0, FAIXA[0], W, FAIXA[1] - FAIXA[0]), d = dados.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const verde = g > r + 12 && g > b + 12;      // folhas e guarda-sol
      const quente = r > b + 35 && g > b + 10;     // troncos, luzes e tijolo
      const flor = r > g + 60 && b > g + 30;       // flores
      d[i + 3] = verde || quente || flor ? 255 : 0;
    }
    cm.clearRect(0, 0, W, H);
    cm.putImageData(dados, 0, FAIXA[0]);
    frente = m;
  };

  const veleiro = peca("veleiro");
  const barcos = [
    { x: 760, y: 396, esc: 0.24, vel: 9 },
    { x: 1250, y: 418, esc: 0.33, vel: -14 },
  ];
  const remo = { quadros: [peca("remo1"), peca("remo2")], x: 980, y: 440, esc: 0.3, vel: 38 };
  const carros = [
    { img: peca("carro1"), dir: -1, x: 900, vel: 85, espera: 0 },
    { img: peca("carro2"), dir: 1, x: 300, vel: 70, espera: 3 },
    { img: peca("carro1"), dir: 1, x: 0, vel: 95, espera: 9 },
  ];
  const pistaY = (x) => 474 + (x - 300) * 0.057; // a avenida desce um pouco para a direita
  const PISTA = [170, 1120];
  const bicho = { quadros: [peca("jacare1"), peca("jacare2"), peca("jacare3")], t0: 3, x: 1130, y: 452, lado: 1, novo: false };

  // desenha uma peça apoiada no ponto (x, y) = meio da base; lado -1 espelha
  function apoia(ctx, i, x, y, esc, lado) {
    if (!pronta(i)) return;
    const w = i.naturalWidth * esc, h = i.naturalHeight * esc;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(lado || 1, 1);
    ctx.drawImage(i, -w / 2, -h, w, h);
    ctx.restore();
  }

  function atras(t, dt) {
    ct.clearRect(0, FAIXA[0] - 80, W, FAIXA[1] - FAIXA[0] + 80);
    ct.imageSmoothingEnabled = false;
    ct.globalCompositeOperation = "source-over";

    // veleiros: cruzam a lagoa devagar, balançando; ao sair de um lado voltam pelo outro
    barcos.forEach((b, n) => {
      b.x += b.vel * dt;
      if (b.x > W + 60) b.x = -60;
      if (b.x < -60) b.x = W + 60;
      apoia(ct, veleiro, b.x, b.y + Math.sin(t * 1.3 + n * 2) * 1.5, b.esc, b.vel > 0 ? 1 : -1);
    });

    // barco de remo: a remada alterna os dois quadros
    remo.x -= remo.vel * dt;
    if (remo.x < -160) remo.x = W + 500;
    apoia(ct, remo.quadros[Math.floor(t * 2.2) % 2], remo.x, remo.y, remo.esc);

    // jacaré da lagoa: põe os olhos para fora, levanta a cabeça, abre a boca e afunda de novo
    const k = (t - bicho.t0) % 13;
    if (t > bicho.t0) {
      if (k > 7.5) bicho.novo = true;
      else {
        if (bicho.novo) { bicho.x = sorteio(640, 1240); bicho.y = sorteio(432, 456); bicho.lado = Math.random() < 0.5 ? 1 : -1; bicho.novo = false; }
        const q = k < 1.2 || k > 6.3 ? 0 : k < 2.4 || k > 5.2 ? 1 : Math.floor(k * 2.5) % 2 ? 2 : 1;
        ct.globalAlpha = Math.min(1, k / 0.4, (7.5 - k) / 0.4);
        apoia(ct, bicho.quadros[q], bicho.x - bicho.lado * k * 6, bicho.y, 0.4, bicho.lado);
        ct.globalAlpha = 1;
      }
    }

    // carros na avenida da orla, nos dois sentidos, com intervalo sorteado entre uma passada e outra
    carros.forEach((v) => {
      if (v.espera > 0) { v.espera -= dt; return; }
      v.x += v.dir * v.vel * dt;
      if (v.x < PISTA[0] || v.x > PISTA[1]) { v.espera = sorteio(2, 10); v.x = v.dir > 0 ? PISTA[0] : PISTA[1]; return; }
      const y = pistaY(v.x) + (v.dir > 0 ? 7 : 3);
      ct.globalAlpha = Math.max(0, Math.min(1, (v.x - PISTA[0]) / 40, (PISTA[1] - v.x) / 40));
      apoia(ct, v.img, v.x, y, 0.24, -v.dir); // o desenho do carro olha para a esquerda
      if (!dia) { ct.fillStyle = "rgba(255,236,150,.85)"; ct.fillRect(Math.round(v.x + v.dir * 22) - 2, Math.round(y) - 11, 5, 3); }
      ct.globalAlpha = 1;
    });

    if (frente) { ct.globalCompositeOperation = "destination-out"; ct.drawImage(frente, 0, 0); }
    // à noite as peças ficam um pouco mais escuras, para combinar com o fundo
    if (!dia) c.filter = "brightness(.72) saturate(.9)";
    c.drawImage(tras, 0, 0);
    c.filter = "none";
  }

  // ---------- Céu ----------
  const CORES = ["#ff5a4d", "#ffd23f", "#4dd27a", "#5bb8ff", "#ff8ad1"];
  const noel = { quadros: [peca("noel1"), peca("noel2")], t0: 2 };
  const estrelas = Array.from({ length: 22 }, () => [sorteio(640, W), sorteio(8, 150), sorteio(0, 6)]);

  // Fogos de artifício (só à noite): um estouro a cada 3,5 s, em lugar e cor que dependem do número do estouro.
  const acaso = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  function fogos(t) {
    for (const n of [Math.floor(t / 3.5), Math.floor(t / 3.5 - 0.5) + 0.5]) { // dois estouros intercalados
      const k = (t / 3.5 - n) / 0.55; // 0 = estourou agora, 1 = apagou
      if (n < 1 || k < 0 || k > 1) continue;
      const x = 700 + acaso(n) * 760, y = 40 + acaso(n + 9) * 110, raio = (60 + acaso(n + 5) * 50) * (1 - (1 - k) ** 3);
      c.globalAlpha = Math.min(1, (1 - k) * 2.2);
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2, r = raio * (i % 2 ? 1 : 0.6);
        c.fillStyle = i % 3 ? CORES[Math.floor(acaso(n + 2) * CORES.length)] : "#fff8e6";
        c.fillRect(Math.round((x + Math.cos(ang) * r) / 4) * 4, Math.round((y + Math.sin(ang) * r + k * k * 26) / 4) * 4, 5, 5);
      }
    }
    c.globalAlpha = 1;
  }

  function ceu(t) {
    if (!dia) fogos(t);
    if (!dia) estrelas.forEach(([x, y, f]) => { c.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + f)); c.fillStyle = "#fff8e6"; c.fillRect(x, y, 4, 4); });
    c.globalAlpha = 1;
    // Papai Noel: atravessa da esquerda para a direita a cada ~22 s; os dois quadros fazem as renas galoparem
    const k = ((t - noel.t0) % 22) / 9, q = noel.quadros[Math.floor(t * 5) % 2];
    if (t > noel.t0 && k < 1 && pronta(q)) {
      const w = 500, h = w * q.naturalHeight / q.naturalWidth;
      // recorte do céu: o trenó surge de trás do telhado
      c.save(); c.beginPath(); c.moveTo(W, 0); c.lineTo(612, 0); c.lineTo(602, 50); c.lineTo(0, 176);
      c.lineTo(0, H); c.lineTo(W, H); c.closePath(); c.clip();
      c.drawImage(q, -w + k * (W + w), 58 + Math.sin(k * Math.PI * 3) * 24, w, h);
      c.restore();
    }
  }

  // ---------- Luzes, fogo e fumaça ----------
  // As lâmpadas já estão desenhadas no fundo; aqui só entra o brilho piscando em cima delas.
  const luzes = [[452, 103], [411, 125], [366, 140], [322, 153], [278, 160], [236, 175], [193, 185], [158, 202], [118, 215], [78, 232], [40, 245], [13, 262]];
  for (let x = 225; x < 1065; x += 38) luzes.push([x, 497 + (x - 225) * 0.066]);
  const fumaca = Array.from({ length: 6 }, (_, i) => i / 6);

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

  // ---------- Piscina e som ----------
  const boias = [
    { img: peca("boia-flamingo"), x: 215, y: 712, rx: 95, ry: 16, vel: 0.11, fase: 0 },
    { img: peca("boia-anel"), x: 330, y: 690, rx: 70, ry: 12, vel: -0.08, fase: 2 },
  ];
  const respingo = { quadros: [1, 2, 3, 4].map((n) => peca("respingo" + n)), x: 150, y: 700 };
  const caixa = peca("caixa-som");

  function lazer(t) {
    // boias: giram devagar pela piscina, subindo e descendo com a água
    boias.forEach((b) => {
      const a = t * b.vel * Math.PI * 2 + b.fase;
      apoia(c, b.img, b.x + Math.cos(a) * b.rx, b.y + Math.sin(a) * b.ry + Math.sin(t * 2 + b.fase) * 1.5, 0.9, Math.sin(a) > 0 ? -1 : 1);
    });
    // respingo: a cada 6 s alguma coisa cai na água, cada vez num canto
    const n = Math.floor(t / 6), k = (t % 6) / 0.7;
    if (n > 0 && k < 1) apoia(c, respingo.quadros[Math.min(3, Math.floor(k * 4))], 110 + acaso(n) * 290, 672 + acaso(n + 3) * 50, 0.9);
    // caixa de som: pulsa na batida e solta notas
    if (pronta(caixa)) {
      const bate = Math.max(0, Math.sin(t * 9)) * 0.05, w = caixa.naturalWidth, h = caixa.naturalHeight * (1 + bate);
      c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(946, 694, 30, 6, 0, 0, 7); c.fill();
      c.drawImage(caixa, 920, 694 - h, w, h);
      c.font = "bold 30px 'Courier New', monospace"; c.textAlign = "center"; c.textBaseline = "middle";
      for (let i = 0; i < 3; i++) {
        const s = (t * 0.45 + i / 3) % 1;
        c.globalAlpha = Math.min(1, s * 5, (1 - s) * 2); c.fillStyle = dia ? "#3a2a6b" : CORES[i];
        c.fillText(i % 2 ? "♪" : "♫", 985 + Math.sin(s * 7 + i) * 12 + s * 18, 640 - s * 70);
      }
      c.globalAlpha = 1;
    }
  }

  // ---------- Quintal: a turma e o jacaré da chopeira ----------
  // A turma se espalha por lugares marcados do quintal. Cada lugar tem um tipo, que define o que a
  // pessoa faz ali: "papo" (parada, virada para o vizinho; brinda ou bebe de vez em quando), "danca"
  // (perto da caixa de som), "fila" (esperando o chope do jacaré), "churrasco" (na grelha) e
  // "piscina" (dentro d'água). lado: 1 = olhando para a direita, -1 = para a esquerda.
  // Os bonecos nunca são redesenhados aqui: só mudam posição, lado e qual das poses prontas aparece.
  //
  // Poses de ação que cada um tem (sprites/acoes/ACAO-ID-N.png). Quem não tem a pose de um tipo
  // de lugar não vai para lá (churrasco, piscina) ou fica com a pose normal (beber, dança).
  const ACOES = {
    beber: {"arthur": 1, "daniel-costa": 2, "guilherme": 1, "marcos": 2, "samuel": 2, "cabula": 3, "jayjay": 3, "matheus": 2, "gabriel": 1, "leonardo": 1, "yuri": 2, "olavo": 1},
    danca: {"cabula": 2, "daniel-lopes": 1, "leonardo": 3, "olavo": 1, "yuri": 1, "carmine": 1, "fefe": 1, "lucas": 1, "matheus": 1, "todeschi": 1, "arthur": 2, "daniel-costa": 2, "guilherme": 1, "samuel": 3, "jayjay": 1, "marcos": 1, "gabriel": 1, "lipe": 2},
    churrasco: {"carmine": 4, "gabriel": 1, "lucas": 3, "todeschi": 2, "arthur": 1, "leonardo": 1, "olavo": 3, "guilherme": 1},
    piscina: {"fefe": 4, "jayjay": 1, "matheus": 2, "daniel-costa": 1, "guilherme": 1, "marcos": 2, "yuri": 2, "todeschi": 1, "lucas": 1, "lipe": 3},
    // bola: 1 = parado com o pé na bola (no papo), 2 = correndo com a bola (quando anda). Só o Lipe tem.
    bola: {"lipe": 2},
  };
  const LUGARES = [
    // deck
    [610, 684, 1], [692, 678, -1], [885, 657, 1], [958, 662, -1],
    // beira da piscina
    [112, 812, 1], [200, 816, -1], [335, 808, 1],
    // gramado da esquerda
    [165, 930, 1], [252, 940, -1], [400, 900, 1], [482, 906, -1], [335, 986, 1],
    // meio do gramado
    [600, 822, 1], [688, 828, -1], [640, 932, 1], [560, 988, 1],
    // gramado da direita
    [900, 906, 1], [985, 912, -1], [1040, 990, -1], [862, 988, 1],
  ].map(([x, y, lado]) => ({ x, y, lado, tipo: "papo" })).concat(
    [[842, 742], [916, 778], [1002, 748], [1052, 794]].map(([x, y]) => ({ x, y, lado: 1, tipo: "danca" })),
    [[1072, 840], [1006, 852]].map(([x, y]) => ({ x, y, lado: 1, tipo: "fila" })),
    [[1215, 938], [770, 945]].map(([x, y]) => ({ x, y, lado: 1, tipo: "churrasco" })),
    [[120, 708], [262, 728], [372, 694]].map(([x, y]) => ({ x, y, lado: 1, tipo: "piscina" })),
  );
  const DECK = 705; // acima dessa altura é deck; abaixo, gramado
  // Entrada e saída da piscina: anda até a BEIRA (na grama), pula para DENTRO (já na água) e só
  // então nada. Para sair, nada até DENTRO e pula de volta para a BEIRA. Assim ninguém nada na grama.
  const BEIRA = { x: 492, y: 756 }, DENTRO = { x: 378, y: 702 };
  const turma = [];
  const pode = (p, l) => !l.dono && (l.tipo === "churrasco" || l.tipo === "piscina" ? p.acoes[l.tipo].length > 0 : true);
  const livre = (p) => {
    const vagos = LUGARES.filter((l) => pode(p, l));
    // churrasco e piscina são poucos lugares: quem pode ir tem preferência por eles
    const especiais = vagos.filter((l) => l.tipo === "churrasco" || l.tipo === "piscina");
    const lista = especiais.length && Math.random() < 0.45 ? especiais : vagos;
    return lista[Math.floor(Math.random() * lista.length)];
  };
  // Manda a pessoa para outro lugar. Entre o deck e o lado da piscina, contorna a quina da piscina;
  // para entrar ou sair da água, passa pela beira.
  function muda(p) {
    const novo = livre(p);
    p.lugar.dono = null;
    novo.dono = p; p.lugar = novo; p.parado = false; p.copo = 0; p.gole = 0; p.pose = Math.floor(Math.random() * 12);
    if (p.agua && novo.tipo === "piscina") { p.rota = [novo]; return; } // só troca de canto, nadando
    p.rota = [];
    if (p.agua) p.rota.push({ ...DENTRO, agua: false }, { ...BEIRA, salto: true });
    const de = p.agua ? BEIRA : p, ate = novo.tipo === "piscina" ? BEIRA : novo;
    if ((de.y < DECK) !== (ate.y < DECK) && Math.min(de.x, ate.x) < 590) p.rota.push({ x: 575, y: 735 });
    if (novo.tipo === "piscina") p.rota.push(BEIRA, { ...DENTRO, salto: true, agua: true });
    p.rota.push(novo);
  }
  MEMBROS.forEach((m, i) => {
    const p = { img: peca("gorro/" + m.id), brinde: peca("gorro-brinde/" + m.id), acoes: {}, vel: sorteio(38, 60), fase: i * 1.3, lado: 1, pulo: 0, copo: 0, gole: 0, pose: i };
    for (const a in ACOES) p.acoes[a] = Array.from({ length: ACOES[a][m.id] || 0 }, (_, n) => peca(`acoes/${a}-${m.id}-${n + 1}`));
    const l = livre(p); // já começa espalhada, cada um num lugar
    l.dono = p; p.lugar = l; p.x = l.x; p.y = l.y; p.lado = l.lado; p.rota = []; p.parado = true; p.espera = sorteio(2, 14); p.agua = l.tipo === "piscina";
    turma.push(p);
  });

  // O mascote tem uma rotina que se repete: serve chope (o barril do desenho cobre o barril do
  // fundo), toma um gole, anda até a churrasqueira, vira a carne, volta, serve de novo e dança.
  const mq = (n) => peca("mascote-" + n);
  const mascote = {
    servindo: peca("mascote2"), brindando: peca("mascote1"),
    anda: [1, 2, 3, 4].map((n) => mq("anda" + n)), pega: [mq("pega1"), mq("pega2")], bebe: mq("bebe"), danca: mq("danca"),
    x: 1205, y: 832,
  };
  const CHOPE = { x: 1205, y: 832 }, GRELHA = { x: 1335, y: 850 };
  const ROTINA = [["serve", 9], ["bebe", 2.5], ["vai", 2.6], ["grelha", 7], ["volta", 2.6], ["serve", 8], ["danca", 3.5]];
  const CICLO = ROTINA.reduce((s, [, d]) => s + d, 0);
  const SAUDE = 16; // a cada tantos segundos, todo mundo que está parado brinda junto
  const saude = (t) => t > 6 && t % SAUDE < 2.2;

  function desenhaMascote(t) {
    let k = t % CICLO, fase = ROTINA[0];
    for (const f of ROTINA) { if (k < f[1]) { fase = f; break; } k -= f[1]; }
    const [nome, dur] = fase, p = k / dur, ESC = 0.63;
    const sombra = (x, y) => { c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(x, y - 2, 78, 11, 0, 0, 7); c.fill(); };
    if (nome === "vai" || nome === "volta") {
      const de = nome === "vai" ? CHOPE : GRELHA, ate = nome === "vai" ? GRELHA : CHOPE;
      mascote.x = de.x + (ate.x - de.x) * p; mascote.y = de.y + (ate.y - de.y) * p;
      sombra(mascote.x, mascote.y);
      return apoia(c, mascote.anda[Math.floor(t * 7) % 4], mascote.x, mascote.y, ESC, nome === "vai" ? 1 : -1);
    }
    if (nome === "grelha") {
      mascote.x = GRELHA.x; mascote.y = GRELHA.y;
      sombra(mascote.x, mascote.y);
      return apoia(c, mascote.pega[Math.floor(t * 1.6) % 2], mascote.x + 12, mascote.y, ESC, 1);
    }
    mascote.x = CHOPE.x; mascote.y = CHOPE.y;
    sombra(mascote.x, mascote.y);
    if (saude(t)) { // larga o que estiver fazendo e ergue o copo
      const i = mascote.brindando;
      if (pronta(i)) c.drawImage(i, 1118, Math.round(mascote.y - i.naturalHeight * 0.5 - Math.abs(Math.sin(t * 6)) * 5), i.naturalWidth * 0.5, i.naturalHeight * 0.5);
    } else if (nome === "bebe") apoia(c, mascote.bebe, mascote.x + 4, mascote.y, ESC, 1);
    else if (nome === "danca") apoia(c, mascote.danca, mascote.x, mascote.y - Math.abs(Math.sin(t * 4.5)) * 10, ESC, Math.sin(t * 2.2) > 0 ? 1 : -1);
    else if (pronta(mascote.servindo)) { // canto de baixo à direita casa com o barril do fundo
      const i = mascote.servindo, w = i.naturalWidth * 0.5, h = i.naturalHeight * 0.5;
      c.drawImage(i, Math.round(1382 - w), Math.round(mascote.y - h - (Math.sin(t * 8) > 0.6 ? 2 : 0)), w, h);
    }
  }

  function balao(texto, x, y) {
    c.font = "bold 30px 'Courier New', monospace";
    const w = Math.ceil(c.measureText(texto).width) + 28;
    c.fillStyle = "#1b1b24"; c.fillRect(x - w / 2 - 4, y - 48, w + 8, 52);
    c.fillStyle = "#fffdf2"; c.fillRect(x - w / 2, y - 44, w, 44);
    c.fillStyle = "#1b1b24"; c.fillRect(x - 8, y + 4, 16, 6); c.fillRect(x - 4, y + 10, 8, 6);
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, x, y - 21);
  }

  // Qual desenho mostrar agora: a pose pronta do que a pessoa está fazendo, ou o boneco normal.
  function desenho(p, t) {
    const da = (lista, n) => (lista.length && pronta(lista[n % lista.length]) ? lista[n % lista.length] : null);
    if (p.agua) return da(p.acoes.piscina, p.pose) || p.img;
    if (p.parado) {
      const tipo = p.lugar.tipo;
      if (p.copo > 0 && pronta(p.brinde)) return p.brinde;
      if (tipo === "churrasco") return da(p.acoes.churrasco, p.pose) || p.img;
      if (tipo === "danca") return da(p.acoes.danca, p.pose + Math.floor(t / 1.6 + p.fase)) || p.img;
      if (p.gole > 0) return da(p.acoes.beber, p.pose) || p.img;
      if (tipo === "papo" || tipo === "fila") return da(p.acoes.bola, 0) || p.img;
      return p.img;
    }
    return da(p.acoes.bola, 1) || p.img; // andando: quem tem bola vai conduzindo
  }

  function gente(t, dt) {
    const juntos = saude(t);
    turma.forEach((p) => {
      if (p.copo > 0) p.copo -= dt;
      if (p.gole > 0) p.gole -= dt;
      if (!p.parado) { // andando (ou nadando) até o lugar
        const alvo = p.rota[0], dx = alvo.x - p.x, dy = alvo.y - p.y, d = Math.hypot(dx, dy);
        if (d < 4) {
          if ("agua" in alvo) p.agua = alvo.agua; // caiu na água ou vai sair dela
          p.rota.shift();
          if (!p.rota.length) { p.parado = true; p.lado = p.lugar.lado; p.espera = p.lugar.tipo === "fila" ? sorteio(4, 7) : sorteio(9, 20); }
          return;
        }
        const v = p.vel * (alvo.salto ? 3 : p.agua ? 0.6 : 1);
        p.x += (dx / d) * v * dt; p.y += (dy / d) * v * 0.7 * dt;
        if (Math.abs(dx) > 2) p.lado = dx < 0 ? -1 : 1;
        p.pulo = alvo.salto ? Math.sin(Math.min(1, d / 125) * Math.PI) * 26 // pulo para dentro ou para fora da piscina
          : p.agua ? Math.sin(t * 3 + p.fase) * 2 : Math.abs(Math.sin(t * 9 + p.fase)) * 9; // nadando ou passinho
        return;
      }
      p.espera -= dt;
      const tipo = p.lugar.tipo;
      if (tipo === "piscina") p.pulo = Math.sin(t * 2.2 + p.fase) * 2; // boiando
      else if (tipo === "churrasco") p.pulo = 0;
      else if (tipo === "danca") { // pula na batida da caixa de som
        if (juntos) p.copo = 0.3;
        p.pulo = Math.abs(Math.sin(t * 4.5 + p.fase)) * 10;
        if (!p.acoes.danca.length || p.copo > 0) p.lado = Math.sin(t * 1.6 + p.fase) > 0 ? 1 : -1;
      } else {
        if (juntos) p.copo = 0.3;
        else if (tipo === "fila" && p.espera < 1.5) { // pegou o chope: bebe (ou brinda) antes de sair
          if (p.acoes.beber.length) p.gole = 0.2; else p.copo = Math.max(p.copo, 0.1);
        } else if (tipo === "papo" && p.copo <= 0 && p.gole <= 0 && Math.random() < dt * 0.16) {
          if (p.acoes.beber.length && Math.random() < 0.6) p.gole = 1.6; else p.copo = 1.3;
        }
        p.pulo = p.copo > 0 ? Math.abs(Math.sin(t * 7 + p.fase)) * 7 : 0;
      }
      if (p.espera <= 0 && !juntos) muda(p);
    });
    // quem está mais embaixo na tela fica na frente; o mascote entra na mesma fila
    c.imageSmoothingEnabled = true; // redução suave, para não deformar os rostos
    [...turma, mascote].sort((a, b) => a.y - b.y).forEach((p) => {
      if (p === mascote) return desenhaMascote(t);
      const i = desenho(p, t);
      if (!pronta(i)) return;
      const esc = Math.max(0.74, 0.8 + ((p.y - 708) / 282) * 0.32); // quem está mais perto aparece maior
      if (!p.agua) { c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(p.x, p.y, 136 * esc * 0.3, 156 * esc * 0.045, 0, 0, 7); c.fill(); }
      apoia(c, i, p.x, p.y - p.pulo + (p.agua ? 12 : 0), esc, p.lado);
    });
    c.imageSmoothingEnabled = false;
    if (juntos) balao("SAÚDE!", mascote.x, mascote.y - 272);
  }

  canvas.turma = turma; // para os testes poderem conferir onde cada um está
  let antes = 0;
  (function passo(ms) {
    if (!canvas.isConnected) return; // saiu da capa: para de desenhar
    const t = ms / 1000, dt = Math.min(0.1, t - antes); antes = t;
    c.clearRect(0, 0, W, H);
    if (pronta(fundo)) { c.imageSmoothingEnabled = true; c.drawImage(fundo, 0, 0, W, H); }
    c.imageSmoothingEnabled = false;
    ceu(t); atras(t, dt); pisca(t); lazer(t); gente(t, dt);
    requestAnimationFrame(passo);
  })(0);
}
