"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { api } from "@/lib/api";
import { fermeSession, ouvreSession } from "@/lib/admin/session";
import {
  approuverPaiement,
  changeStatut,
  changeStatutSprint,
  creerInscriptionGuichet,
  creerSprint,
  creerUtilisateur,
  encaisserGuichet,
  inscriptionsGuichet,
  modifierContenuSite,
  modifierDeviseSite,
  modifierSprint,
  modifierUtilisateur,
  notifierSelectionSprint,
  paiements,
  rejeterPaiement,
  reverifie,
  supprimerSprint,
  traduitAdmin,
  type NotificationSprintResult,
  type PayloadUtilisateur,
} from "@/lib/admin/api";
import {
  parseCreationSprint,
  parseModificationSprint,
} from "@/lib/admin/sprint-form";
import { parseContenuSitePayload } from "@/lib/admin/contenu-form";
import type {
  CanalPaiement,
  Connexion,
  Inscription,
  Paiement,
  StatutInscription,
  StatutSprint,
} from "@/lib/admin/types";

export type Etat = {
  erreur?: string;
  succes?: boolean;
  notification?: NotificationSprintResult | null;
};
export type EtatContenu = { erreur?: string; succes?: string };

export async function connexion(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const email = String(donnees.get("email") ?? "")
    .trim()
    .toLowerCase();
  const motDePasse = String(donnees.get("motDePasse") ?? "");

  if (!email || !motDePasse) {
    return { erreur: "E-mail et mot de passe sont tous les deux requis." };
  }

  let roleConnecte = "ADMIN";
  try {
    const session = await api<Connexion>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: motDePasse }),
      cache: "no-store",
    });

    const role = session.admin?.role;
    if (role !== "ADMIN" && role !== "AGENT") {
      return { erreur: "Ce compte n'a pas accès au back-office." };
    }
    roleConnecte = role;

    await ouvreSession(session.accessToken, session.expiresIn);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  redirect(roleConnecte === "AGENT" ? "/admin/guichet" : "/admin");
}

export async function deconnexion() {
  await fermeSession();
  redirect("/admin/connexion");
}

export async function changeStatutInscription(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const id = Number(donnees.get("id"));
  const statut = String(donnees.get("statut") ?? "") as StatutInscription;

  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Inscription introuvable." };
  }

  try {
    await changeStatut(id, statut);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath(`/admin/inscriptions/${id}`);
  revalidatePath("/admin/inscriptions");
  revalidatePath("/admin/sprints");
  revalidatePath("/admin");
  revalidatePath("/");
  return {};
}

