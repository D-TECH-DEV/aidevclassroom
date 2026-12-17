/**
 * Les formes que renvoie l'API sur les routes d'administration.
 *
 * Tout ce qui est ici vient de `docs/api/` — `authentication.md`,
 * `enrollments.md`, `dashboard.md` et `endpoints.md`. Rien n'est deviné :
 * un champ que la doc décrit en prose sans schéma est marqué optionnel, et
 * l'affichage ne s'appuie jamais dessus pour dire l'essentiel.
 */

/** `EnrollmentStatus` côté Prisma. */
export type StatutInscription =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED";

/** `PaymentStatus` côté Prisma. */
export type StatutPaiement = "PENDING" | "SUCCESS" | "FAILED" | "ABANDONED";

/** `PaymentChannel` côté Prisma. */
export type CanalPaiement =
  | "PAYSTACK_ONLINE"
  | "CASH"
  | "MOBILE_MONEY_AGENT"
  | "PAYSTACK_STUDENT"
  | "PAYSTACK_AGENT_PERSONAL";

/** `PaymentValidationStatus` côté Prisma. */
export type StatutValidationPaiement =
  | "NOT_REQUIRED"
  | "PENDING_ADMIN"
  | "APPROVED"
  | "REJECTED";

/**
 * Les transitions que l'API accepte. Proposer un bouton qui mène à un
 * `400 INVALID_ENROLLMENT_TRANSITION` serait une promesse en l'air : on
 * n'affiche que ce qui peut réussir.
 *
 * `COMPLETED` exige en plus un solde à zéro (`ENROLLMENT_NOT_SETTLED`),
 * ce que la liste ne peut pas dire — c'est vérifié à l'affichage.
 */
export const TRANSITIONS: Record<StatutInscription, StatutInscription[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  CANCELLED: [],
  COMPLETED: [],
};

/** `SprintStatus` côté Prisma. */
export type StatutSprint = "DRAFT" | "ACTIVE" | "INACTIVE" | "COMPLETED";

/**
 * Les transitions que l'API accepte (`SPRINT_TRANSITIONS` côté back).
 * « Lancer » = `DRAFT` → `ACTIVE` (ou `INACTIVE` → `ACTIVE`).
 */
export const TRANSITIONS_SPRINT: Record<StatutSprint, StatutSprint[]> = {
  DRAFT: ["ACTIVE", "INACTIVE", "COMPLETED"],
  ACTIVE: ["DRAFT", "INACTIVE", "COMPLETED"],
  INACTIVE: ["DRAFT", "ACTIVE", "COMPLETED"],
  COMPLETED: ["DRAFT", "ACTIVE", "INACTIVE"],
};

export type OffreSprint = {
  id?: number;
  code?: string;
  label: string;
  description?: string | null;
  seatsCount: number;
  priceXof: number;
  minimumPaymentXof: number;
  isActive?: boolean;
  sortOrder?: number;
};

export type Sprint = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  priceXof: number;
  minimumPaymentXof: number;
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
  status: StatutSprint;
  enrolledCount?: number;
  enrolledSeats?: number;
  hasEnrollments?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type FormateurAdmin = {
  id?: number;
  firstName: string;
  lastName: string | null;
  role: string;
  photoPath: string | null;
  badgePath: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  sortOrder?: number;
};

export type QuestionFaqAdmin = {
  id?: number;
  question: string;
  answer: string | null;
  sortOrder?: number;
};

export type ContenuSiteAdmin = {
  whatsappDisplay: string;
  whatsappHref: string;
  contactEmail?: string | null;
  currencyLabel?: string;
  currencyCode?: string;
  trainers: FormateurAdmin[];
  faqs: QuestionFaqAdmin[];
};

export type StatsCollecteAgent = {
  pendingCount: number;
  pendingAmountXof: number;
  approvedAmountXof: number;
  totalCollectedXof: number;
};

export type Administrateur = {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "AGENT" | string;
  isActive: boolean;
  allSprintsAccess?: boolean;
  canCreateEnrollments?: boolean;
  canSearchEnrollments?: boolean;
  canViewSprintEnrollments?: boolean;
  canCollectCash?: boolean;
  canCollectMobileMoney?: boolean;
  canCollectPaystack?: boolean;
  allowedSprintIds?: number[];
  sprints?: { id: number; name: string }[];
  collectionStats?: StatsCollecteAgent;
};

