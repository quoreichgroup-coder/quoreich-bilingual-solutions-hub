-- CreateTable
CREATE TABLE "TeamMember" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "roleFr" VARCHAR(160) NOT NULL,
    "roleEn" VARCHAR(160) NOT NULL,
    "imageUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientReference" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "projectFr" VARCHAR(500),
    "projectEn" VARCHAR(500),
    "imageUrl" TEXT,
    "websiteUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "email" TEXT NOT NULL,
    "phones" TEXT[],
    "whatsapp" TEXT,
    "eamStatus" "SolutionStatus" NOT NULL DEFAULT 'IN_DEVELOPMENT',
    "needsAnalysisEnabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);


INSERT INTO "SiteSettings" ("id", "email", "phones", "updatedAt")
VALUES (1, 'quoreichgroup@gmail.com', ARRAY['+226 78 70 43 13', '+226 64 97 09 92'], CURRENT_TIMESTAMP);
