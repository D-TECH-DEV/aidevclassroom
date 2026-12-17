import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  deviseSite,
  exigeSession,
  moiSession,
  paiements,
  sessionPerdue,
  sprints,
  traduitAdmin,
} from "@/lib/admin/api";
import { FormulaireDevise } from "@/components/admin/FormulaireDevise";
import {
  date,
  montant,
  nomEtudiant,
  LIBELLE_CANAL_PAIEMENT,
  LIBELLE_PAIEMENT,
  LIBELLE_VALIDATION_PAIEMENT,
  type CanalPaiement,
  type Paiement,
  type StatutPaiement,
} from "@/lib/admin/types";
import { ActionsValidationPaiement } from "@/components/admin/ActionsValidationPaiement";
import {
  Alerte,
  Cellule,
  EnTetePage,
  Ligne,
  Pagination,
  PastillePaiement,
  Tableau,
  Vide,
} from "@/components/admin/Briques";
import { Filtres } from "@/components/admin/Filtres";
import { BoutonReverifier } from "@/components/admin/BoutonAction";
import { BoutonExporterExcel } from "@/components/admin/BoutonExporterExcel";

/**
 * `/admin/paiements` — tous les versements.
 *
 * Le bouton « Revérifier » est la raison d'être de cet écran. Si un
 * webhook Paystack se perd, un paiement réellement encaissé reste
 * `PENDING` chez nous et la place paraît impayée. `recheck` redemande son
 * avis à Paystack et remet la base d'aplomb, sans toucher au SQL.
 */

const STATUTS = (
  ["PENDING", "SUCCESS", "FAILED", "ABANDONED"] as StatutPaiement[]
).map((valeur) => ({ valeur, libelle: LIBELLE_PAIEMENT[valeur] }));