export type Connexion = {
  accessToken: string;
  expiresIn: string;
  admin: Administrateur;
};

export type Etudiant = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
};

export type SprintResume = {
  id: number;
  name: string;
  slug?: string;
};

export type Paiement = {
  id: number;
  amountXof: number;
  currency?: string;
  reference: string;
  receiptReference?: string;
  status: StatutPaiement;
  channel?: CanalPaiement;
  validationStatus?: StatutValidationPaiement;
  externalReference?: string | null;
  collectionNote?: string | null;
  rejectionReason?: string | null;
  collectedBy?: { id: number; name: string; email?: string } | null;
  validatedBy?: { id: number; name: string; email?: string } | null;
  validatedAt?: string | null;
  authorizationUrl?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  enrollment?: Inscription;
};

export type Inscription = {
  id: number;
  status: StatutInscription;
  plan?: "SINGLE" | "DUO";
  partnerFirstName?: string | null;
  partnerLastName?: string | null;
  partnerPhone?: string | null;
  totalAmountXof: number;
  /** Somme des paiements `SUCCESS`. Présent sur liste, détail et statut. */
  totalPaidXof?: number;
  /** `max(0, total − payé)`. Même présence. */
  remainingAmountXof?: number;
  partialTermsAcceptedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  student?: Etudiant;
  sprint?: SprintResume;
  payments?: Paiement[];
};

/** `GET /admin/dashboard/summary`. */
export type Resume = {
  totalStudents: number;
  activeSprints: number;
  totalEnrollments: number;
  totalCollectedXof: number;
  totalOutstandingXof: number;
  pendingPayments: { count: number; amountXof: number };
  recentEnrollments: Inscription[];
  recentPayments: Paiement[];
};

/* ── Affichage ───────────────────────────────────────────────────────── */

export const LIBELLE_INSCRIPTION: Record<StatutInscription, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  CANCELLED: "Annulée",
  COMPLETED: "Terminée",
};

export const LIBELLE_PAIEMENT: Record<StatutPaiement, string> = {
  PENDING: "En attente",
  SUCCESS: "Réussi",
  FAILED: "Échoué",
  ABANDONED: "Abandonné",
};

export const LIBELLE_CANAL_PAIEMENT: Record<CanalPaiement, string> = {
  PAYSTACK_ONLINE: "Paystack en ligne",
  CASH: "Espèces",
  MOBILE_MONEY_AGENT: "MoMo (compte agent)",
  PAYSTACK_STUDENT: "Paystack (adhérent)",
  PAYSTACK_AGENT_PERSONAL: "Paystack (compte agent)",
};

export const LIBELLE_VALIDATION_PAIEMENT: Record<
  StatutValidationPaiement,
  string
> = {
  NOT_REQUIRED: "Automatique",
  PENDING_ADMIN: "À valider",
  APPROVED: "Validé",
  REJECTED: "Rejeté",
};

export const LIBELLE_SPRINT: Record<StatutSprint, string> = {
  DRAFT: "Brouillon",
  ACTIVE: "Lancé",
  INACTIVE: "Inactif",
  COMPLETED: "Terminé",
};

/**
 * Le montant tel qu'on l'écrit partout : espace insécable fine entre les
 * milliers, et jamais de centimes — le XOF n'en a pas.
 */
export function montant(
  xof: number | undefined | null,
  devise = "FCFA",
): string {
  if (typeof xof !== "number" || !Number.isFinite(xof)) return "—";
  return `${xof.toLocaleString("fr-FR")} ${devise}`;
}

/** Une date lisible, ou un tiret. Jamais une date inventée. */
export function date(valeur: string | null | undefined): string {
  if (!valeur) return "—";
  const d = new Date(valeur);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Le nom complet d'un participant, sans inventer celui qui manque. */
export function nomEtudiant(etudiant: Etudiant | undefined): string {
  if (!etudiant) return "—";
  const complet = [etudiant.firstName, etudiant.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  return complet.length > 0 ? complet : etudiant.email;
}
