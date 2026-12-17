"use client";

import { useEffect, useRef, useState } from "react";
import { GLYPHES, ModulesProgramme } from "../ModulesProgramme";
import { cadre, hauteurEcran } from "./geometrie";
import type { Pile } from "./scene";

/**
 * Le parcours en 3D : « ton site se construit, couche par couche ».
 *
 review/verification-modif-malik
 * Une plaque par étape, la première en haut (lecture 1 → n de haut en bas).
 * Les titres restent du vrai texte, posés à la hauteur de leur plaque.

 * Une plaque par étape, la première en haut : on lit 1 → n de haut en
 * bas. Les titres restent du vrai texte, à la hauteur de leur plaque.
develop
 *
 * Visible à partir de `xl`, comme la liste qu'elle remplace. Three.js
 * n'est chargé qu'à cette largeur. Sans WebGL, la liste revient.
 */
export function PileParcours({ modules }: { modules: string[] }) {
  const hote = useRef<HTMLDivElement>(null);
  const pile = useRef<Pile | null>(null);
  const courant = useRef<number | null>(null);
  const [actif, setActif] = useState<number | null>(null);
  const [echec, setEchec] = useState(false);
  const nombre = modules.length;

  useEffect(() => {
    if (nombre === 0) return;
    const grand = window.matchMedia("(min-width: 80rem)");
    let annule = false;
    let demande = false;

    const monter = () => {
      if (!grand.matches || demande) return;
      demande = true;
      import("./scene")
        .then(({ creerPile }) => {
          if (annule || !hote.current) return;
          pile.current = creerPile(hote.current, nombre, setActif);
          pile.current.activer(courant.current);
        })
        .catch(() => {
          if (!annule) setEchec(true);
        });
    };

    monter();
    grand.addEventListener("change", monter);
    return () => {
      annule = true;
      grand.removeEventListener("change", monter);
      pile.current?.detruire();
      pile.current = null;
    };
  }, [nombre]);

  useEffect(() => {
    courant.current = actif;
    pile.current?.activer(actif);
  }, [actif]);

  if (nombre === 0) return null;
  if (echec) return <ModulesProgramme modules={modules} />;

  const { largeur, hauteur } = cadre(nombre);
  // Le cadre suit la largeur, sans jamais dépasser la hauteur de l'écran.
  const part = 0.62;
  const ratio = largeur / hauteur / part;

  return (
    <div
      className="relative hidden shrink-0 xl:block"
      style={{
        width: `min(clamp(30rem, 39vw, 48rem), 66svh * ${ratio.toFixed(3)})`,
        aspectRatio: ratio,
      }}
    >
      <div
        ref={hote}
        className="absolute inset-y-0 left-0"
        style={{ width: `${part * 100}%` }}
      />

      <ol
        className="absolute inset-y-0 right-0"
        style={{ width: `${(1 - part) * 100}%` }}
      >
        {modules.map((titre, i) => {
          const allume = actif === i;
          return (
            <li
              key={`${titre}-${i}`}
              className="absolute inset-x-0 -translate-y-1/2"
              style={{ top: `${hauteurEcran(i, nombre)}%` }}
            >
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-3 text-left"
                onMouseEnter={() => setActif(i)}
                onMouseLeave={() => setActif(null)}
                onFocus={() => setActif(i)}
                onBlur={() => setActif(null)}
                onClick={() => setActif(i)}
              >
                <span
                  className={`grid size-[2.125rem] shrink-0 place-items-center
                              rounded-pill border border-accent font-mono
                              text-small font-bold transition-colors
                              duration-200 ease-out-strong ${
                                allume
                                  ? "bg-accent text-on-accent"
                                  : "bg-bg text-accent"
                              }`}
                >
                  {i + 1}
                </span>
                <span className="text-accent">
                  {GLYPHES[i % GLYPHES.length]}
                </span>
                <span
                  className={`min-w-0 text-body font-semibold leading-tight
                              transition-colors duration-200 ease-out-strong ${
                                allume ? "text-fg" : "text-fg/80"
                              }`}
                >
                  {titre}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
