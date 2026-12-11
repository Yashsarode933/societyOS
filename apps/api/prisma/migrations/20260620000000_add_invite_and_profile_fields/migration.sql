-- CreateEnum
CREATE TYPE "InviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

-- CreateTable
CREATE TABLE "Invite" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "invitedUserId" TEXT,
    "token" TEXT NOT NULL,
    "status" "InviteStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT now(),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    -- Role and address pre-filled for convenience
    "role" "Role" NOT NULL DEFAULT 'RESIDENT',
    "flatNumber" TEXT,
    "block" TEXT,
    "message" TEXT,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("id")
);

-- Add fields to User table for emergency contact and vehicle details
ALTER TABLE "User" ADD COLUMN     "emergencyContactName" TEXT;
ALTER TABLE "User" ADD COLUMN     "emergencyContactPhone" TEXT;
ALTER TABLE "User" ADD COLUMN     "emergencyContactRelation" TEXT;
ALTER TABLE "User" ADD COLUMN     "vehicleMake" TEXT;
ALTER TABLE "User" ADD COLUMN     "vehicleModel" TEXT;
ALTER TABLE "User" ADD COLUMN     "vehicleNumber" TEXT;
ALTER TABLE "User" ADD COLUMN     "vehicleColor" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Invite_email_tenantId_key" ON "Invite"("email", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Invite_token_key" ON "Invite"("token");

-- CreateIndex
CREATE INDEX "Invite_tenantId_idx" ON "Invite"("tenantId");

-- CreateIndex
CREATE INDEX "Invite_status_idx" ON "Invite"("status");

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_invitedById_fkey" FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_invitedUserId_fkey" FOREIGN KEY ("invitedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
