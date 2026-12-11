-- CreateEnum
CREATE TYPE "ParkingType" AS ENUM ('RESIDENT', 'VISITOR', 'HANDICAPPED', 'TWO_WHEELER');

-- CreateTable
CREATE TABLE "ParkingSlot" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "slotNumber" TEXT NOT NULL,
    "type" "ParkingType" NOT NULL DEFAULT 'RESIDENT',
    "isOccupied" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT,
    "vehicleMake" TEXT,
    "vehicleModel" TEXT,
    "vehicleNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ParkingSlot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ParkingSlot_tenantId_idx" ON "ParkingSlot"("tenantId");

-- CreateIndex
CREATE INDEX "ParkingSlot_userId_idx" ON "ParkingSlot"("userId");

-- CreateIndex
CREATE INDEX "ParkingSlot_slotNumber_idx" ON "ParkingSlot"("slotNumber");

-- AddForeignKey
ALTER TABLE "ParkingSlot" ADD CONSTRAINT "ParkingSlot_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSlot" ADD CONSTRAINT "ParkingSlot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
