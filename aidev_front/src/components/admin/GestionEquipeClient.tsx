"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  creerUtilisateurAction,
  modifierUtilisateurAction,
} from "@/app/admin/actions";
import {
  montant,
  type Administrateur,
  type Sprint,
} from "@/lib/admin/types";

type FormState = {
  id?: number;
  name: string;
  email: string;
  password: string;
  role: "AGENT" | "ADMIN";
  isActive: boolean;
  allSprintsAccess: boolean;
  sprintIds: number[];
  canCreateEnrollments: boolean;
  canSearchEnrollments: boolean;
  canViewSprintEnrollments: boolean;
  canCollectCash: boolean;
  canCollectMobileMoney: boolean;
  canCollectPaystack: boolean;
};

const FORM_VIDE: FormState = {
  name: "",
  email: "",
  password: "",
  role: "AGENT",
  isActive: true,
  allSprintsAccess: false,
  sprintIds: [],
  canCreateEnrollments: true,
  canSearchEnrollments: true,
  canViewSprintEnrollments: false,
  canCollectCash: true,
  canCollectMobileMoney: true,
  canCollectPaystack: true,
};

export function GestionEquipeClient({
  utilisateurs,
  sprints,
  devise,
  monId,
  initialConfigId,
}: {
  utilisateurs: Administrateur[];
  sprints: Sprint[];
  devise: string;
  monId: number;
  initialConfigId?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const agentsUniquement = utilisateurs.filter((u) => u.role === "AGENT");
  const initialAgent = initialConfigId
    ? agentsUniquement.find((u) => u.id === initialConfigId)
    : undefined;

  const [modaleOuverte, setModaleOuverte] = useState(Boolean(initialAgent));
  const [form, setForm] = useState<FormState>(() =>
    initialAgent
      ? {
          id: initialAgent.id,
          name: initialAgent.name,
          email: initialAgent.email,
          password: "",
          role: "AGENT",
          isActive: initialAgent.isActive,
          allSprintsAccess: Boolean(initialAgent.allSprintsAccess),
          sprintIds:
            initialAgent.allowedSprintIds ??
            (initialAgent.sprints ?? []).map((s) => s.id),
          canCreateEnrollments: initialAgent.canCreateEnrollments ?? true,
          canSearchEnrollments: initialAgent.canSearchEnrollments ?? false,
          canViewSprintEnrollments:
            initialAgent.canViewSprintEnrollments ?? false,
          canCollectCash: initialAgent.canCollectCash ?? true,
          canCollectMobileMoney: initialAgent.canCollectMobileMoney ?? true,
          canCollectPaystack: initialAgent.canCollectPaystack ?? true,
        }
      : FORM_VIDE,
  );
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  function ouvrirCreation() {
    setForm(FORM_VIDE);
    setErreur(null);
    setModaleOuverte(true);
  }

  function ouvrirEdition(u: Administrateur) {
    setForm({
      id: u.id,
      name: u.name,
      email: u.email,
      password: "",
      role: u.role === "ADMIN" ? "ADMIN" : "AGENT",
      isActive: u.isActive,
      allSprintsAccess: Boolean(u.allSprintsAccess),
      sprintIds: u.allowedSprintIds ?? (u.sprints ?? []).map((s) => s.id),
      canCreateEnrollments: u.canCreateEnrollments ?? true,
      canSearchEnrollments: u.canSearchEnrollments ?? false,
      canViewSprintEnrollments: u.canViewSprintEnrollments ?? false,
      canCollectCash: u.canCollectCash ?? true,
      canCollectMobileMoney: u.canCollectMobileMoney ?? true,
      canCollectPaystack: u.canCollectPaystack ?? true,
    });
    setErreur(null);
    setModaleOuverte(true);
  }

  function toggleSprint(sprintId: number) {
    setForm((prev) => ({
      ...prev,
      sprintIds: prev.sprintIds.includes(sprintId)
        ? prev.sprintIds.filter((id) => id !== sprintId)
        : [...prev.sprintIds, sprintId],
    }));
  }

  function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setSucces(null);

    if (!form.name.trim() || !form.email.trim()) {
      setErreur("Le nom et l'e-mail sont obligatoires.");
      return;
    }
    if (!form.id && form.password.length < 12) {
      setErreur("Le mot de passe doit contenir au moins 12 caractères.");
      return;
    }
    if (
      form.role === "AGENT" &&
      !form.allSprintsAccess &&
      form.sprintIds.length === 0
    ) {
      setErreur(
        "Sélectionnez au moins une formation ou cochez « Toutes les formations ».",
      );
      return;
    }

    startTransition(async () => {
      const res = form.id
        ? await modifierUtilisateurAction(form.id, {
            name: form.name.trim(),
            email: form.email.trim(),
            role: form.role,
            isActive: form.isActive,
            allSprintsAccess:
              form.role === "ADMIN" ? true : form.allSprintsAccess,
            sprintIds:
              form.role === "ADMIN" || form.allSprintsAccess
                ? []
                : form.sprintIds,
            canCreateEnrollments: form.canCreateEnrollments,
            canSearchEnrollments: form.canSearchEnrollments,
            canViewSprintEnrollments: form.canViewSprintEnrollments,
            canCollectCash: form.canCollectCash,
            canCollectMobileMoney: form.canCollectMobileMoney,
            canCollectPaystack: form.canCollectPaystack,
          })
        : await creerUtilisateurAction({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
            role: form.role,
            allSprintsAccess:
              form.role === "ADMIN" ? true : form.allSprintsAccess,
            sprintIds:
              form.role === "ADMIN" || form.allSprintsAccess
                ? []
                : form.sprintIds,
            canCreateEnrollments: form.canCreateEnrollments,
            canSearchEnrollments: form.canSearchEnrollments,
            canViewSprintEnrollments: form.canViewSprintEnrollments,
            canCollectCash: form.canCollectCash,
            canCollectMobileMoney: form.canCollectMobileMoney,
            canCollectPaystack: form.canCollectPaystack,
          });

      if (res.erreur) {
        setErreur(res.erreur);
        return;
      }
      setModaleOuverte(false);
      setSucces(res.succes ?? "Enregistré.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {succes ? (
          <p className="rounded-field border border-accent/40 bg-accent/10 px-3 py-1.5 font-mono text-small text-accent">
            {succes}
          </p>
        ) : (
          <div />
        )}
        <button
          type="button"
          onClick={ouvrirCreation}
          className="rounded-pill border border-accent/50 bg-accent/15 px-4 py-2 font-mono text-small font-semibold text-accent transition-colors hover:bg-accent/25"
        >
          + Ajouter un agent
        </button>
      </div>

      <div className="overflow-x-auto rounded-card border border-fg/15 bg-surface">
        <table className="w-full min-w-[54rem] border-collapse text-left">
          <thead>
            <tr className="border-b border-fg/10 font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
              <th className="px-4 py-3">Agent</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Formations autorisées</th>
              <th className="px-4 py-3">Droits guichet</th>
              <th className="px-4 py-3">Encaissements</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-fg/10 text-small">
            {agentsUniquement.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center font-mono text-small text-fg/50"
                >
                  Aucun agent d&apos;encaissement configuré pour l&apos;instant.
                </td>
              </tr>
            ) : (
              agentsUniquement.map((u) => {
                const stats = u.collectionStats;
                return (
                  <tr
                    key={u.id}
                    onClick={() => router.push(`/admin/equipe/${u.id}`)}
                    className="cursor-pointer transition-colors hover:bg-fg/[0.04]"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-fg">{u.name}</div>
                      <div className="font-mono text-[0.78rem] text-fg/55">
                        {u.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-pill border px-2.5 py-0.5 font-mono text-[0.72rem] ${
                          u.isActive
                            ? "border-accent/40 bg-accent/10 text-accent"
                            : "border-red-500/35 bg-red-500/10 text-red-300"
                        }`}
                      >
                        {u.isActive ? "Actif" : "Désactivé"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-fg/80">
                      {u.allSprintsAccess ? (
                        <span className="font-mono text-[0.78rem] text-accent">
                          Toutes les formations
                        </span>
                      ) : u.sprints && u.sprints.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.sprints.map((s) => (
                            <span
                              key={s.id}
                              className="rounded-field border border-fg/15 bg-bg px-2 py-0.5 text-[0.75rem]"
                            >
                              {s.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="font-mono text-[0.75rem] text-fg/45">
                          Aucune formation
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[0.74rem] text-fg/70">
                      <div className="space-y-0.5">
                        <div>
                          Inscriptions :{" "}
                          {[
                            u.canCreateEnrollments ? "Créer" : null,
                            u.canSearchEnrollments ? "Rechercher" : null,
                            u.canViewSprintEnrollments ? "Liste" : null,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Aucun"}
                        </div>
                        <div>
                          Encaissement :{" "}
                          {[
                            u.canCollectCash ? "Espèces" : null,
                            u.canCollectMobileMoney ? "MoMo" : null,
                            u.canCollectPaystack ? "Paystack" : null,
                          ]
                            .filter(Boolean)
                            .join(", ") || "Aucun"}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[0.78rem]">
                      {stats &&
                      (stats.totalCollectedXof > 0 || stats.pendingCount > 0) ? (
                        <div className="space-y-0.5">
                          <div className="text-fg">
                            Validé : {montant(stats.totalCollectedXof, devise)}
                          </div>
                          {stats.pendingCount > 0 ? (
                            <div className="text-amber-300">
                              À valider : {stats.pendingCount} (
                              {montant(stats.pendingAmountXof, devise)})
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-fg/40">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          ouvrirEdition(u);
                        }}
                        className="rounded-field border border-fg/20 px-3 py-1.5 font-mono text-[0.78rem] text-fg/80 transition-colors hover:border-fg/40 hover:text-fg"
                      >
                        Configurer
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modaleOuverte ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-card border border-fg/15 bg-surface p-6">
            <div className="flex items-center justify-between gap-4 border-b border-fg/10 pb-4">
              <h2 className="text-lg font-semibold text-fg">
                {form.id
                  ? `Configurer ${form.name}`
                  : "Nouveau compte Agent / Admin"}
              </h2>
              <button
                type="button"
                onClick={() => setModaleOuverte(false)}
                className="rounded-field border border-fg/15 px-2.5 py-1 font-mono text-small text-fg/65 hover:text-fg"
              >
                Fermer
              </button>
            </div>

            <form onSubmit={soumettre} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Nom complet
                  </span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    E-mail
                  </span>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
              </div>

              {!form.id ? (
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Mot de passe (12 caractères minimum)
                  </span>
                  <input
                    type="password"
                    required
                    minLength={12}
                    value={form.password}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, password: e.target.value }))
                    }
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Rôle
                  </span>
                  <select
                    value={form.role}
                    disabled={form.id === monId}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        role: e.target.value as "AGENT" | "ADMIN",
                      }))
                    }
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  >
                    <option value="AGENT">AGENT (Guichet restreint)</option>
                    <option value="ADMIN">ADMIN (Accès complet)</option>
                  </select>
                </label>

                {form.id ? (
                  <label className="flex items-center gap-2.5 self-end rounded-field border border-fg/15 bg-bg px-3 py-2 text-small text-fg">
                    <input
                      type="checkbox"
                      disabled={form.id === monId}
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 accent-accent"
                    />
                    <span>Compte actif</span>
                  </label>
                ) : null}
              </div>

              {form.role === "AGENT" ? (
                <>
                  <div className="space-y-3 rounded-card border border-fg/15 bg-bg/60 p-4">
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/60">
                      Formations autorisées
                    </div>
                    <label className="flex items-center gap-2.5 text-small text-fg">
                      <input
                        type="checkbox"
                        checked={form.allSprintsAccess}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            allSprintsAccess: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span className="font-medium">
                        Accès à toutes les formations
                      </span>
                    </label>

                    {!form.allSprintsAccess ? (
                      <div className="grid gap-2 pt-1 sm:grid-cols-2">
                        {sprints.map((sp) => (
                          <label
                            key={sp.id}
                            className="flex items-center gap-2 rounded-field border border-fg/15 bg-surface px-3 py-2 text-small text-fg/85"
                          >
                            <input
                              type="checkbox"
                              checked={form.sprintIds.includes(sp.id)}
                              onChange={() => toggleSprint(sp.id)}
                              className="h-4 w-4 accent-accent"
                            />
                            <span className="truncate">{sp.name}</span>
                          </label>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2.5 rounded-card border border-fg/15 bg-bg/60 p-4">
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/60">
                      Droits de consultation et d&apos;inscription
                    </div>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canCreateEnrollments}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canCreateEnrollments: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        Inscrire de nouveaux adhérents sur place
                      </span>
                    </label>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canSearchEnrollments}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canSearchEnrollments: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        Rechercher un adhérent existant (pour encaisser un
                        complément)
                      </span>
                    </label>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canViewSprintEnrollments}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canViewSprintEnrollments: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        Consulter la liste complète des inscrits des formations
                        autorisées
                      </span>
                    </label>
                  </div>

                  <div className="space-y-2.5 rounded-card border border-fg/15 bg-bg/60 p-4">
                    <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/60">
                      Modes d&apos;encaissement autorisés
                    </div>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canCollectCash}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canCollectCash: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>Espèces (soumis à validation admin)</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canCollectMobileMoney}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canCollectMobileMoney: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        Mobile Money sur le compte de l&apos;agent (soumis à
                        validation admin)
                      </span>
                    </label>
                    <label className="flex items-center gap-2.5 text-small text-fg/90">
                      <input
                        type="checkbox"
                        checked={form.canCollectPaystack}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            canCollectPaystack: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>
                        Paystack (compte de l&apos;adhérent ou compte personnel
                        de l&apos;agent)
                      </span>
                    </label>
                  </div>
                </>
              ) : null}

              {erreur ? (
                <p className="rounded-field border border-red-500/40 bg-red-500/10 px-3 py-2 text-small text-red-300">
                  {erreur}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-3 border-t border-fg/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModaleOuverte(false)}
                  className="rounded-field border border-fg/20 px-4 py-2 font-mono text-small text-fg/75 hover:text-fg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-pill border border-accent/50 bg-accent/15 px-5 py-2 font-mono text-small font-semibold text-accent hover:bg-accent/25 disabled:opacity-50"
                >
                  {pending ? "Enregistrement..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
