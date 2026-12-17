import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  detailUtilisateur,
  deviseSite,
  exigeSession,
  moiSession,
  paiements,
  sessionPerdue,
  traduitAdmin,
} from "@/lib/admin/api";
import {
  LIBELLE_CANAL_PAIEMENT,
  LIBELLE_VALIDATION_PAIEMENT,
  date,
  montant,
  nomEtudiant,
  type CanalPaiement,
  type Paiement,
} from "@/lib/admin/types";
import {
  Alerte,
  Cellule,
  EnTetePage,
  Ligne,
  PastillePaiement,
  Tableau,
  Vide,
} from "@/components/admin/Briques";
import { ActionsValidationPaiement } from "@/components/admin/ActionsValidationPaiement";
import { BoutonReverifier } from "@/components/admin/BoutonAction";

type Params = {
  params: Promise<{ id: string }>;
};

export default async function PageDetailAgent({ params }: Params) {
  await exigeSession();
  const moi = await moiSession().catch(() => null);
  if (moi?.role === "AGENT") redirect("/admin/guichet");

  const { id: brutId } = await params;
  const id = Number(brutId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  let agent;
  let listePaiements;
  let deviseInfo;
  try {
    [agent, listePaiements, deviseInfo] = await Promise.all([
      detailUtilisateur(id),
      paiements({ collectedById: id, limit: 50 }),
      deviseSite(),
    ]);
  } catch (cause) {
    if (sessionPerdue(cause)) redirect("/admin/connexion?expiree=1");
    return (
      <div className="mt-6">
        <Alerte>{traduitAdmin(cause)}</Alerte>
      </div>
    );
  }

  if (agent.role !== "AGENT") {
    redirect("/admin/equipe");
  }

  const devise = deviseInfo.currencyLabel ?? "FCFA";
  const items = listePaiements.items;

  const totalValide = items
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + p.amountXof, 0);
  const enAttente = items.filter(
    (p) => p.status === "PENDING" && p.validationStatus === "PENDING_ADMIN",
  );
  const montantEnAttente = enAttente.reduce((sum, p) => sum + p.amountXof, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/equipe"
          className="inline-flex items-center gap-1.5 font-mono text-small text-fg/60 transition-colors hover:text-fg"
        >
          ← Retour à l&apos;équipe
        </Link>
      </div>

      <EnTetePage
        surtitre="Détail Agent"
        titre={agent.name}
        description={`${agent.email} · ${agent.isActive ? "Compte actif" : "Compte désactivé"}`}
        action={
          <Link
            href={`/admin/equipe?config=${agent.id}`}
            className="rounded-pill border border-accent/50 bg-accent/15 px-4 py-2 font-mono text-small font-semibold text-accent transition-colors hover:bg-accent/25"
          >
            Configurer les droits
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            Total encaissé validé
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-accent">
            {montant(totalValide, devise)}
          </div>
        </div>
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            En attente de validation
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-amber-300">
            {montant(montantEnAttente, devise)}
          </div>
          <div className="mt-0.5 text-[0.78rem] text-fg/55">
            {enAttente.length} opération(s)
          </div>
        </div>
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            Opérations enregistrées
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-fg">
            {listePaiements.total}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-card border border-fg/15 bg-surface p-5">
          <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
            Formations autorisées
          </div>
          <div className="mt-3 text-small text-fg/85">
            {agent.allSprintsAccess ? (
              <span className="font-mono text-accent">
                Toutes les formations
              </span>
            ) : agent.sprints && agent.sprints.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {agent.sprints.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-field border border-fg/15 bg-bg px-2.5 py-1 text-small"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-fg/45">Aucune formation assignée</span>
            )}
          </div>
        </div>

        <div className="rounded-card border border-fg/15 bg-surface p-5">
          <div className="font-mono text-[0.75rem] uppercase tracking-[0.12em] text-fg/55">
            Permissions actives
          </div>
          <ul className="mt-3 grid gap-1.5 font-mono text-[0.78rem] text-fg/80 sm:grid-cols-2">
            <li>
              Inscrire des adhérents :{" "}
              <span className="text-fg">
                {agent.canCreateEnrollments ? "Oui" : "Non"}
              </span>
            </li>
            <li>
              Rechercher un adhérent :{" "}
              <span className="text-fg">
                {agent.canSearchEnrollments ? "Oui" : "Non"}
              </span>
            </li>
            <li>
              Liste des inscrits :{" "}
              <span className="text-fg">
                {agent.canViewSprintEnrollments ? "Oui" : "Non"}
              </span>
            </li>
            <li>
              Espèces :{" "}
              <span className="text-fg">
                {agent.canCollectCash ? "Oui" : "Non"}
              </span>
            </li>
            <li>
              MoMo (compte agent) :{" "}
              <span className="text-fg">
                {agent.canCollectMobileMoney ? "Oui" : "Non"}
              </span>
            </li>
            <li>
              Paystack :{" "}
              <span className="text-fg">
                {agent.canCollectPaystack ? "Oui" : "Non"}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <section className="rounded-card border border-fg/15 bg-surface">
        <div className="border-b border-fg/10 px-5 py-3.5">
          <h2 className="font-mono text-[0.78rem] uppercase tracking-[0.12em] text-fg/60">
            Encaissements enregistrés par {agent.name}
          </h2>
        </div>
        {items.length ? (
          <Tableau
            entetes={[
              "Référence",
              "Montant",
              "Canal",
              "Statut",
              "Participant",
              "Date",
              "",
            ]}
          >
            {items.map((p: Paiement) => {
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
                  <Cellule sourd>{canalLabel}</Cellule>
                  <Cellule>
                    <div className="flex flex-col items-start gap-1">
                      <PastillePaiement statut={p.status} />
                      {p.validationStatus &&
                      p.validationStatus !== "NOT_REQUIRED" ? (
                        <span className="font-mono text-[0.72rem] text-fg/60">
                          {LIBELLE_VALIDATION_PAIEMENT[p.validationStatus]}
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
                    {p.enrollment?.sprint?.name ? (
                      <div className="text-[0.74rem] text-fg/55">
                        {p.enrollment.sprint.name}
                      </div>
                    ) : null}
                  </Cellule>
                  <Cellule mono sourd>
                    {date(p.createdAt)}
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
        ) : (
          <Vide>Aucun encaissement enregistré par cet agent pour le moment.</Vide>
        )}
      </section>
    </div>
  );
}
