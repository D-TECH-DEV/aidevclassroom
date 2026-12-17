"use client";

import type { Sprint } from "@/lib/admin/types";

export const CHAMP_CLS =
  "w-full rounded-field border border-fg/20 bg-bg px-3.5 py-2.5 text-small " +
  "text-fg placeholder:text-fg/35 outline-none transition-colors " +
  "focus-visible:border-accent/60";

export const ETIQUETTE_CLS =
  "font-mono text-small uppercase tracking-[0.15em] text-fg/55";

export function slugifie(valeur: string): string {
  return valeur
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 190);
}

export function EtapeIdentite({
  edition,
  nom,
  setNom,
  slug,
  setSlug,
  slugTouche,
  setSlugTouche,
  description,
  setDescription,
  debut,
  setDebut,
  fin,
  setFin,
  capacite,
  setCapacite,
}: {
  edition: boolean;
  nom: string;
  setNom: (v: string) => void;
  slug: string;
  setSlug: (v: string) => void;
  slugTouche: boolean;
  setSlugTouche: (v: boolean) => void;
  description: string;
  setDescription: (v: string) => void;
  debut: string;
  setDebut: (v: string) => void;
  fin: string;
  setFin: (v: string) => void;
  capacite: string;
  setCapacite: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={ETIQUETTE_CLS}>Nom du sprint</span>
          <input
            type="text"
            required
            maxLength={150}
            value={nom}
            placeholder="Sprint #2 — Yamoussoukro"
            onChange={(e) => {
              const v = e.target.value;
              setNom(v);
              if (!edition && !slugTouche) setSlug(slugifie(v));
            }}
            className={CHAMP_CLS}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={ETIQUETTE_CLS}>
            Slug {edition ? "(verrouillé)" : "(auto)"}
          </span>
          <input
            type="text"
            required={!edition}
            disabled={edition}
            maxLength={190}
            value={slug}
            onChange={(e) => {
              setSlugTouche(true);
              setSlug(e.target.value);
            }}
            placeholder="sprint-2-yamoussoukro"
            className={`${CHAMP_CLS} font-mono ${
              edition ? "opacity-55 cursor-not-allowed" : ""
            }`}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className={ETIQUETTE_CLS}>Description (optionnel)</span>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Une journée intensive pour livrer un vrai produit web avec l'IA."
          className={`${CHAMP_CLS} resize-y`}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={ETIQUETTE_CLS}>Date de début</span>
          <input
            type="datetime-local"
            required
            value={debut}
            onChange={(e) => setDebut(e.target.value)}
            className={`${CHAMP_CLS} font-mono`}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={ETIQUETTE_CLS}>Date de fin</span>
          <input
            type="datetime-local"
            required
            value={fin}
            onChange={(e) => setFin(e.target.value)}
            className={`${CHAMP_CLS} font-mono`}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 sm:max-w-[16rem]">
        <span className={ETIQUETTE_CLS}>Capacité maximale (places)</span>
        <input
          type="number"
          min={1}
          step={1}
          value={capacite}
          onChange={(e) => setCapacite(e.target.value)}
          placeholder="Illimitée si vide"
          className={`${CHAMP_CLS} font-mono`}
        />
      </label>
    </div>
  );
}

export type OffreBrouillon = {
  id?: number;
  code?: string;
  label: string;
  description: string;
  seatsCount: string;
  priceXof: string;
  minimumPaymentXof: string;
  isActive: boolean;
};

export function offresInitialesDepuisSprint(sprint?: Sprint | null): OffreBrouillon[] {
  if (sprint?.offers && sprint.offers.length > 0) {
    return sprint.offers.map((o) => ({
      id: o.id,
      code: o.code,
      label: o.label,
      description: o.description ?? "",
      seatsCount: String(o.seatsCount),
      priceXof: String(o.priceXof),
      minimumPaymentXof: String(o.minimumPaymentXof),
      isActive: o.isActive !== false,
    }));
  }
  if (sprint) {
    const base: OffreBrouillon[] = [
      {
        code: "solo",
        label: "Solo",
        description: "",
        seatsCount: "1",
        priceXof: String(sprint.priceXof),
        minimumPaymentXof: String(sprint.minimumPaymentXof),
        isActive: true,
      },
    ];
    if (sprint.duoPriceXof != null) {
      base.push({
        code: "duo",
        label: "Duo",
        description: "",
        seatsCount: "2",
        priceXof: String(sprint.duoPriceXof),
        minimumPaymentXof: String(
          sprint.duoMinimumPaymentXof ?? sprint.minimumPaymentXof,
        ),
        isActive: true,
      });
    }
    return base;
  }
  return [
    {
      label: "Solo",
      description: "",
      seatsCount: "1",
      priceXof: "",
      minimumPaymentXof: "",
      isActive: true,
    },
  ];
}

