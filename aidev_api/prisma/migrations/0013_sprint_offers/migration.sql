-- CreateTable: sprint_offers
CREATE TABLE "sprint_offers" (
    "id" SERIAL NOT NULL,
    "sprint_id" INTEGER NOT NULL,
    "code" VARCHAR(60) NOT NULL,
    "label" VARCHAR(80) NOT NULL,
    "description" VARCHAR(200),
    "seats_count" INTEGER NOT NULL DEFAULT 1,
    "price_xof" INTEGER NOT NULL,
    "minimum_payment_xof" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sprint_offers_pkey" PRIMARY KEY ("id")
);

-- AlterTable: enrollments
ALTER TABLE "enrollments"
    ADD COLUMN "offer_id" INTEGER,
    ADD COLUMN "offer_label" VARCHAR(80),
    ADD COLUMN "seats_count" INTEGER NOT NULL DEFAULT 1;

-- Backfill seats_count for existing DUO enrollments
UPDATE "enrollments"
SET "seats_count" = 2,
    "offer_label" = 'Duo'
WHERE "plan" = 'DUO';

UPDATE "enrollments"
SET "offer_label" = 'Solo'
WHERE "plan" = 'SINGLE';

-- Backfill sprint_offers from existing sprints (Solo + optional Duo)
INSERT INTO "sprint_offers" (
    "sprint_id",
    "code",
    "label",
    "seats_count",
    "price_xof",
    "minimum_payment_xof",
    "is_active",
    "sort_order",
    "created_at",
    "updated_at"
)
SELECT
    s."id",
    'solo',
    'Solo',
    1,
    s."price_xof",
    s."minimum_payment_xof",
    true,
    0,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "sprints" s;

INSERT INTO "sprint_offers" (
    "sprint_id",
    "code",
    "label",
    "seats_count",
    "price_xof",
    "minimum_payment_xof",
    "is_active",
    "sort_order",
    "created_at",
    "updated_at"
)
SELECT
    s."id",
    'duo',
    'Duo',
    2,
    s."duo_price_xof",
    COALESCE(s."duo_minimum_payment_xof", s."minimum_payment_xof"),
    true,
    1,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "sprints" s
WHERE s."duo_price_xof" IS NOT NULL;

-- Link existing enrollments to their corresponding sprint_offers row
UPDATE "enrollments" e
SET "offer_id" = o."id"
FROM "sprint_offers" o
WHERE o."sprint_id" = e."sprint_id"
  AND (
    (e."plan" = 'DUO' AND o."code" = 'duo')
    OR (e."plan" = 'SINGLE' AND o."code" = 'solo')
  );

-- CreateIndex
CREATE UNIQUE INDEX "sprint_offers_sprint_id_code_key" ON "sprint_offers"("sprint_id", "code");
CREATE INDEX "sprint_offers_sprint_id_is_active_sort_order_idx" ON "sprint_offers"("sprint_id", "is_active", "sort_order");
CREATE INDEX "enrollments_offer_id_idx" ON "enrollments"("offer_id");

-- AddForeignKey
ALTER TABLE "sprint_offers"
    ADD CONSTRAINT "sprint_offers_sprint_id_fkey"
    FOREIGN KEY ("sprint_id") REFERENCES "sprints"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enrollments"
    ADD CONSTRAINT "enrollments_offer_id_fkey"
    FOREIGN KEY ("offer_id") REFERENCES "sprint_offers"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
