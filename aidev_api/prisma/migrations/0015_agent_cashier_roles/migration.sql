-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'AGENT';

-- CreateEnum
CREATE TYPE "PaymentChannel" AS ENUM (
  'PAYSTACK_ONLINE',
  'CASH',
  'MOBILE_MONEY_AGENT',
  'PAYSTACK_STUDENT',
  'PAYSTACK_AGENT_PERSONAL'
);

-- CreateEnum
CREATE TYPE "PaymentValidationStatus" AS ENUM (
  'NOT_REQUIRED',
  'PENDING_ADMIN',
  'APPROVED',
  'REJECTED'
);

-- AlterTable
ALTER TABLE "users"
  ADD COLUMN "all_sprints_access" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "can_create_enrollments" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "can_search_enrollments" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "can_view_sprint_enrollments" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "can_collect_cash" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "can_collect_mobile_money" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "can_collect_paystack" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "user_sprint_scopes" (
  "id" SERIAL NOT NULL,
  "user_id" INTEGER NOT NULL,
  "sprint_id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_sprint_scopes_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "enrollments"
  ADD COLUMN "created_by_id" INTEGER;

-- AlterTable
ALTER TABLE "payments"
  ADD COLUMN "channel" "PaymentChannel" NOT NULL DEFAULT 'PAYSTACK_ONLINE',
  ADD COLUMN "validation_status" "PaymentValidationStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
  ADD COLUMN "collected_by_id" INTEGER,
  ADD COLUMN "validated_by_id" INTEGER,
  ADD COLUMN "validated_at" TIMESTAMP(3),
  ADD COLUMN "external_reference" VARCHAR(120),
  ADD COLUMN "collection_note" VARCHAR(500),
  ADD COLUMN "rejection_reason" VARCHAR(500);

-- CreateIndex
CREATE UNIQUE INDEX "user_sprint_scopes_user_id_sprint_id_key" ON "user_sprint_scopes"("user_id", "sprint_id");
CREATE INDEX "user_sprint_scopes_sprint_id_idx" ON "user_sprint_scopes"("sprint_id");
CREATE INDEX "enrollments_created_by_id_idx" ON "enrollments"("created_by_id");
CREATE INDEX "payments_channel_idx" ON "payments"("channel");
CREATE INDEX "payments_validation_status_idx" ON "payments"("validation_status");
CREATE INDEX "payments_collected_by_id_idx" ON "payments"("collected_by_id");

-- AddForeignKey
ALTER TABLE "user_sprint_scopes"
  ADD CONSTRAINT "user_sprint_scopes_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_sprint_scopes"
  ADD CONSTRAINT "user_sprint_scopes_sprint_id_fkey"
  FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enrollments"
  ADD CONSTRAINT "enrollments_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_collected_by_id_fkey"
  FOREIGN KEY ("collected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_validated_by_id_fkey"
  FOREIGN KEY ("validated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