export function EtapeTarifs({
  offres,
  setOffres,
}: {
  offres: OffreBrouillon[];
  setOffres: (v: OffreBrouillon[]) => void;
}) {
  function majOffre(index: number, patch: Partial<OffreBrouillon>) {
    setOffres(
      offres.map((o, i) => (i === index ? { ...o, ...patch } : o)),
    );
  }

  function ajouterOffre() {
    setOffres([
      ...offres,
      {
        label: "",
        description: "",
        seatsCount: "1",
        priceXof: "",
        minimumPaymentXof: "",
        isActive: true,
      },
    ]);
  }

  function supprimerOffre(index: number) {
    if (offres.length <= 1) return;
    setOffres(offres.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-small text-fg/65">
          Créez librement les offres de ce sprint (Solo, Duo, Étudiant, VIP, Groupe...).
        </p>
        <button
          type="button"
          onClick={ajouterOffre}
          className="rounded-field border border-accent/50 bg-accent/10 px-3.5 py-1.5 font-mono text-small font-semibold text-accent transition-colors hover:bg-accent/20"
        >
          + Ajouter une offre
        </button>
      </div>

      {offres.map((offre, index) => {
        const p = Number(offre.priceXof);
        const m = Number(offre.minimumPaymentXof);
        const ratio =
          Number.isFinite(p) && p > 0 && Number.isFinite(m) && m > 0
            ? Math.round((m / p) * 100)
            : null;

        return (
          <div
            key={offre.id ?? offre.code ?? `offre-${index}`}
            className={`rounded-field border p-4 ${
              offre.isActive
                ? "border-fg/15 bg-bg/50"
                : "border-fg/10 bg-bg/25 opacity-65"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`${ETIQUETTE_CLS} text-accent`}>
                Offre #{index + 1}
              </span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 font-mono text-small text-fg/75">
                  <input
                    type="checkbox"
                    checked={offre.isActive}
                    onChange={(e) =>
                      majOffre(index, { isActive: e.target.checked })
                    }
                    className="size-4 accent-[#2ee66b]"
                  />
                  <span>Active</span>
                </label>
                {offres.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => supprimerOffre(index)}
                    className="font-mono text-small text-red-400 underline underline-offset-4 hover:text-red-300"
                  >
                    Supprimer
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className={ETIQUETTE_CLS}>Nom de l&apos;offre</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={offre.label}
                  onChange={(e) => majOffre(index, { label: e.target.value })}
                  placeholder="Ex. Solo, Duo, Étudiant, VIP"
                  className={CHAMP_CLS}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETTE_CLS}>Places incluses</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={20}
                  step={1}
                  value={offre.seatsCount}
                  onChange={(e) =>
                    majOffre(index, { seatsCount: e.target.value })
                  }
                  className={`${CHAMP_CLS} font-mono`}
                />
              </label>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETTE_CLS}>Prix total (FCFA)</span>
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={offre.priceXof}
                  onChange={(e) =>
                    majOffre(index, { priceXof: e.target.value })
                  }
                  placeholder="50000"
                  className={`${CHAMP_CLS} font-mono`}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className={ETIQUETTE_CLS}>Versement minimum (FCFA)</span>
                <input
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={offre.minimumPaymentXof}
                  onChange={(e) =>
                    majOffre(index, { minimumPaymentXof: e.target.value })
                  }
                  placeholder="5000"
                  className={`${CHAMP_CLS} font-mono`}
                />
              </label>
            </div>

            <label className="mt-3 flex flex-col gap-1.5">
              <span className={ETIQUETTE_CLS}>
                Description courte (optionnel)
              </span>
              <input
                type="text"
                maxLength={200}
                value={offre.description}
                onChange={(e) =>
                  majOffre(index, { description: e.target.value })
                }
                placeholder="Ex. 1 place + support + accès communauté"
                className={CHAMP_CLS}
              />
            </label>

            {ratio !== null ? (
              <p className="mt-2 font-mono text-small text-fg/55">
                Acompte minimum calculé :{" "}
                <span className="text-accent">{ratio} %</span> du tarif.
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
