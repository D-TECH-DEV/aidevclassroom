import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { api, ErreurApi, ErreurReseau, type Page } from "@/lib/api";
import { litSession } from "./session";
import type {
  Administrateur,
  CanalPaiement,
  ContenuSiteAdmin,
  Inscription,
  OffreSprint,
  Paiement,
  Resume,
  Sprint,
  StatutInscription,
  StatutSprint,
  StatutValidationPaiement,
} from "./types";

/**
 * Les appels aux routes `/admin` de l'API.
 *
 * Ce module ne tourne **que** sur le serveur Next — `server-only` fait
 * échouer la compilation si un composant client l'importe. C'est
 * volontaire : il manipule le JWT d'administration, qui ne doit jamais
 * atteindre le navigateur.
 *
 * Aucune de ces fonctions n'est mise en cache. Un tableau de bord qui
 * montre des inscriptions d'il y a dix minutes est pire qu'inutile, et
 * `cacheComponents` mettrait volontiers ces réponses de côté sans ça.
 */

/** Personne n'est connecté. Ce n'est pas un refus de l'API, c'est un état. */
export class SansSession extends Error {
  constructor() {
    super("Aucune session d'administration.");
    this.name = "SansSession";
  }
}

async function apiAdmin<T>(chemin: string, init: RequestInit = {}): Promise<T> {
  const jeton = await litSession();
  if (!jeton) throw new SansSession();

  return api<T>(chemin, {
    ...init,
    headers: { Authorization: `Bearer ${jeton}`, ...init.headers },
    cache: "no-store",
  });
}

/**
 * À appeler en tête de chaque page d'administration.
 *
 * Renvoie vers la connexion dans deux cas : pas de cookie du tout, et
 * cookie présent mais refusé par l'API — jeton expiré, ou compte
 * désactivé entre-temps, que `JwtStrategy` rejette à chaque requête.
 */
export async function exigeSession() {
  if (!(await litSession())) redirect("/admin/connexion");
}

/** `true` quand l'erreur veut dire « reconnecte-toi ». */
export function sessionPerdue(cause: unknown): boolean {
  return (
    cause instanceof SansSession ||
    (cause instanceof ErreurApi && cause.statusCode === 401)
  );
}

export const moiSession = cache(async (): Promise<Administrateur> => {
  return apiAdmin<Administrateur>("/auth/me");
});

/* ── Lectures ────────────────────────────────────────────────────────── */

export function resume() {
  return apiAdmin<Resume>("/admin/dashboard/summary");
}

export type FiltresInscriptions = {
  page?: number;
  limit?: number;
  statut?: string;
  recherche?: string;
  sprintId?: number;
};

export function inscriptions({
  page = 1,
  limit = 50,
  statut,
  recherche,
  sprintId,
}: FiltresInscriptions = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (statut) q.set("status", statut);
  if (recherche) q.set("search", recherche);
  if (sprintId !== undefined) q.set("sprintId", String(sprintId));
  return apiAdmin<Page<Inscription>>(`/admin/enrollments?${q}`);
}

export function inscription(id: number) {
  return apiAdmin<Inscription>(`/admin/enrollments/${id}`);
}

export function paiementsDeLInscription(id: number) {
  return apiAdmin<Paiement[]>(`/admin/enrollments/${id}/payments`);
}

export type FiltresPaiements = {
  page?: number;
  limit?: number;
  statut?: string;
  validationStatus?: string;
  collectedById?: number;
  reference?: string;
  sprintId?: number;
};

export function paiements({
  page = 1,
  limit = 50,
  statut,
  validationStatus,
  collectedById,
  reference,
  sprintId,
}: FiltresPaiements = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (statut) q.set("status", statut);
  if (validationStatus) q.set("validationStatus", validationStatus);
  if (collectedById !== undefined)
    q.set("collectedById", String(collectedById));
  if (reference) q.set("reference", reference);
  if (sprintId !== undefined) q.set("sprintId", String(sprintId));
  return apiAdmin<Page<Paiement>>(`/admin/payments?${q}`);
}

/* ── Sprints ─────────────────────────────────────────────────────────── */

