/**
 * Ce qui est dessiné sur le dessus de chaque plaque, en canvas 2D.
 * Que des aplats et des traits : ni ombre, ni flou, ni halo.
 */

export const TOILE = { largeur: 960, hauteur: 680 };

type Dessin = (
  ctx: CanvasRenderingContext2D,
  couleur: string,
  progres: number,
) => void;

function boite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  rayon = 18,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, l, h, rayon);
}

function contour(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  rayon?: number,
) {
  boite(ctx, x, y, l, h, rayon);
  ctx.stroke();
}

function plein(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  l: number,
  h: number,
  alpha = 1,
  rayon?: number,
) {
  ctx.globalAlpha = alpha;
  boite(ctx, x, y, l, h, rayon);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** 1 — la maquette en fil de fer. */
const maquette: Dessin = (ctx) => {
  contour(ctx, 70, 70, 820, 90);
  plein(ctx, 100, 100, 130, 30, 1, 15);
  plein(ctx, 640, 108, 60, 14, 0.5, 7);
  plein(ctx, 720, 108, 60, 14, 0.5, 7);
  plein(ctx, 800, 108, 60, 14, 0.5, 7);

  contour(ctx, 70, 200, 460, 260);
  plein(ctx, 110, 250, 330, 40, 0.9);
  plein(ctx, 110, 310, 260, 40, 0.9);
  plein(ctx, 110, 390, 150, 40, 0.45, 20);

  // La zone image, barrée comme sur toute maquette.
  contour(ctx, 570, 200, 320, 260);
  ctx.beginPath();
  ctx.moveTo(570, 200);
  ctx.lineTo(890, 460);
  ctx.moveTo(890, 200);
  ctx.lineTo(570, 460);
  ctx.stroke();

  for (const x of [70, 353, 636]) contour(ctx, x, 500, 254, 110);
};

/** 2 — le code, qui s'écrit ligne après ligne. */
const code: Dessin = (ctx, couleur, progres) => {
  // [retrait, segments de longueurs]
  const lignes: [number, number[]][] = [
    [0, [110, 220]],
    [1, [90, 150, 130]],
    [2, [200, 180]],
    [2, [120, 90, 210]],
    [1, [60]],
    [1, [150, 260]],
    [0, [80]],
  ];
  const total = lignes.reduce(
    (s, [, seg]) => s + seg.reduce((a, b) => a + b, 0),
    0,
  );
  let reste = total * progres;
  let curseur: [number, number] = [150, 90];

  lignes.forEach(([retrait, segments], n) => {
    const y = 90 + n * 76;
    plein(ctx, 70, y + 6, 34, 16, 0.35, 8);
    let x = 150 + retrait * 70;
    segments.forEach((longueur, k) => {
      const visible = Math.min(longueur, Math.max(0, reste));
      reste -= longueur;
      if (visible <= 0) return;
      ctx.fillStyle = k === 0 ? couleur : "#ffffff";
      plein(ctx, x, y, visible, 28, k === 0 ? 1 : 0.55, 14);
      curseur = [x + visible + 12, y - 8];
      x += longueur + 28;
    });
  });

  ctx.fillStyle = couleur;
  plein(ctx, curseur[0], curseur[1], 16, 44, 1, 4);
};

/** 3 — le tableau de bord et la discussion avec le chatbot. */
const admin: Dessin = (ctx, couleur) => {
  contour(ctx, 70, 70, 190, 540);
  [120, 190, 260, 330].forEach((y, i) =>
    plein(ctx, 105, y, 120, 24, i === 0 ? 1 : 0.35, 12),
  );

  for (const x of [300, 500]) {
    contour(ctx, x, 70, 170, 130);
    plein(ctx, x + 30, 110, 100, 46, 0.8);
  }
  contour(ctx, 300, 240, 370, 370);
  [120, 200, 160, 280].forEach((h, i) =>
    plein(ctx, 340 + i * 80, 570 - h, 48, h, 0.35 + i * 0.2, 10),
  );

  contour(ctx, 710, 240, 180, 370);
  plein(ctx, 730, 270, 110, 70, 0.3, 26);
  plein(ctx, 760, 365, 110, 70, 1, 26);
  plein(ctx, 730, 460, 110, 70, 0.3, 26);
  ctx.fillStyle = "#010101";
  for (const x of [790, 815, 840]) {
    ctx.beginPath();
    ctx.arc(x, 400, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = couleur;
};

/** 4 — le site fini, dans un navigateur, en ligne. */
const enLigne: Dessin = (ctx) => {
  contour(ctx, 60, 60, 840, 560, 30);
  ctx.beginPath();
  ctx.moveTo(60, 150);
  ctx.lineTo(900, 150);
  ctx.stroke();
  for (const x of [105, 145, 185]) {
    ctx.beginPath();
    ctx.arc(x, 105, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  plein(ctx, 250, 85, 450, 40, 0.3, 20);

  ctx.beginPath();
  ctx.arc(180, 260, 56, 0, Math.PI * 2);
  ctx.fill();
  plein(ctx, 270, 225, 290, 34, 1, 17);
  plein(ctx, 270, 280, 200, 22, 0.4, 11);

  plein(ctx, 110, 370, 235, 190, 0.85);
  plein(ctx, 362, 370, 235, 190, 0.55);
  plein(ctx, 615, 370, 235, 190, 0.3);

  // La pastille « en ligne » : une coche.
  plein(ctx, 690, 215, 160, 90, 1, 45);
  ctx.strokeStyle = "#010101";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(735, 260);
  ctx.lineTo(760, 283);
  ctx.lineTo(808, 237);
  ctx.stroke();
};

const DESSINS = [maquette, code, admin, enLigne];

/** Vrai si le dessin de cette plaque change avec `progres`. */
export const estAnime = (i: number) => DESSINS[i % DESSINS.length] === code;

export function dessiner(
  ctx: CanvasRenderingContext2D,
  i: number,
  couleur: string,
  progres: number,
  actif: boolean,
) {
  const { largeur, hauteur } = TOILE;
  ctx.clearRect(0, 0, largeur, hauteur);

  // La plaque allumée : un aplat léger de l'accent, pas une lueur.
  ctx.fillStyle = couleur;
  if (actif) {
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, 0, largeur, hauteur);
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = couleur;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeRect(4, 4, largeur - 8, hauteur - 8);

  ctx.lineWidth = 5;
  DESSINS[i % DESSINS.length](ctx, couleur, progres);
}
