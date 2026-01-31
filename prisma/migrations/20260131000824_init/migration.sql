-- CreateTable
CREATE TABLE "configurations" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "sheet_url" TEXT,
    "sheet_id" TEXT,
    "drive_folder_url" TEXT,
    "drive_folder_id" TEXT,
    "column_mapping" JSONB NOT NULL DEFAULT '{}',
    "file_naming_template" TEXT NOT NULL DEFAULT 'Contrato_{{CNPJ}}_{{DATA}}.docx',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "templates" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "file_data" BYTEA NOT NULL,
    "placeholders" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "operations" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "template_id" TEXT,
    "source_name" TEXT,
    "destination_url" TEXT,
    "data_snapshot" JSONB,
    "status" TEXT NOT NULL,
    "error_message" TEXT,
    "processing_ms" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "operations_user_id_created_at_idx" ON "operations"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "operations_type_idx" ON "operations"("type");

-- AddForeignKey
ALTER TABLE "operations" ADD CONSTRAINT "operations_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