export type NouveauSprint = {
  name: string;
  slug: string;
  description?: string;
  priceXof?: number;
  minimumPaymentXof?: number;
  duoPriceXof?: number | null;
  duoMinimumPaymentXof?: number | null;
  offers?: OffreSprint[];
  startAt: string;
  endAt: string;
  capacity?: number | null;
  city?: string | null;
  location?: string | null;
  format?: string | null;
  level?: string | null;
  modules?: string[] | null;
  status?: StatutSprint;
};

export type NotificationSprintResult = {
  kind:
    | "SCHEDULE_OR_LOCATION_UPDATED"
    | "PRICE_UPDATED"
    | "POSTPONED_OR_SUSPENDED"
    | "SESSION_REACTIVATED"
    | "SELECTION_SELECTED"
    | "SELECTION_WAITLIST";
  queued?: boolean;
  notificationId?: number;
  sentCount: number;
  failedCount: number;
  recipients: Array<{ email: string; name: string; sent: boolean }>;
};

export type SprintNotificationItem = {
  id: number;
  sprintId: number;
  kind: NotificationSprintResult["kind"];
  status: string;
  subject: string | null;
  htmlContent: string | null;
  note: string | null;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  recipients: Array<{ email: string; name: string; sent: boolean }>;
  createdAt: string;
  sprint: { id: number; name: string; slug: string };
};

export type SprintModifie = Partial<NouveauSprint> & {
  notifyParticipants?: boolean;
  notificationNote?: string;
};

export function sprints({
  page = 1,
  limit = 50,
  statut,
}: {
  page?: number;
  limit?: number;
  statut?: string;
} = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (statut) q.set("status", statut);
  return apiAdmin<Page<Sprint>>(`/admin/sprints?${q}`);
}

export function creerSprint(donnees: NouveauSprint) {
  return apiAdmin<Sprint>(`/sprints`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

export function sprint(id: number) {
  return apiAdmin<Sprint>(`/admin/sprints/${id}`);
}

export type SelectionEntry = {
  rank: number;
  enrollmentId: number;
  studentId: number;
  studentName: string;
  email: string;
  phone: string;
  plan: string;
  seats: number;
  status: string;
  totalAmountXof: number;
  paidXof: number;
  remainingXof: number;
  paidPercent: number;
  refundableTwoThirdsXof: number;
  firstPaidAt: string | null;
  createdAt: string;
};

export type SprintSelectionPayload = {
  sprint: Sprint;
  capacity: number | null;
  seatsUsed: number;
  seatsRemaining: number | null;
  selectedCount: number;
  waitlistCount: number;
  unpaidCount: number;
  totalRefundableTwoThirdsXof: number;
  group: "selected" | "waitlist" | "unpaid";
  items: SelectionEntry[];
  total: number;
  page: number;
  limit: number;
};

export function selectionSprint(
  id: number,
  {
    group = "selected",
    page = 1,
    limit = 50,
    search,
  }: {
    group?: "selected" | "waitlist" | "unpaid";
    page?: number;
    limit?: number;
    search?: string;
  } = {},
) {
  const q = new URLSearchParams({
    group,
    page: String(page),
    limit: String(limit),
  });
  if (search) q.set("search", search);
  return apiAdmin<SprintSelectionPayload>(
    `/admin/sprints/${id}/selection?${q}`,
    {
      cache: "no-store",
    },
  );
}

export function notifierSelectionSprint(
  id: number,
  opts?: { notifyParticipants?: boolean; note?: string },
) {
  return apiAdmin<
    Omit<SprintSelectionPayload, "sprint"> & {
      notifications: NotificationSprintResult[];
    }
  >(`/admin/sprints/${id}/selection/notify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(opts ?? {}),
  });
}

export function notificationsSprints({
  page = 1,
  limit = 50,
}: {
  page?: number;
  limit?: number;
} = {}) {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiAdmin<Page<SprintNotificationItem>>(
    `/admin/sprints/notifications?${q}`,
  );
}

export function modifierSprint(id: number, donnees: SprintModifie) {
  return apiAdmin<Sprint & { notification?: NotificationSprintResult | null }>(
    `/sprints/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(donnees),
      cache: "no-store",
    },
  );
}

export function supprimerSprint(id: number) {
  return apiAdmin<{ deleted: boolean }>(`/sprints/${id}`, {
    method: "DELETE",
    cache: "no-store",
  });
}

export function changeStatutSprint(
  id: number,
  statut: StatutSprint,
  opts?: { notifyParticipants?: boolean; notificationNote?: string },
) {
  return apiAdmin<Sprint & { notification?: NotificationSprintResult | null }>(
    `/sprints/${id}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: statut,
        ...(opts?.notifyParticipants !== undefined
          ? { notifyParticipants: opts.notifyParticipants }
          : {}),
        ...(opts?.notificationNote ? { notificationNote: opts.notificationNote } : {}),
      }),
    },
  );
}

/* ── Écritures ───────────────────────────────────────────────────────── */

export function changeStatut(id: number, statut: StatutInscription) {
  return apiAdmin<Inscription>(`/admin/enrollments/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: statut }),
  });
}

