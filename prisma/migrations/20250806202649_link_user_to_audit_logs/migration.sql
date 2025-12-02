-- CreateTable
CREATE TABLE "public"."audit_logs" (
    "id" UUID NOT NULL,
    "tenant_id" TEXT,
    "user_id" UUID,
    "action" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'INFO',
    "details" JSONB,
    "correlation_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "public"."audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "public"."audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_level_idx" ON "public"."audit_logs"("level");

-- CreateIndex
CREATE INDEX "audit_logs_correlation_id_idx" ON "public"."audit_logs"("correlation_id");
