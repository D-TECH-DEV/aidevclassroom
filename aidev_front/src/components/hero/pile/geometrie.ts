/**
 * Le cadrage de la pile, partagé entre la scène 3D et les étiquettes HTML.
 *
 * Volontairement sans import de Three.js : les étiquettes se placent au
 * bon étage dès le rendu serveur, avant que la bibliothèque soit chargée.
 * La caméra est orthographique, donc la position d'une plaque à l'écran
 * se calcule exactement.
 */

export const PLAQUE = { largeur: 2.4, epaisseur: 0.07, profondeur: 1.7 };

/** Vue plongeante et de trois quarts, en radians. */
export const ELEVATION = (24 * Math.PI) / 180;
export const AZIMUT = (30 * Math.PI) / 180;

/** Écart vertical entre deux plaques, en unités de la scène. */
export const PAS = 1.02;

const LARGEUR_VUE = 3.45;

export function cadre(nombre: number) {
  const hauteurPlaque =
    (PLAQUE.largeur * Math.sin(AZIMUT) +
      PLAQUE.profondeur * Math.cos(AZIMUT)) *
    Math.sin(ELEVATION);
  const hauteur =
    (nombre - 1) * PAS * Math.cos(ELEVATION) + hauteurPlaque + 0.5;

  return { largeur: LARGEUR_VUE, hauteur };
}

/** Hauteur de la plaque `i` dans la scène — la première étape est en haut. */
export function etage(i: number, nombre: number) {
  return ((nombre - 1) / 2 - i) * PAS;
}

/** Position verticale de la plaque `i`, en % depuis le haut du cadre. */
export function hauteurEcran(i: number, nombre: number) {
  return (
    50 - ((etage(i, nombre) * Math.cos(ELEVATION)) / cadre(nombre).hauteur) * 100
  );
}
