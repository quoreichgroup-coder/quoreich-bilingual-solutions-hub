CREATE TYPE "SolutionStatus" AS ENUM ('IDEA', 'IN_DEVELOPMENT', 'PILOT', 'AVAILABLE');
CREATE TYPE "SolutionCta" AS ENUM ('DEMO', 'CONTACT');

CREATE TABLE "Solution" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "nameFr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "summaryFr" VARCHAR(500) NOT NULL,
    "summaryEn" VARCHAR(500) NOT NULL,
    "audienceFr" VARCHAR(500) NOT NULL,
    "audienceEn" VARCHAR(500) NOT NULL,
    "problemFr" VARCHAR(2000) NOT NULL,
    "problemEn" VARCHAR(2000) NOT NULL,
    "valuePropFr" VARCHAR(2000) NOT NULL,
    "valuePropEn" VARCHAR(2000) NOT NULL,
    "featuresFr" TEXT[] NOT NULL,
    "featuresEn" TEXT[] NOT NULL,
    "benefitsFr" TEXT[] NOT NULL,
    "benefitsEn" TEXT[] NOT NULL,
    "status" "SolutionStatus" NOT NULL DEFAULT 'IN_DEVELOPMENT',
    "ctaType" "SolutionCta" NOT NULL DEFAULT 'DEMO',
    "imageUrl" TEXT,
    "seoTitleFr" TEXT,
    "seoTitleEn" TEXT,
    "seoDescriptionFr" VARCHAR(300),
    "seoDescriptionEn" VARCHAR(300),
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Solution_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Solution_slug_key" ON "Solution"("slug");
CREATE INDEX "Solution_published_featured_updatedAt_idx" ON "Solution"("published", "featured", "updatedAt");