/**
 * Redemande son avis à Paystack sur un paiement. Même effet que `verify`,
 * mais déclenché par nous — utile quand un webhook s'est perdu.
 */
export function reverifie(id: number) {
  return apiAdmin<Paiement>(`/admin/payments/${id}/recheck`, {
    method: "POST",
  });
}

export function approuverPaiement(id: number) {
  return apiAdmin<Paiement>(`/admin/payments/${id}/approve`, {
    method: "POST",
  });
}

export function rejeterPaiement(id: number, reason?: string) {
  return apiAdmin<Paiement>(`/admin/payments/${id}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reason ? { reason } : {}),
  });
}

/* ── Équipe & Agents ─────────────────────────────────────────────────── */

export type PayloadUtilisateur = {
  name: string;
  email: string;
  password?: string;
  role?: "ADMIN" | "AGENT";
  isActive?: boolean;
  allSprintsAccess?: boolean;
  sprintIds?: number[];
  canCreateEnrollments?: boolean;
  canSearchEnrollments?: boolean;
  canViewSprintEnrollments?: boolean;
  canCollectCash?: boolean;
  canCollectMobileMoney?: boolean;
  canCollectPaystack?: boolean;
};

export function listeUtilisateurs() {
  return apiAdmin<Administrateur[]>("/admins");
}

export function detailUtilisateur(id: number) {
  return apiAdmin<Administrateur>(`/admins/${id}`);
}

export function creerUtilisateur(donnees: PayloadUtilisateur) {
  return apiAdmin<Administrateur>("/admins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

export function modifierUtilisateur(
  id: number,
  donnees: Partial<PayloadUtilisateur>,
) {
  return apiAdmin<Administrateur>(`/admins/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

/* ── Guichet Agent ───────────────────────────────────────────────────── */

export type SprintGuichet = Sprint & {
  seatsTaken: number;
  seatsRemaining: number | null;
};

export type ResumeGuichet = {
  pendingValidationCount: number;
  pendingValidationXof: number;
  approvedManualXof: number;
  paystackSuccessXof: number;
  rejectedCount: number;
};

export function sprintsGuichet() {
  return apiAdmin<SprintGuichet[]>("/agent/sprints");
}

export function inscriptionsGuichet(
  filtres: { sprintId?: number; q?: string; page?: number; limit?: number } = {},
) {
  const q = new URLSearchParams({
    page: String(filtres.page ?? 1),
    limit: String(filtres.limit ?? 30),
  });
  if (filtres.sprintId !== undefined) q.set("sprintId", String(filtres.sprintId));
  if (filtres.q) q.set("q", filtres.q);
  return apiAdmin<Page<Inscription>>(`/agent/enrollments?${q}`);
}

export function creerInscriptionGuichet(donnees: {
  sprintId: number;
  offerId?: number;
  plan?: "SINGLE" | "DUO";
  partnerFirstName?: string;
  partnerLastName?: string;
  partnerPhone?: string;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
}) {
  return apiAdmin<{ enrollment: Inscription }>("/agent/enrollments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

export function encaisserGuichet(donnees: {
  enrollmentId: number;
  amountXof: number;
  channel: Exclude<CanalPaiement, "PAYSTACK_ONLINE">;
  externalReference?: string;
  collectionNote?: string;
  provider?: string;
  phone?: string;
  partialTermsAccepted?: boolean;
}) {
  return apiAdmin<{
    paymentId?: number;
    reference: string;
    status: string;
    authorizationUrl?: string | null;
    validationStatus?: StatutValidationPaiement;
  }>("/agent/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

export function encaissementsGuichet(
  filtres: {
    sprintId?: number;
    status?: string;
    validationStatus?: string;
    page?: number;
    limit?: number;
  } = {},
) {
  const q = new URLSearchParams({
    page: String(filtres.page ?? 1),
    limit: String(filtres.limit ?? 30),
  });
  if (filtres.sprintId !== undefined) q.set("sprintId", String(filtres.sprintId));
  if (filtres.status) q.set("status", filtres.status);
  if (filtres.validationStatus)
    q.set("validationStatus", filtres.validationStatus);
  return apiAdmin<Page<Paiement> & { summary: ResumeGuichet }>(
    `/agent/payments?${q}`,
  );
}

export function contenuSite() {
  return apiAdmin<ContenuSiteAdmin>("/admin/site-content");
}

export function modifierContenuSite(donnees: ContenuSiteAdmin) {
  return apiAdmin<ContenuSiteAdmin>("/admin/site-content", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(donnees),
    cache: "no-store",
  });
}

export function deviseSite() {
  return apiAdmin<{ currencyLabel: string; currencyCode: string }>(
    "/admin/site-content/currency",
  );
}

export function modifierDeviseSite(donnees: {
  currencyLabel: string;
  currencyCode?: string;
}) {
  return apiAdmin<{ currencyLabel: string; currencyCode: string }>(
    "/admin/site-content/currency",
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(donnees),
      cache: "no-store",
    },
  );
}

/* ── Messages ────────────────────────────────────────────────────────── */

/**
 * Ce qu'on montre à l'administrateur quand un appel échoue.
 *
 * Il est développeur, donc on ne lui cache pas le code du back : c'est
 * l'information la plus utile pour comprendre. Mais on l'accompagne d'une
 * phrase en français, parce qu'un code seul ne dit pas quoi faire.
 */
export function traduitAdmin(cause: unknown): string {
  if (cause instanceof SansSession) {
    return "Session expirée. Reconnecte-toi.";
  }

  if (cause instanceof ErreurReseau) {
    return "L'API est injoignable. Vérifie que aidev.you-soft.com répond.";
  }

  if (!(cause instanceof ErreurApi)) {
    return "Erreur inattendue.";
  }

  switch (cause.code) {
    case "INVALID_CREDENTIALS":
      return "E-mail ou mot de passe incorrect.";
    case "UNAUTHORIZED":
      return "Session expirée. Reconnecte-toi.";
    case "FORBIDDEN":
      return "Accès refusé : permissions insuffisantes pour cette action.";
    case "INVALID_ENROLLMENT_TRANSITION":
      return "Ce changement de statut n'est pas autorisé depuis l'état actuel.";
    case "ENROLLMENT_NOT_SETTLED":
      return "Impossible de terminer une inscription qui n'est pas soldée.";
    case "ENROLLMENT_NOT_FOUND":
      return "Cette inscription n'existe pas.";
    case "PAYMENT_NOT_FOUND":
      return "Ce paiement n'existe pas.";
    case "PAYSTACK_VERIFY_FAILED":
    case "PAYSTACK_UNAVAILABLE":
      return "Paystack ne répond pas. Réessaie dans un instant.";
    case "SPRINT_SLUG_EXISTS":
      return "Ce slug existe déjà. Choisis-en un autre.";
    case "MINIMUM_EXCEEDS_PRICE":
      return "Le versement minimum ne peut pas dépasser le prix.";
    case "DUO_MINIMUM_WITHOUT_PRICE":
      return "Le minimum duo exige un prix duo.";
    case "DUO_MINIMUM_EXCEEDS_PRICE":
      return "Le minimum duo ne peut pas dépasser le prix duo.";
    case "INVALID_DATES":
      return "La date de fin doit être après la date de début.";
    case "INVALID_STATUS_TRANSITION":
      return "Ce changement de statut n'est pas autorisé depuis l'état actuel.";
    case "SPRINT_HAS_ENROLLMENTS":
      return "Des inscriptions existent : désactive ou termine le sprint au lieu de le supprimer.";
    case "SPRINT_NOT_FOUND":
      return "Ce sprint n'existe pas.";
    case "TOO_MANY_REQUESTS":
      return "Trop de requêtes. Patiente une minute avant de réessayer.";
    default:
      return cause.statusCode >= 500
        ? `Erreur serveur (${cause.code}).`
        : `${cause.message} (${cause.code})`;
  }
}
