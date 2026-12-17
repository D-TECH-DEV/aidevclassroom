import * as THREE from "three";
import { TOILE, dessiner, estAnime } from "./dessins";
import { AZIMUT, ELEVATION, PLAQUE, cadre, etage } from "./geometrie";

export type Pile = {
  activer: (i: number | null) => void;
  detruire: () => void;
};

const VERT = "#2ee66b";
/** Les arrêts du dégradé signature, parcourus de la 1re étape à la dernière. */
const DEGRADE = [VERT, "#1a9bba", "#0b63f6"];

const DELAI = 0.2; // entre deux poses, en secondes
const POSE = 0.6;

const sortie = (t: number) => 1 - Math.pow(1 - t, 4);
const borne = (t: number) => Math.min(1, Math.max(0, t));

function teinte(i: number, nombre: number) {
  const t = nombre > 1 ? (i / (nombre - 1)) * (DEGRADE.length - 1) : 0;
  const k = Math.min(DEGRADE.length - 2, Math.floor(t));
  return `#${new THREE.Color(DEGRADE[k])
    .lerp(new THREE.Color(DEGRADE[k + 1]), t - k)
    .getHexString()}`;
}

export function creerPile(
  hote: HTMLElement,
  nombre: number,
  surSurvol: (i: number | null) => void,
): Pile {
  // Lève une erreur si WebGL est indisponible : l'appelant revient à la liste.
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const toile = rendu.domElement;
  toile.setAttribute("aria-hidden", "true");
  toile.style.cssText = "display:block;width:100%;height:100%";
  hote.appendChild(toile);

  const scene = new THREE.Scene();
  const { largeur, hauteur } = cadre(nombre);
  const camera = new THREE.OrthographicCamera(
    -largeur / 2,
    largeur / 2,
    hauteur / 2,
    -hauteur / 2,
    0.1,
    100,
  );
  camera.position.set(
    Math.sin(AZIMUT) * Math.cos(ELEVATION),
    Math.sin(ELEVATION),
    Math.cos(AZIMUT) * Math.cos(ELEVATION),
  );
  camera.position.multiplyScalar(20);
  camera.lookAt(0, 0, 0);

  const groupe = new THREE.Group();
  scene.add(groupe);

  // « Vers la gauche de l'écran », exprimé dans le repère de la scène.
  const gauche = new THREE.Vector3(-Math.cos(AZIMUT), 0, Math.sin(AZIMUT));

  const socle = new THREE.BoxGeometry(
    PLAQUE.largeur,
    PLAQUE.epaisseur,
    PLAQUE.profondeur,
  );
  const aretes = new THREE.EdgesGeometry(socle);
  const dessus = new THREE.PlaneGeometry(PLAQUE.largeur, PLAQUE.profondeur);

  const plaques = Array.from({ length: nombre }, (_, i) => {
    const couleur = teinte(i, nombre);

    const image = document.createElement("canvas");
    image.width = TOILE.largeur;
    image.height = TOILE.hauteur;
    const ctx = image.getContext("2d")!;
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = rendu.capabilities.getMaxAnisotropy();

    const fond = new THREE.MeshBasicMaterial({
      color: "#010f06",
      transparent: true,
    });
    const trait = new THREE.LineBasicMaterial({
      color: couleur,
      transparent: true,
    });
    const motif = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });

    const bloc = new THREE.Mesh(socle, fond);
    bloc.userData.etape = i;
    const face = new THREE.Mesh(dessus, motif);
    face.rotation.x = -Math.PI / 2;
    face.position.y = PLAQUE.epaisseur / 2 + 0.002;

    const plaque = new THREE.Group();
    plaque.add(bloc, new THREE.LineSegments(aretes, trait), face);
    groupe.add(plaque);

    return {
      plaque,
      bloc,
      ctx,
      texture,
      couleur,
      materiaux: [fond, trait, motif],
      sorti: 0,
      etat: "",
      allumeeDepuis: 0,
    };
  });

  const calme = window.matchMedia("(prefers-reduced-motion: reduce)");
  const souris = window.matchMedia("(hover: hover) and (pointer: fine)");

  let actif: number | null = null;
  const inclinaison = { x: 0, y: 0 };
  const depart = performance.now() / 1000;
  let avant = depart;

  function image() {
    const maintenant = performance.now() / 1000;
    const dt = Math.min(0.1, maintenant - avant);
    avant = maintenant;
    const age = maintenant - depart;
    const fige = calme.matches;
    // Lissage exponentiel : environ 200 ms pour arriver.
    const lissage = fige ? 1 : 1 - Math.exp(-dt * 16);

    plaques.forEach((p, i) => {
      const pose = fige ? 1 : sortie(borne((age - i * DELAI) / POSE));
      const allumee = actif === i;
      p.sorti += ((allumee && !fige ? 1 : 0) - p.sorti) * lissage;

      const flotte = fige ? 0 : Math.sin(age * 1.1 - i * 0.7) * 0.025;
      p.plaque.position
        .copy(gauche)
        .multiplyScalar(p.sorti * 0.28);
      p.plaque.position.y = etage(i, nombre) + (1 - pose) * 0.6 + flotte;
      for (const m of p.materiaux) m.opacity = pose;

      // Le code s'écrit à la pose, puis recommence quand on l'allume.
      const debut = p.allumeeDepuis || depart + i * DELAI + POSE;
      const progres =
        fige || !estAnime(i) ? 1 : borne((maintenant - debut) / 1.4);
      const etat = `${allumee}-${Math.round(progres * 60)}`;
      if (etat !== p.etat) {
        p.etat = etat;
        dessiner(p.ctx, i, allumee ? VERT : p.couleur, progres, allumee);
        p.texture.needsUpdate = true;
      }
    });

    groupe.rotation.y += (inclinaison.y - groupe.rotation.y) * lissage * 0.35;
    groupe.rotation.x += (inclinaison.x - groupe.rotation.x) * lissage * 0.35;

    rendu.render(scene, camera);
  }

  /* ── Souris et toucher ─────────────────────────────────────────── */
  const rayon = new THREE.Raycaster();
  const point = new THREE.Vector2();

  function viser(e: PointerEvent) {
    const r = toile.getBoundingClientRect();
    point.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    rayon.setFromCamera(point, camera);
    const touche = rayon.intersectObjects(plaques.map((p) => p.bloc))[0];
    return touche ? (touche.object.userData.etape as number) : null;
  }

  const survoler = (e: PointerEvent) => {
    if (e.pointerType === "mouse") surSurvol(viser(e));
  };
  const appuyer = (e: PointerEvent) => surSurvol(viser(e));
  const quitter = (e: PointerEvent) => {
    if (e.pointerType === "mouse") surSurvol(null);
  };
  const incliner = (e: PointerEvent) => {
    if (!souris.matches || calme.matches) return;
    const max = THREE.MathUtils.degToRad(6);
    inclinaison.y = (e.clientX / window.innerWidth - 0.5) * 2 * max;
    inclinaison.x = (e.clientY / window.innerHeight - 0.5) * max;
  };

  toile.addEventListener("pointermove", survoler);
  toile.addEventListener("pointerdown", appuyer);
  toile.addEventListener("pointerleave", quitter);
  window.addEventListener("pointermove", incliner, { passive: true });

  /* ── Taille, et arrêt hors champ ───────────────────────────────── */
  const taille = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = hote;
    if (!clientWidth || !clientHeight) return;
    rendu.setSize(clientWidth, clientHeight, false);
    image();
  });
  taille.observe(hote);

  const champ = new IntersectionObserver(([entree]) => {
    avant = performance.now() / 1000;
    rendu.setAnimationLoop(entree.isIntersecting ? image : null);
  });
  champ.observe(hote);

  return {
    activer(i) {
      if (i === actif) return;
      actif = i;
      plaques.forEach((p, k) => {
        if (k === i) p.allumeeDepuis = performance.now() / 1000;
      });
    },
    detruire() {
      rendu.setAnimationLoop(null);
      taille.disconnect();
      champ.disconnect();
      toile.removeEventListener("pointermove", survoler);
      toile.removeEventListener("pointerdown", appuyer);
      toile.removeEventListener("pointerleave", quitter);
      window.removeEventListener("pointermove", incliner);
      for (const p of plaques) {
        p.texture.dispose();
        p.materiaux.forEach((m) => m.dispose());
      }
      socle.dispose();
      aretes.dispose();
      dessus.dispose();
      rendu.dispose();
      toile.remove();
    },
  };
}
