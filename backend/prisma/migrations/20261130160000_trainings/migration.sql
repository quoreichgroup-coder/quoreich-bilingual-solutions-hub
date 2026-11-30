-- CreateEnum
CREATE TYPE "TrainingLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "TrainingFormat" AS ENUM ('IN_PERSON', 'ONLINE', 'HYBRID');

-- CreateTable
CREATE TABLE "Training" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "titleFr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "summaryFr" VARCHAR(500) NOT NULL,
    "summaryEn" VARCHAR(500) NOT NULL,
    "audienceFr" VARCHAR(500) NOT NULL,
    "audienceEn" VARCHAR(500) NOT NULL,
    "objectivesFr" TEXT[],
    "objectivesEn" TEXT[],
    "syllabusFr" TEXT[],
    "syllabusEn" TEXT[],
    "durationFr" VARCHAR(100) NOT NULL,
    "durationEn" VARCHAR(100) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "level" "TrainingLevel" NOT NULL DEFAULT 'INTERMEDIATE',
    "format" "TrainingFormat" NOT NULL DEFAULT 'HYBRID',
    "priceLabel" VARCHAR(100),
    "nextSession" VARCHAR(120),
    "imageUrl" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Training_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Training_slug_key" ON "Training"("slug");

-- CreateIndex
CREATE INDEX "Training_published_featured_updatedAt_idx" ON "Training"("published", "featured", "updatedAt");

