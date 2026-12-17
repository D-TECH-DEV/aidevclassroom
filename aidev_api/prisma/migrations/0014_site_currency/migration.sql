-- AlterTable: site_settings
ALTER TABLE "site_settings"
    ADD COLUMN "currency_label" VARCHAR(16) NOT NULL DEFAULT 'FCFA',
    ADD COLUMN "currency_code" VARCHAR(10) NOT NULL DEFAULT 'XOF';
