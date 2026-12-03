CREATE TABLE "BillingAccount" (
  "tenantId" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "subscriptionId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'FREE',
  "paidUntil" TIMESTAMP(3),
  "uploadedBytes" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BillingAccount_pkey" PRIMARY KEY ("tenantId"),
  CONSTRAINT "BillingAccount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "BillingAccount_reference_key" ON "BillingAccount"("reference");
CREATE UNIQUE INDEX "BillingAccount_subscriptionId_key" ON "BillingAccount"("subscriptionId");
