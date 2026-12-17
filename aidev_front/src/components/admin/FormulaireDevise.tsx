"use client";

import { useActionState, useState } from "react";

import { sauveDeviseAction, type EtatContenu } from "@/app/admin/actions";

const INITIAL: EtatContenu = {};

const PRESETS = [
  { label: "FCFA (XOF)", currencyLabel: "FCFA", currencyCode: "XOF" },
  { label: "ECO (CEDEAO)", currencyLabel: "ECO", currencyCode: "ECO" },
] as const;

export function FormulaireDevise({
  deviseActuelle,
  codeActuel,
}: {
  deviseActuelle: string;
  codeActuel: string;
}) {
  const [etat, agir, enCours] = useActionState(sauveDeviseAction, INITIAL);
  const [currencyLabel, setCurrencyLabel] = useState(deviseActuelle);
  const [currencyCode, setCurrencyCode] = useState(codeActuel);

  return (
    <form
      action={agir}
      className="flex flex-col gap-3 rounded-card border border-fg/15 bg-surface px-5 py-4 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-small uppercase tracking-[0.15em] text-fg/60">
            Devise d&apos;affichage
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.currencyLabel}
              type="button"
              onClick={() => {
                setCurrencyLabel(p.currencyLabel);
                setCurrencyCode(p.currencyCode);
              }}
              className={`rounded-pill border px-2.5 py-0.5 font-mono text-[0.75rem] transition-colors ${
                currencyLabel === p.currencyLabel
                  ? "border-accent/60 bg-accent/15 text-accent"
                  : "border-fg/20 text-fg/60 hover:border-fg/40 hover:text-fg"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[0.75rem] text-fg/50">
              Symbole affiché (ex. FCFA, ECO)
            </span>
            <input
              type="text"
              name="currencyLabel"
              required
              maxLength={16}
              value={currencyLabel}
              onChange={(e) => setCurrencyLabel(e.target.value)}
              className="w-36 rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small text-fg outline-none focus-visible:border-accent/60"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-mono text-[0.75rem] text-fg/50">
              Code ISO (ex. XOF, ECO)
            </span>
            <input
              type="text"
              name="currencyCode"
              maxLength={10}
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
              className="w-28 rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small uppercase text-fg outline-none focus-visible:border-accent/60"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {etat.erreur ? (
          <span className="font-mono text-small text-red-400">
            {etat.erreur}
          </span>
        ) : null}
        {etat.succes ? (
          <span className="font-mono text-small text-accent">
            {etat.succes}
          </span>
        ) : null}
        <button
          type="submit"
          disabled={enCours}
          className="rounded-field border border-accent/60 bg-accent/15 px-4 py-2 font-mono text-small font-semibold text-accent transition-colors hover:bg-accent/25 disabled:opacity-50"
        >
          {enCours ? "Enregistrement…" : "Appliquer la devise"}
        </button>
      </div>
    </form>
  );
}
