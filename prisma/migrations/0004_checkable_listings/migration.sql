-- CreateEnum
CREATE TYPE "SiteStatus" AS ENUM ('UNKNOWN', 'UP', 'DOWN');

-- CreateEnum
CREATE TYPE "PriceCheck" AS ENUM ('FOUND', 'NOT_FOUND', 'UNREADABLE');

-- CreateEnum
CREATE TYPE "ReviewBasis" AS ENUM ('PAID', 'FREE_PLAN', 'TRIAL');

-- CreateEnum
CREATE TYPE "CorrectionStatus" AS ENUM ('OPEN', 'ACCEPTED', 'DECLINED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "followingSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "appeal" TEXT,
ADD COLUMN     "currencies" TEXT[],
ADD COLUMN     "dataRegions" TEXT[],
ADD COLUMN     "detailsConfirmedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "discontinuedAt" TIMESTAMP(3),
ADD COLUMN     "hiddenReason" TEXT,
ADD COLUMN     "integrations" TEXT[],
ADD COLUMN     "languages" TEXT[],
ADD COLUMN     "ownerProvenAt" TIMESTAMP(3),
ADD COLUMN     "paymentMethods" TEXT[],
ADD COLUMN     "priceCheck" "PriceCheck",
ADD COLUMN     "priceCheckedAt" TIMESTAMP(3),
ADD COLUMN     "pricingUrl" TEXT,
ADD COLUMN     "safeguards" TEXT[],
ADD COLUMN     "siteCheckedAt" TIMESTAMP(3),
ADD COLUMN     "siteDownSince" TIMESTAMP(3),
ADD COLUMN     "siteFailures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "siteStatus" "SiteStatus" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "teaser" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Review" ADD COLUMN     "basis" "ReviewBasis",
ADD COLUMN     "incentivised" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "repliedAt" TIMESTAMP(3),
ADD COLUMN     "reply" TEXT;

-- CreateTable
CREATE TABLE "View" (
    "productId" TEXT NOT NULL,
    "visitor" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "View_pkey" PRIMARY KEY ("productId","visitor","day")
);

-- CreateTable
CREATE TABLE "Follow" (
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Follow_pkey" PRIMARY KEY ("userId","productId")
);

-- CreateTable
CREATE TABLE "PriceChange" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "pricingModel" "PricingModel" NOT NULL,
    "startingPriceCents" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Correction" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "suggestion" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "status" "CorrectionStatus" NOT NULL DEFAULT 'OPEN',
    "response" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Correction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Follow_productId_idx" ON "Follow"("productId");

-- CreateIndex
CREATE INDEX "PriceChange_productId_createdAt_idx" ON "PriceChange"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "Correction_productId_createdAt_idx" ON "Correction"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "Correction_userId_idx" ON "Correction"("userId");

-- CreateIndex
CREATE INDEX "Product_siteCheckedAt_idx" ON "Product"("siteCheckedAt");

-- AddForeignKey
ALTER TABLE "View" ADD CONSTRAINT "View_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Follow" ADD CONSTRAINT "Follow_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceChange" ADD CONSTRAINT "PriceChange_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Correction" ADD CONSTRAINT "Correction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Existing listings were last confirmed when they were last edited, not today.
UPDATE "Product" SET "detailsConfirmedAt" = "updatedAt", "integrations" = '{}', "currencies" = '{}',
  "paymentMethods" = '{}', "dataRegions" = '{}', "safeguards" = '{}', "languages" = '{}';

-- Existing listings start their price history with the price they have now.
INSERT INTO "PriceChange" ("id", "productId", "pricingModel", "startingPriceCents", "createdAt")
SELECT 'pc_' || "id", "id", "pricingModel", "startingPriceCents", "launchAt" FROM "Product";

-- Lock the new tables too. See 0003_lock_tables.
ALTER TABLE "View" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Follow" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceChange" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Correction" ENABLE ROW LEVEL SECURITY;