export async function creerNouveauSprint(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const parsed = parseCreationSprint(donnees);
  if ("erreur" in parsed) return { erreur: parsed.erreur };

  try {
    await creerSprint(parsed.payload);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/sprints");
  revalidatePath("/admin");
  revalidatePath("/");
  if (donnees.get("mode") === "modale") {
    return { succes: true };
  }
  redirect("/admin/sprints");
}

export async function modifierSprintExistant(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const parsed = parseModificationSprint(donnees);
  if ("erreur" in parsed) return { erreur: parsed.erreur };

  let notification: NotificationSprintResult | null = null;
  try {
    const res = await modifierSprint(parsed.id, parsed.patch);
    notification = res.notification ?? null;
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/sprints");
  revalidatePath(`/admin/sprints/${parsed.id}`);
  revalidatePath("/admin");
  revalidatePath("/");
  if (donnees.get("mode") === "modale") {
    return { succes: true, notification };
  }
  redirect("/admin/sprints");
}

export async function supprimerSprintExistant(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const id = Number(donnees.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Sprint introuvable." };
  }
  try {
    await supprimerSprint(id);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
  revalidatePath("/admin/sprints");
  revalidatePath("/admin");
  revalidatePath("/");
  return {};
}

export async function changerStatutSprint(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const id = Number(donnees.get("id"));
  const statut = String(donnees.get("statut") ?? "") as StatutSprint;

  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Sprint introuvable." };
  }
  if (!["DRAFT", "ACTIVE", "INACTIVE", "COMPLETED"].includes(statut)) {
    return { erreur: "Statut invalide." };
  }

  const notifier = donnees.get("notifier") !== "non";
  const note = String(donnees.get("noteNotification") ?? "").trim() || undefined;
  let notification: NotificationSprintResult | null = null;
  try {
    const res = await changeStatutSprint(id, statut, {
      notifyParticipants: notifier,
      notificationNote: note,
    });
    notification = res.notification ?? null;
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/sprints");
  revalidatePath(`/admin/sprints/${id}`);
  revalidatePath("/admin");
  revalidatePath("/");
  return { succes: true, notification };
}

export async function validerSelectionSprint(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const id = Number(donnees.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Sprint introuvable." };
  }
  const notifier = donnees.get("notifier") !== "non";
  const note = String(donnees.get("noteNotification") ?? "").trim() || undefined;
  let notification: NotificationSprintResult | null = null;

  try {
    const res = await notifierSelectionSprint(id, {
      notifyParticipants: notifier,
      note,
    });
    notification = res.notifications?.[0] ?? null;
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath(`/admin/sprints/${id}`);
  revalidatePath("/admin/sprints");
  return { succes: true, notification };
}

export async function reverifiePaiement(
  _precedent: Etat,
  donnees: FormData,
): Promise<Etat> {
  const id = Number(donnees.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Paiement introuvable." };
  }

  try {
    await reverifie(id);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/paiements");
  revalidatePath("/admin");
  return {};
}

export async function enregistrerContenuSite(
  _precedent: EtatContenu,
  donnees: FormData,
): Promise<EtatContenu> {
  const parsed = parseContenuSitePayload(
    String(donnees.get("payload") ?? "{}"),
  );
  if ("erreur" in parsed) return { erreur: parsed.erreur };

  try {
    await modifierContenuSite(parsed.payload);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/contenu");
  revalidatePath("/");
  return { succes: "Contenu de la vitrine enregistré." };
}

export async function sauveDeviseAction(
  _prec: EtatContenu,
  donnees: FormData,
): Promise<EtatContenu> {
  const currencyLabel = String(donnees.get("currencyLabel") ?? "").trim();
  const currencyCode = String(donnees.get("currencyCode") ?? "")
    .trim()
    .toUpperCase();
  if (!currencyLabel || currencyLabel.length > 16) {
    return { erreur: "Libellé de devise requis (1 à 16 caractères)." };
  }
  if (currencyCode && !/^[A-Z]{3,10}$/.test(currencyCode)) {
    return {
      erreur: "Code devise invalide (3 à 10 lettres, ex. XOF, ECO, EUR).",
    };
  }
  try {
    await modifierDeviseSite({
      currencyLabel,
      currencyCode: currencyCode || undefined,
    });
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }

  revalidatePath("/admin/paiements");
  revalidatePath("/admin/sprints");
  revalidatePath("/admin/inscriptions");
  revalidatePath("/admin");
  revalidatePath("/");
  return { succes: `Devise mise à jour (${currencyLabel}).` };
}

export async function approuverPaiementAction(
  id: number,
): Promise<{ erreur?: string; succes?: string }> {
  try {
    await approuverPaiement(id);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
  revalidatePath("/admin/paiements");
  revalidatePath("/admin/inscriptions");
  revalidatePath("/admin/equipe");
  revalidatePath("/admin/guichet");
  revalidatePath("/admin");
  return { succes: "Encaissement validé et reçu envoyé." };
}

export async function rejeterPaiementAction(
  id: number,
  reason?: string,
): Promise<{ erreur?: string; succes?: string }> {
  try {
    await rejeterPaiement(id, reason);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
  revalidatePath("/admin/paiements");
  revalidatePath("/admin/equipe");
  revalidatePath("/admin/guichet");
  revalidatePath("/admin");
  return { succes: "Encaissement rejeté." };
}

export async function creerUtilisateurAction(
  payload: PayloadUtilisateur,
): Promise<{ erreur?: string; succes?: string }> {
  try {
    await creerUtilisateur(payload);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
  revalidatePath("/admin/equipe");
  return { succes: "Compte enregistré." };
}

export async function modifierUtilisateurAction(
  id: number,
  payload: Partial<PayloadUtilisateur>,
): Promise<{ erreur?: string; succes?: string }> {
  try {
    await modifierUtilisateur(id, payload);
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
  revalidatePath("/admin/equipe");
  return { succes: "Permissions mises à jour." };
}

export async function encaissementsAgentAction(
  collectedById: number,
): Promise<{ erreur?: string; items?: Paiement[] }> {
  try {
    const res = await paiements({ collectedById, limit: 25 });
    return { items: res.items };
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
}

export async function rechercherInscriptionsGuichetAction(params: {
  sprintId?: number;
  q?: string;
}): Promise<{ erreur?: string; items?: Inscription[] }> {
  try {
    const res = await inscriptionsGuichet({
      sprintId: params.sprintId,
      q: params.q,
      limit: 30,
    });
    return { items: res.items };
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
}

export async function creerInscriptionGuichetAction(payload: {
  sprintId: number;
  offerId?: number;
  partnerFirstName?: string;
  partnerLastName?: string;
  partnerPhone?: string;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
}): Promise<{ erreur?: string; enrollment?: Inscription }> {
  try {
    const res = await creerInscriptionGuichet(payload);
    revalidatePath("/admin/guichet");
    revalidatePath("/admin/inscriptions");
    return { enrollment: res.enrollment };
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
}

export async function encaisserGuichetAction(payload: {
  enrollmentId: number;
  amountXof: number;
  channel: Exclude<CanalPaiement, "PAYSTACK_ONLINE">;
  externalReference?: string;
  collectionNote?: string;
}): Promise<{
  erreur?: string;
  reference?: string;
  status?: string;
  authorizationUrl?: string | null;
}> {
  try {
    const res = await encaisserGuichet({
      ...payload,
      partialTermsAccepted: true,
    });
    revalidatePath("/admin/guichet");
    revalidatePath("/admin/paiements");
    revalidatePath("/admin");
    return {
      reference: res.reference,
      status: res.status,
      authorizationUrl: res.authorizationUrl ?? null,
    };
  } catch (cause) {
    return { erreur: traduitAdmin(cause) };
  }
}