type Params = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function PagePaiements({ searchParams }: Params) {
  return (
    <>
      <EnTetePage
        surtitre="Encaissements"
        titre="Paiements"
        description="Historique des transactions Paystack et relance de vérification."
        action={
          <Suspense fallback={null}>
            <BoutonExporterExcel endpoint="/admin/api/export/paiements" />
          </Suspense>
        }
      />

      <Suspense
        fallback={
          <p className="mt-6 font-mono text-small text-fg/45">Chargement…</p>
        }
      >
        <Contenu searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function premier(valeur: string | string[] | undefined): string | undefined {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  return v && v.length > 0 ? v : undefined;
}

async function Contenu({ searchParams }: Params) {
  await exigeSession();
  const moi = await moiSession().catch(() => null);
  if (moi?.role === "AGENT") redirect("/admin/guichet");

  const params = await searchParams;
  const statut = premier(params.statut);
  const validationStatus = premier(params.validationStatus);
  const reference = premier(params.reference);
  const brutSprintId = premier(params.sprintId);
  const sprintId = brutSprintId ? Number(brutSprintId) : undefined;
  const sprintIdValide =
    sprintId !== undefined && Number.isInteger(sprintId) && sprintId > 0
      ? sprintId
      : undefined;
  const page = Math.max(1, Number(premier(params.page) ?? 1) || 1);

  let liste;
  let listeSprints;
  let deviseInfo;
  let aValiderInfo;
  try {
    [liste, listeSprints, deviseInfo, aValiderInfo] = await Promise.all([
      paiements({
        page,
        statut,
        validationStatus,
        reference,
        sprintId: sprintIdValide,
      }),
      sprints({ limit: 100 }),
      deviseSite(),
      paiements({ page: 1, limit: 1, validationStatus: "PENDING_ADMIN" }),
    ]);
  } catch (cause) {
    if (sessionPerdue(cause)) redirect("/admin/connexion?expiree=1");
    return (
      <div className="mt-6">
        <Alerte>{traduitAdmin(cause)}</Alerte>
      </div>
    );
  }

  const devise = deviseInfo.currencyLabel ?? "FCFA";
  const codeDevise = deviseInfo.currencyCode ?? "XOF";

  const optionsSprints = (listeSprints?.items ?? []).filter(
    (sp) => sp.status === "ACTIVE" || (sp.enrolledCount ?? 0) > 0,
  );

  return (
    <>
      <div className="mt-[clamp(1.25rem,3svh,2rem)]">
        <FormulaireDevise deviseActuelle={devise} codeActuel={codeDevise} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1">
          <Filtres
            action="/admin/paiements"
            statuts={STATUTS}
            statutActuel={statut}
            sprints={optionsSprints}
            sprintActuel={sprintIdValide ? String(sprintIdValide) : undefined}
            nomRecherche="reference"
            valeurRecherche={reference}
            placeholder="Référence Paystack / MoMo"
          />
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={
              validationStatus === "PENDING_ADMIN"
                ? "/admin/paiements"
                : "/admin/paiements?validationStatus=PENDING_ADMIN"
            }
            className={`rounded-pill border px-3.5 py-2 font-mono text-small transition-colors ${
              validationStatus === "PENDING_ADMIN"
                ? "border-accent/60 bg-accent/15 font-semibold text-accent"
                : "border-fg/15 bg-surface text-fg/75 hover:border-fg/35 hover:text-fg"
            }`}
          >
            À valider ({aValiderInfo?.total ?? 0})
          </Link>
        </div>
      </div>

      <section className="mt-[clamp(1.25rem,3svh,2rem)] rounded-card border border-fg/15 bg-surface">
        {liste.items.length ? (
          <>
            <Tableau
              entetes={[
                "Référence",
                "Montant",
                "Canal / Agent",
                "Statut",
                "Participant",
                "Payé le",
                "",
              ]}
            >
              {liste.items.map((p: Paiement) => {
                const canalLabel = p.channel
                  ? LIBELLE_CANAL_PAIEMENT[p.channel as CanalPaiement] ??
                    p.channel
                  : "Paystack en ligne";
                return (
                  <Ligne key={p.id}>
                    <Cellule mono>
                      <span className="select-all font-semibold text-fg">
                        {p.receiptReference ?? p.reference}
                      </span>
                      {p.receiptReference ? (
                        <div className="mt-0.5 select-all text-[0.72rem] text-fg/50">
                          {p.reference}
                        </div>
                      ) : null}
                      {p.externalReference ? (
                        <div className="mt-0.5 text-[0.75rem] text-fg/55">
                          Réf. MoMo : {p.externalReference}
                        </div>
                      ) : null}
                    </Cellule>
                    <Cellule mono>{montant(p.amountXof, devise)}</Cellule>
                    <Cellule sourd>
                      <div className="text-fg/85">{canalLabel}</div>
                      {p.collectedBy ? (
                        <div className="mt-0.5 font-mono text-[0.75rem] text-fg/55">
                          Agent : {p.collectedBy.name}
                        </div>
                      ) : null}
                    </Cellule>
                    <Cellule>
                      <div className="flex flex-col items-start gap-1">
                        <PastillePaiement statut={p.status} />
                        {p.validationStatus &&
                        p.validationStatus !== "NOT_REQUIRED" ? (
                          <span className="font-mono text-[0.72rem] text-fg/60">
                            {
                              LIBELLE_VALIDATION_PAIEMENT[
                                p.validationStatus
                              ]
                            }
                            {p.validatedBy
                              ? ` · ${p.validatedBy.name}`
                              : ""}
                          </span>
                        ) : null}
                        {p.rejectionReason ? (
                          <span className="text-[0.72rem] text-red-400">
                            {p.rejectionReason}
                          </span>
                        ) : null}
                      </div>
                    </Cellule>
                    <Cellule sourd>
                      {p.enrollment ? (
                        <Link
                          href={`/admin/inscriptions/${p.enrollment.id}`}
                          className="text-fg/85 underline decoration-fg/25 underline-offset-4"
                        >
                          {nomEtudiant(p.enrollment.student)}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Cellule>
                    <Cellule mono sourd>
                      {date(p.paidAt)}
                    </Cellule>
                    <Cellule>
                      {p.status === "PENDING" &&
                      p.validationStatus === "PENDING_ADMIN" ? (
                        <ActionsValidationPaiement id={p.id} />
                      ) : p.status === "PENDING" ? (
                        <BoutonReverifier id={p.id} />
                      ) : null}
                    </Cellule>
                  </Ligne>
                );
              })}
            </Tableau>

            <Pagination
              base="/admin/paiements"
              page={liste.page}
              limit={liste.limit}
              total={liste.total}
              parametres={{
                statut,
                validationStatus,
                reference,
                sprintId: sprintIdValide ? String(sprintIdValide) : undefined,
              }}
            />
          </>
        ) : (
          <Vide>
            {statut || reference || sprintIdValide
              ? "Aucun paiement ne correspond à ce filtre."
              : "Aucun paiement enregistré pour l'instant."}
          </Vide>
        )}
      </section>
    </>
  );
}
