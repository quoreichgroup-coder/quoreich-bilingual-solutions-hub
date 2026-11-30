CREATE TYPE "ContactInquiryType" AS ENUM ('GENERAL', 'DEMO', 'QUOTE', 'PARTNERSHIP');
CREATE TYPE "ContactInquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED', 'SPAM');
CREATE TYPE "ContactNotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

CREATE TABLE "contact_requests" (
    "id" SERIAL NOT NULL,
    "fullName" VARCHAR(100) NOT NULL,
    "company" VARCHAR(120) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(30),
    "country" VARCHAR(80) NOT NULL,
    "inquiryType" "ContactInquiryType" NOT NULL,
    "topic" VARCHAR(120),
    "message" VARCHAR(2000) NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ContactInquiryStatus" NOT NULL DEFAULT 'NEW',
    "notificationStatus" "ContactNotificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "contact_requests_status_createdAt_idx" ON "contact_requests"("status", "createdAt");
CREATE INDEX "contact_requests_notificationStatus_idx" ON "contact_requests"("notificationStatus");
