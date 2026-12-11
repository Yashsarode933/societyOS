-- CreateEnum
CREATE TYPE "SecurityPatrolStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'MISSED');

-- CreateEnum
CREATE TYPE "SecurityPatrolShift" AS ENUM ('DAY', 'NIGHT', 'WEEKEND');

-- CreateTable
CREATE TABLE "SecurityPatrol" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "guardId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "shift" "SecurityPatrolShift" NOT NULL DEFAULT 'DAY',
    "status" "SecurityPatrolStatus" NOT NULL DEFAULT 'SCHEDULED',
    "checkInAt" TIMESTAMP(3),
    "checkOutAt" TIMESTAMP(3),
    "notes" TEXT,
    "route" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityPatrol_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SecurityPatrol_tenantId_idx" ON "SecurityPatrol"("tenantId");

-- CreateIndex
CREATE INDEX "SecurityPatrol_guardId_idx" ON "SecurityPatrol"("guardId");

-- CreateIndex
CREATE INDEX "SecurityPatrol_date_idx" ON "SecurityPatrol"("date");

-- CreateIndex
CREATE INDEX "SecurityPatrol_status_idx" ON "SecurityPatrol"("status");

-- AddForeignKey
ALTER TABLE "SecurityPatrol" ADD CONSTRAINT "SecurityPatrol_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SecurityPatrol" ADD CONSTRAINT "SecurityPatrol_guardId_fkey" FOREIGN KEY ("guardId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;