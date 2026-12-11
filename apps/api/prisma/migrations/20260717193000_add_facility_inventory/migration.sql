-- CreateEnum
CREATE TYPE "InventoryStatus" AS ENUM ('GOOD', 'FAIR', 'POOR', 'MAINTENANCE', 'LOST');

-- CreateTable
CREATE TABLE "FacilityInventory" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "amenityId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "status" "InventoryStatus" NOT NULL DEFAULT 'GOOD',
    "location" TEXT,
    "purchaseDate" TIMESTAMP(3),
    "warrantyExpiry" TIMESTAMP(3),
    "lastMaintenance" TIMESTAMP(3),
    "nextMaintenance" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacilityInventory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FacilityInventory_tenantId_idx" ON "FacilityInventory"("tenantId");

-- CreateIndex
CREATE INDEX "FacilityInventory_amenityId_idx" ON "FacilityInventory"("amenityId");

-- CreateIndex
CREATE INDEX "FacilityInventory_status_idx" ON "FacilityInventory"("status");

-- AddForeignKey
ALTER TABLE "FacilityInventory" ADD CONSTRAINT "FacilityInventory_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacilityInventory" ADD CONSTRAINT "FacilityInventory_amenityId_fkey" FOREIGN KEY ("amenityId") REFERENCES "Amenity"("id") ON DELETE SET NULL ON UPDATE CASCADE;