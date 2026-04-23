-- CreateTable
CREATE TABLE "VehicleInsurancePolicy" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "insurer" TEXT NOT NULL,
    "policyNumber" TEXT NOT NULL,
    "insuranceType" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "cost" DECIMAL(10,2) NOT NULL,
    "fileUrl" TEXT,
    "fileName" TEXT,
    "fileMimeType" TEXT,
    "fileSize" INTEGER,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleInsurancePolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VehicleInsurancePolicy_vehicleId_idx" ON "VehicleInsurancePolicy"("vehicleId");

-- CreateIndex
CREATE INDEX "VehicleInsurancePolicy_endDate_idx" ON "VehicleInsurancePolicy"("endDate");

-- CreateIndex
CREATE INDEX "VehicleInsurancePolicy_isActive_idx" ON "VehicleInsurancePolicy"("isActive");

-- AddForeignKey
ALTER TABLE "VehicleInsurancePolicy" ADD CONSTRAINT "VehicleInsurancePolicy_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
