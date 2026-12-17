"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  creerInscriptionGuichetAction,
  encaisserGuichetAction,
  rechercherInscriptionsGuichetAction,
} from "@/app/admin/actions";
import type { ResumeGuichet, SprintGuichet } from "@/lib/admin/api";
import {
  LIBELLE_CANAL_PAIEMENT,
  LIBELLE_PAIEMENT,
  LIBELLE_VALIDATION_PAIEMENT,
  date,
  montant,
  nomEtudiant,
  type Administrateur,
  type CanalPaiement,
  type Inscription,
  type Paiement,
} from "@/lib/admin/types";

type CanalGuichet = Exclude<CanalPaiement, "PAYSTACK_ONLINE">;

export function GuichetAgentClient({
  moi,
  sprints,
  encaissementsInitiaux,
  resumeInitial,
  devise,
}: {
  moi: Administrateur;
  sprints: SprintGuichet[];
  encaissementsInitiaux: Paiement[];
  resumeInitial: ResumeGuichet;
  devise: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const estAdmin = moi.role === "ADMIN";
  const peutCreer = estAdmin || Boolean(moi.canCreateEnrollments);
  const peutRechercher =
    estAdmin ||
    Boolean(moi.canSearchEnrollments) ||
    Boolean(moi.canViewSprintEnrollments);

  const canauxDisponibles: { valeur: CanalGuichet; libelle: string }[] = [
    ...(estAdmin || moi.canCollectCash
      ? [{ valeur: "CASH" as const, libelle: "Espèces" }]
      : []),
    ...(estAdmin || moi.canCollectMobileMoney
      ? [
          {
            valeur: "MOBILE_MONEY_AGENT" as const,
            libelle: "Mobile Money sur mon compte",
          },
        ]
      : []),
    ...(estAdmin || moi.canCollectPaystack
      ? [
          {
            valeur: "PAYSTACK_STUDENT" as const,
            libelle: "Paystack — compte de l'adhérent",
          },
          {
            valeur: "PAYSTACK_AGENT_PERSONAL" as const,
            libelle: "Paystack — mon compte personnel",
          },
        ]
      : []),
  ];

  const [onglet, setOnglet] = useState<"nouveau" | "existant">(
    peutCreer ? "nouveau" : "existant",
  );

  // État formulaire nouvel adhérent
  const [sprintId, setSprintId] = useState<number>(sprints[0]?.id ?? 0);
  const sprintSelectionne = sprints.find((s) => s.id === sprintId) ?? sprints[0];
  const offresActives = sprintSelectionne?.offers ?? [];
  const [offerId, setOfferId] = useState<number | undefined>(
    offresActives[0]?.id,
  );
  const offreSelectionnee =
    offresActives.find((o) => o.id === offerId) ?? offresActives[0];

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+225");
  const [partnerFirstName, setPartnerFirstName] = useState("");
  const [partnerLastName, setPartnerLastName] = useState("");
  const [partnerPhone, setPartnerPhone] = useState("+225");

  // État recherche existant
  const [rechercheQ, setRechercheQ] = useState("");
  const [resultats, setResultats] = useState<Inscription[]>([]);
  const [inscriptionChoisie, setInscriptionChoisie] =
    useState<Inscription | null>(null);

  // État encaissement commun
  const [canal, setCanal] = useState<CanalGuichet>(
    canauxDisponibles[0]?.valeur ?? "CASH",
  );
  const [montantSaisi, setMontantSaisi] = useState<string>(() => {
    const p = offreSelectionnee?.priceXof ?? sprintSelectionne?.priceXof ?? 0;
    return p > 0 ? String(p) : "";
  });
  const [externalRef, setExternalRef] = useState("");
  const [note, setNote] = useState("");

  const [erreur, setErreur] = useState<string | null>(null);
  const [resultatOk, setResultatOk] = useState<{
    message: string;
    authorizationUrl?: string | null;
    reference?: string;
  } | null>(null);

  function changerSprint(id: number) {
    setSprintId(id);
    const sp = sprints.find((s) => s.id === id);
    const firstOffer = sp?.offers?.[0];
    setOfferId(firstOffer?.id);
    const prix = firstOffer?.priceXof ?? sp?.priceXof ?? 0;
    if (prix > 0) setMontantSaisi(String(prix));
  }

  function changerOffre(id: number) {
    setOfferId(id);
    const off = offresActives.find((o) => o.id === id);
    if (off) setMontantSaisi(String(off.priceXof));
  }

  function lancerRecherche(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    startTransition(async () => {
      const res = await rechercherInscriptionsGuichetAction({
        sprintId: sprintId || undefined,
        q: rechercheQ.trim() || undefined,
      });
      if (res.erreur) {
        setErreur(res.erreur);
        return;
      }
      setResultats(res.items ?? []);
    });
  }

  function choisirInscriptionExistante(ins: Inscription) {
    setInscriptionChoisie(ins);
    const reste = ins.remainingAmountXof ?? ins.totalAmountXof;
    setMontantSaisi(String(reste > 0 ? reste : ins.totalAmountXof));
    setErreur(null);
    setResultatOk(null);
  }

  function soumettreNouveau(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setResultatOk(null);

    if (!sprintSelectionne) {
      setErreur("Aucune formation disponible pour votre compte.");
      return;
    }
    const amountXof = Number(montantSaisi);
    if (!Number.isFinite(amountXof) || amountXof < 100) {
      setErreur("Montant invalide.");
      return;
    }
    if (canal === "MOBILE_MONEY_AGENT" && !externalRef.trim()) {
      setErreur("La référence de transaction Mobile Money est obligatoire.");
      return;
    }

    const seats = offreSelectionnee?.seatsCount ?? 1;

    startTransition(async () => {
      const insRes = await creerInscriptionGuichetAction({
        sprintId: sprintSelectionne.id,
        offerId: offreSelectionnee?.id,
        ...(seats >= 2
          ? {
              partnerFirstName: partnerFirstName.trim(),
              partnerLastName: partnerLastName.trim(),
              partnerPhone: partnerPhone.trim(),
            }
          : {}),
        student: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        },
      });
      if (insRes.erreur || !insRes.enrollment) {
        setErreur(insRes.erreur ?? "Impossible de créer l'inscription.");
        return;
      }

      const payRes = await encaisserGuichetAction({
        enrollmentId: insRes.enrollment.id,
        amountXof,
        channel: canal,
        externalReference:
          canal === "MOBILE_MONEY_AGENT" ? externalRef.trim() : undefined,
        collectionNote: note.trim() || undefined,
      });
      if (payRes.erreur) {
        setErreur(
          `Inscription créée (#${insRes.enrollment.id}), mais échec de l'encaissement : ${payRes.erreur}`,
        );
        return;
      }

      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("+225");
      setExternalRef("");
      setNote("");
      setResultatOk({
        reference: payRes.reference,
        authorizationUrl: payRes.authorizationUrl,
        message: payRes.authorizationUrl
          ? `Inscription et transaction Paystack créées (${payRes.reference}). Finalisez le paiement via le lien ci-dessous.`
          : `Inscription et encaissement enregistrés (${payRes.reference}). En attente de validation.`,
      });
      router.refresh();
    });
  }

  function soumettreEncaissementExistant(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    setResultatOk(null);
    if (!inscriptionChoisie) {
      setErreur("Sélectionnez d'abord une inscription.");
      return;
    }
    const amountXof = Number(montantSaisi);
    if (!Number.isFinite(amountXof) || amountXof < 100) {
      setErreur("Montant invalide.");
      return;
    }
    if (canal === "MOBILE_MONEY_AGENT" && !externalRef.trim()) {
      setErreur("La référence de transaction Mobile Money est obligatoire.");
      return;
    }

    startTransition(async () => {
      const payRes = await encaisserGuichetAction({
        enrollmentId: inscriptionChoisie.id,
        amountXof,
        channel: canal,
        externalReference:
          canal === "MOBILE_MONEY_AGENT" ? externalRef.trim() : undefined,
        collectionNote: note.trim() || undefined,
      });
      if (payRes.erreur) {
        setErreur(payRes.erreur);
        return;
      }
      setExternalRef("");
      setNote("");
      setInscriptionChoisie(null);
      setResultatOk({
        reference: payRes.reference,
        authorizationUrl: payRes.authorizationUrl,
        message: payRes.authorizationUrl
          ? `Lien Paystack généré (${payRes.reference}).`
          : `Encaissement enregistré (${payRes.reference}), en attente de validation.`,
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            En attente de validation
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-amber-300">
            {montant(resumeInitial.pendingValidationXof, devise)}
          </div>
          <div className="mt-0.5 text-[0.78rem] text-fg/55">
            {resumeInitial.pendingValidationCount} opération(s)
          </div>
        </div>
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            Espèces / MoMo validés
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-accent">
            {montant(resumeInitial.approvedManualXof, devise)}
          </div>
        </div>
        <div className="rounded-card border border-fg/15 bg-surface p-4">
          <div className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-fg/55">
            Paystack confirmés
          </div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-fg">
            {montant(resumeInitial.paystackSuccessXof, devise)}
          </div>
        </div>
      </div>

      {sprints.length === 0 ? (
        <div className="rounded-card border border-amber-400/35 bg-amber-500/10 p-5 text-small text-amber-200">
          Aucune formation active n&apos;est actuellement assignée à votre compte.
        </div>
      ) : canauxDisponibles.length === 0 ? (
        <div className="rounded-card border border-amber-400/35 bg-amber-500/10 p-5 text-small text-amber-200">
          Aucun mode d&apos;encaissement n&apos;est activé sur votre compte.
        </div>
      ) : (
        <section className="rounded-card border border-fg/15 bg-surface p-6">
          <div className="flex flex-wrap items-center gap-2 border-b border-fg/10 pb-4">
            {peutCreer ? (
              <button
                type="button"
                onClick={() => {
                  setOnglet("nouveau");
                  setErreur(null);
                }}
                className={`rounded-pill border px-4 py-1.5 font-mono text-small transition-colors ${
                  onglet === "nouveau"
                    ? "border-accent/60 bg-accent/15 font-semibold text-accent"
                    : "border-fg/15 text-fg/70 hover:text-fg"
                }`}
              >
                Nouvel adhérent + Encaissement
              </button>
            ) : null}
            {peutRechercher ? (
              <button
                type="button"
                onClick={() => {
                  setOnglet("existant");
                  setErreur(null);
                }}
                className={`rounded-pill border px-4 py-1.5 font-mono text-small transition-colors ${
                  onglet === "existant"
                    ? "border-accent/60 bg-accent/15 font-semibold text-accent"
                    : "border-fg/15 text-fg/70 hover:text-fg"
                }`}
              >
                Encaisser un inscrit existant
              </button>
            ) : null}
          </div>

          {resultatOk ? (
            <div className="mt-4 space-y-2 rounded-field border border-accent/45 bg-accent/10 p-4 text-small text-fg">
              <p>{resultatOk.message}</p>
              {resultatOk.authorizationUrl ? (
                <a
                  href={resultatOk.authorizationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded-pill border border-accent/60 bg-accent px-4 py-1.5 font-mono text-small font-semibold text-bg"
                >
                  Ouvrir le paiement Paystack
                </a>
              ) : null}
            </div>
          ) : null}

          {erreur ? (
            <p className="mt-4 rounded-field border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-small text-red-300">
              {erreur}
            </p>
          ) : null}

          {onglet === "nouveau" && peutCreer ? (
            <form onSubmit={soumettreNouveau} className="mt-5 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Formation
                  </span>
                  <select
                    value={sprintSelectionne?.id ?? ""}
                    onChange={(e) => changerSprint(Number(e.target.value))}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  >
                    {sprints.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {s.seatsRemaining != null
                          ? ` (${s.seatsRemaining} places restantes)`
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>

                {offresActives.length > 0 ? (
                  <label className="block space-y-1.5">
                    <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                      Offre / Tarif
                    </span>
                    <select
                      value={offreSelectionnee?.id ?? ""}
                      onChange={(e) => changerOffre(Number(e.target.value))}
                      className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                    >
                      {offresActives.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label} — {montant(o.priceXof, devise)} (min{" "}
                          {montant(o.minimumPaymentXof, devise)})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Prénom de l&apos;adhérent
                  </span>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Nom de l&apos;adhérent
                  </span>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Téléphone (format +225...)
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
              </div>

              {(offreSelectionnee?.seatsCount ?? 1) >= 2 ? (
                <div className="grid gap-4 rounded-field border border-fg/15 bg-bg/50 p-4 sm:grid-cols-3">
                  <label className="block space-y-1.5">
                    <span className="font-mono text-[0.72rem] uppercase text-fg/60">
                      Prénom binôme
                    </span>
                    <input
                      type="text"
                      required
                      value={partnerFirstName}
                      onChange={(e) => setPartnerFirstName(e.target.value)}
                      className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-mono text-[0.72rem] uppercase text-fg/60">
                      Nom binôme
                    </span>
                    <input
                      type="text"
                      required
                      value={partnerLastName}
                      onChange={(e) => setPartnerLastName(e.target.value)}
                      className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-mono text-[0.72rem] uppercase text-fg/60">
                      Téléphone binôme
                    </span>
                    <input
                      type="tel"
                      required
                      value={partnerPhone}
                      onChange={(e) => setPartnerPhone(e.target.value)}
                      className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                    />
                  </label>
                </div>
              ) : null}

              <div className="grid gap-4 border-t border-fg/10 pt-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Mode d&apos;encaissement
                  </span>
                  <select
                    value={canal}
                    onChange={(e) => setCanal(e.target.value as CanalGuichet)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  >
                    {canauxDisponibles.map((c) => (
                      <option key={c.valeur} value={c.valeur}>
                        {c.libelle}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Montant encaissé ({devise})
                  </span>
                  <input
                    type="number"
                    min={100}
                    required
                    value={montantSaisi}
                    onChange={(e) => setMontantSaisi(e.target.value)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small text-fg outline-none focus:border-accent"
                  />
                </label>

                {canal === "MOBILE_MONEY_AGENT" ? (
                  <label className="block space-y-1.5">
                    <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                      Référence transaction Mobile Money
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Ex. MP261217.1234.A001"
                      value={externalRef}
                      onChange={(e) => setExternalRef(e.target.value)}
                      className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small text-fg outline-none focus:border-accent"
                    />
                  </label>
                ) : null}

                <label className="block space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Note de caisse (optionnel)
                  </span>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-pill border border-accent/60 bg-accent px-6 py-2.5 font-mono text-small font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {pending ? "Traitement..." : "Inscrire et encaisser"}
                </button>
              </div>
            </form>
          ) : null}

          {onglet === "existant" && peutRechercher ? (
            <div className="mt-5 space-y-5">
              <form
                onSubmit={lancerRecherche}
                className="flex flex-wrap items-end gap-3"
              >
                <label className="flex-1 space-y-1.5">
                  <span className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-fg/60">
                    Rechercher un adhérent (nom, e-mail, téléphone)
                  </span>
                  <input
                    type="text"
                    value={rechercheQ}
                    onChange={(e) => setRechercheQ(e.target.value)}
                    placeholder="Ex. Kouassi, +225..."
                    className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                  />
                </label>
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-field border border-accent/50 bg-accent/15 px-4 py-2 font-mono text-small font-semibold text-accent hover:bg-accent/25 disabled:opacity-50"
                >
                  {pending ? "..." : "Rechercher"}
                </button>
              </form>

              {resultats.length > 0 ? (
                <div className="divide-y divide-fg/10 rounded-field border border-fg/15 bg-bg">
                  {resultats.map((ins) => (
                    <div
                      key={ins.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-small"
                    >
                      <div>
                        <div className="font-semibold text-fg">
                          {nomEtudiant(ins.student)}
                        </div>
                        <div className="font-mono text-[0.76rem] text-fg/55">
                          {ins.sprint?.name} · Total{" "}
                          {montant(ins.totalAmountXof, devise)} · Reste{" "}
                          {montant(ins.remainingAmountXof, devise)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => choisirInscriptionExistante(ins)}
                        className="rounded-field border border-fg/20 px-3 py-1.5 font-mono text-[0.78rem] text-fg hover:border-accent hover:text-accent"
                      >
                        Sélectionner
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {inscriptionChoisie ? (
                <form
                  onSubmit={soumettreEncaissementExistant}
                  className="space-y-4 rounded-card border border-accent/35 bg-bg/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-fg">
                        Encaissement pour {nomEtudiant(inscriptionChoisie.student)}
                      </div>
                      <div className="font-mono text-[0.78rem] text-fg/60">
                        {inscriptionChoisie.sprint?.name} · Reste à payer :{" "}
                        {montant(inscriptionChoisie.remainingAmountXof, devise)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInscriptionChoisie(null)}
                      className="font-mono text-[0.76rem] text-fg/55 hover:text-fg"
                    >
                      Changer
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5">
                      <span className="font-mono text-[0.75rem] uppercase text-fg/60">
                        Mode d&apos;encaissement
                      </span>
                      <select
                        value={canal}
                        onChange={(e) =>
                          setCanal(e.target.value as CanalGuichet)
                        }
                        className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                      >
                        {canauxDisponibles.map((c) => (
                          <option key={c.valeur} value={c.valeur}>
                            {c.libelle}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1.5">
                      <span className="font-mono text-[0.75rem] uppercase text-fg/60">
                        Montant ({devise})
                      </span>
                      <input
                        type="number"
                        min={100}
                        required
                        value={montantSaisi}
                        onChange={(e) => setMontantSaisi(e.target.value)}
                        className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small text-fg outline-none focus:border-accent"
                      />
                    </label>
                    {canal === "MOBILE_MONEY_AGENT" ? (
                      <label className="block space-y-1.5">
                        <span className="font-mono text-[0.75rem] uppercase text-fg/60">
                          Référence Mobile Money
                        </span>
                        <input
                          type="text"
                          required
                          value={externalRef}
                          onChange={(e) => setExternalRef(e.target.value)}
                          className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 font-mono text-small text-fg outline-none focus:border-accent"
                        />
                      </label>
                    ) : null}
                    <label className="block space-y-1.5">
                      <span className="font-mono text-[0.75rem] uppercase text-fg/60">
                        Note (optionnel)
                      </span>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full rounded-field border border-fg/20 bg-bg px-3 py-2 text-small text-fg outline-none focus:border-accent"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={pending}
                      className="rounded-pill border border-accent/60 bg-accent px-5 py-2 font-mono text-small font-semibold text-bg disabled:opacity-50"
                    >
                      {pending ? "Enregistrement..." : "Valider l'encaissement"}
                    </button>
                  </div>
                </form>
              ) : null}
            </div>
          ) : null}
        </section>
      )}

      <section className="rounded-card border border-fg/15 bg-surface p-5">
        <h2 className="font-mono text-[0.8rem] uppercase tracking-[0.14em] text-fg/60">
          Mes encaissements récents
        </h2>
        {encaissementsInitiaux.length === 0 ? (
          <p className="mt-4 text-small text-fg/50">
            Aucun encaissement enregistré pour le moment.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left text-small">
              <thead>
                <tr className="border-b border-fg/10 font-mono text-[0.74rem] uppercase text-fg/50">
                  <th className="px-3 py-2">Référence</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Adhérent / Formation</th>
                  <th className="px-3 py-2">Canal</th>
                  <th className="px-3 py-2">Montant</th>
                  <th className="px-3 py-2">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fg/10">
                {encaissementsInitiaux.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2.5 font-mono text-[0.76rem] text-fg">
                      <span className="select-all font-semibold">
                        {p.receiptReference ?? p.reference}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[0.76rem] text-fg/65">
                      {date(p.createdAt)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-fg">
                        {p.enrollment ? nomEtudiant(p.enrollment.student) : "—"}
                      </div>
                      <div className="text-[0.76rem] text-fg/55">
                        {p.enrollment?.sprint?.name ?? "—"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-fg/80">
                      {p.channel
                        ? LIBELLE_CANAL_PAIEMENT[p.channel] ?? p.channel
                        : "—"}
                      {p.externalReference ? (
                        <div className="font-mono text-[0.72rem] text-fg/50">
                          {p.externalReference}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-fg">
                      {montant(p.amountXof, devise)}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[0.76rem]">
                      <div>{LIBELLE_PAIEMENT[p.status] ?? p.status}</div>
                      {p.validationStatus &&
                      p.validationStatus !== "NOT_REQUIRED" ? (
                        <div className="text-fg/60">
                          {LIBELLE_VALIDATION_PAIEMENT[p.validationStatus]}
                          {p.rejectionReason ? ` : ${p.rejectionReason}` : ""}
                        </div>
                      ) : null}
                      {p.status === "PENDING" && p.authorizationUrl ? (
                        <a
                          href={p.authorizationUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent underline"
                        >
                          Lien Paystack
                        </a>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
