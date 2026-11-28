// Tarô de Qamar: arte original das cartas em SVG (moldura, numeral romano, glifo por arcano).
// Nada gira aqui dentro: a rotação da carta invertida é feita no CSS (.invertida .arte).
// As cores vêm do CSS pelas classes sv-* (assim a leitura livre pode trocar a moldura).
(function () {
  "use strict";

  function romano(n) {
    if (n === 0) return "0";
    const t = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    let s = "";
    for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
    return s;
  }

  window.romanoCarta = romano;

  // Estrela de n pontas (raio externo R, interno r), começando no ângulo a0 (graus).
  function estrela(n, R, r, a0) {
    let d = "";
    for (let k = 0; k < n * 2; k++) {
      const a = ((a0 + (k * 180) / n) * Math.PI) / 180;
      const raio = k % 2 ? r : R;
      d += (k ? "L" : "M") + (raio * Math.cos(a)).toFixed(1) + " " + (raio * Math.sin(a)).toFixed(1);
    }
    return `<path d="${d}Z"/>`;
  }

  function raios(n, r1, r2) {
    let d = "";
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n;
      d += `M${(r1 * Math.cos(a)).toFixed(1)} ${(r1 * Math.sin(a)).toFixed(1)}L${(r2 * Math.cos(a)).toFixed(1)} ${(r2 * Math.sin(a)).toFixed(1)}`;
    }
    return `<path d="${d}"/>`;
  }

  const INF = "M0 0C10 -16 34 -16 34 0C34 16 10 16 0 0C-10 -16 -34 -16 -34 0C-34 16 -10 16 0 0Z";

  // Glifos num quadro de -40..40, desenhados em traço (classe f = preenchido).
  const GLIFOS = [
    /* 0 O Louco */ `<path d="M-21 21A30 30 0 1 1 21 21"/><circle cy="34" r="4" class="f"/>`,
    /* 1 O Mago */ `<path d="${INF}" transform="translate(0 -24)"/><path d="M0 -10V36M-26 38H26"/>`,
    /* 2 A Sacerdotisa */ `<rect x="-36" y="-34" width="10" height="70"/><rect x="26" y="-34" width="10" height="70"/><path d="M8 -16A18 18 0 1 0 8 16A14 14 0 1 1 8 -16Z" class="f"/>`,
    /* 3 A Imperatriz */ `<circle cy="-12" r="20"/><path d="M0 8V38M-12 26H12"/>`,
    /* 4 O Imperador */ `<rect x="-28" y="-28" width="56" height="56"/><path d="M0 -28V28M-28 0H28"/>`,
    /* 5 O Hierofante */ `<path d="M0 -38V38M-10 -26H10M-16 -12H16M-22 2H22"/>`,
    /* 6 Os Enamorados */ `<circle cx="-12" r="22"/><circle cx="12" r="22"/>`,
    /* 7 A Carruagem */ `<rect x="-26" y="-32" width="52" height="40"/><circle cx="-18" cy="24" r="10"/><circle cx="18" cy="24" r="10"/><path d="M0 -22L4 -12L0 -2L-4 -12Z" class="f"/>`,
    /* 8 A Força */ `<path d="${INF}" transform="translate(0 -26) scale(.7)"/><circle cy="14" r="22"/>`,
    /* 9 O Eremita */ `<path d="M0 -34L29 -17V17L0 34L-29 17V-17Z"/><path d="M0 -18L15.6 9H-15.6ZM0 18L15.6 -9H-15.6Z"/>`,
    /* 10 A Roda da Fortuna */ `<circle r="32"/><circle r="8"/><path d="M0 -32V-8M0 8V32M-32 0H-8M8 0H32M-22.6 -22.6L-5.7 -5.7M5.7 5.7L22.6 22.6M22.6 -22.6L5.7 -5.7M-5.7 5.7L-22.6 22.6"/>`,
    /* 11 A Justiça */ `<path d="M0 -36V30M-20 30H20M-30 -22H30M-30 -22L-40 0H-20ZM30 -22L20 0H40Z"/>`,
    /* 12 O Enforcado */ `<path d="M-28 -32H28M0 -32V-12M-20 -12H20L0 24Z"/><circle cy="32" r="5" class="f"/>`,
    /* 13 A Morte */ `<path d="M-28 -32H28M-28 32H28M-20 -32L20 32M20 -32L-20 32"/>`,
    /* 14 A Temperança */ `<path d="M-38 -24A14 14 0 0 0 -10 -24ZM10 20A14 14 0 0 0 38 20Z"/><path d="M-20 -12C-20 10 24 -8 24 14"/>`,
    /* 15 O Diabo */ estrela(5, 36, 14, 90),
    /* 16 A Torre */ `<path d="M-14 38V-22H14V38M-18 -22V-32H-10V-27H-4V-32H4V-27H10V-32H18V-22"/><path d="M34 -38L22 -14H32L18 10"/>`,
    /* 17 A Estrela */ estrela(8, 36, 13, -90),
    /* 18 A Lua */ `<path d="M16 -27.7A32 32 0 1 0 16 27.7A27.8 27.8 0 1 1 16 -27.7Z" class="f"/>`,
    /* 19 O Sol */ `<circle r="15"/>${raios(12, 22, 36)}`,
    /* 20 O Julgamento */ `<path d="M-26 36V20H26V36M0 10V-36M-14 8L-28 -26M14 8L28 -26"/>`,
    /* 21 O Mundo */ `<ellipse rx="22" ry="34"/><path d="M0 -12L9 0L0 12L-9 0Z" class="f"/><circle cx="-34" cy="-34" r="4" class="f"/><circle cx="34" cy="-34" r="4" class="f"/><circle cx="-34" cy="34" r="4" class="f"/><circle cx="34" cy="34" r="4" class="f"/>`,
  ];

  const canto = (x, y) => `<path d="M${x} ${y - 3}L${x + 3} ${y}L${x} ${y + 3}L${x - 3} ${y}Z"/>`;

  // ponytail: id único por SVG, porque o mesmo padrão repetido numa seção oculta quebra no Chrome.
  let seq = 0;

  window.svgCarta = function (carta, orientacao) {
    const n = carta && Number.isInteger(carta.numero) ? carta.numero : -1;
    const id = "tx" + seq++;
    const nome = carta && carta.nome ? String(carta.nome).replace(/[<&"]/g, "") : "";
    return `<svg viewBox="0 0 120 180" role="img" aria-label="${nome}${orientacao === "invertida" ? " invertida" : ""}" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" class="sv-trama"/></pattern></defs>
<rect width="120" height="180" rx="6" class="sv-papel"/>
<rect width="120" height="180" rx="6" fill="url(#${id})"/>
<g class="sv-moldura"><rect x="4" y="4" width="112" height="172" rx="4" stroke-width="2"/><rect x="9" y="9" width="102" height="162" rx="2" stroke-width=".8"/>
<path d="M30 40H90M30 150H90" stroke-width=".8"/>${canto(9, 9)}${canto(111, 9)}${canto(9, 171)}${canto(111, 171)}${canto(60, 150)}</g>
<text x="60" y="32" text-anchor="middle" class="sv-num">${n >= 0 ? romano(n) : "?"}</text>
<g class="sv-glifo" transform="translate(60 96) scale(.82)">${GLIFOS[n] || '<circle r="20"/>'}</g>
</svg>`;
  };

  // Verso: composição com simetria de 180° (a carta gira), sem cores fixas (classes sv-verso-*).
  // ponytail: o desenho é um meio (T) copiado e girado 180°; sem ids, então não há conflito de defs.
  window.svgVerso = function () {
    const losango = (x, y, s) => `<path d="M${x} ${y - s}L${x + s * 0.6} ${y}L${x} ${y + s}L${x - s * 0.6} ${y}Z" class="sv-verso-estrela"/>`;
    const lua = `<path d="M7.2 -12.5A14.4 14.4 0 1 0 7.2 12.5A12.5 12.5 0 1 1 7.2 -12.5Z" transform="translate(60 66)" class="sv-verso-lua"/>`;
    const T = lua + [[30, 52], [90, 46], [60, 30], [24, 90]].map(([x, y]) => losango(x, y, 4)).join("");
    return `<svg viewBox="0 0 120 180" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<rect width="120" height="180" rx="6" class="sv-verso-fundo"/>
<g class="sv-verso-moldura" fill="none"><rect x="4" y="4" width="112" height="172" rx="4" stroke-width="2"/><rect x="9" y="9" width="102" height="162" rx="2" stroke-width=".8"/>${canto(9, 9)}${canto(111, 9)}${canto(9, 171)}${canto(111, 171)}</g>
<g>${T}<g transform="rotate(180 60 90)">${T}</g></g>
</svg>`;
  };
})();
