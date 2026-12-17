"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  approuverPaiementAction,
  rejeterPaiementAction,
} from "@/app/admin/actions";

export function ActionsValidationPaiement({ id }: { id: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [modeRejet, setModeRejet] = useState(false);
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  function approuver() {
    setErreur(null);
    startTransition(async () => {
      const res = await approuverPaiementAction(id);
      if (res.erreur) {
        setErreur(res.erreur);
        return;
      }
      router.refresh();
    });
  }

  function rejeter() {
    setErreur(null);
    startTransition(async () => {
      const res = await rejeterPaiementAction(id, motif.trim() || undefined);
      if (res.erreur) {
        setErreur(res.erreur);
        return;
      }
      setModeRejet(false);
      router.refresh();
    });
  }

  if (modeRejet) {
    return (
      <div className="flex flex-col gap-1.5">
        <input
          type="text"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          placeholder="Motif du rejet (optionnel)"
          disabled={pending}
          className="w-48 rounded-field border border-fg/20 bg-bg px-2.5 py-1 font-mono text-small text-fg placeholder:text-fg/35 outline-none focus:border-accent"
        />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pending}
            onClick={rejeter}
            className="rounded-field border border-red-500/40 bg-red-500/15 px-2.5 py-1 font-mono text-[0.75rem] font-semibold text-red-300 transition-colors hover:bg-red-500/25 disabled:opacity-50"
          >
            {pending ? "..." : "Confirmer rejet"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setModeRejet(false);
              setErreur(null);
            }}
            className="rounded-field border border-fg/15 px-2 py-1 font-mono text-[0.75rem] text-fg/65 hover:text-fg"
          >
            Annuler
          </button>
        </div>
        {erreur ? <p className="text-[0.75rem] text-red-400">{erreur}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={pending}
          onClick={approuver}
          className="rounded-field border border-accent/50 bg-accent/15 px-2.5 py-1 font-mono text-[0.75rem] font-semibold text-accent transition-colors hover:bg-accent/25 disabled:opacity-50"
        >
          {pending ? "..." : "Valider"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setModeRejet(true)}
          className="rounded-field border border-red-500/35 bg-red-500/10 px-2.5 py-1 font-mono text-[0.75rem] text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-50"
        >
          Rejeter
        </button>
      </div>
      {erreur ? <p className="text-[0.75rem] text-red-400">{erreur}</p> : null}
    </div>
  );
}
