import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1731702000000 implements MigrationInterface {
  name = 'InitialMigration1731702000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create payment_links table
    await queryRunner.query(`
      CREATE TABLE "payment_links" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "merchant_id" character varying NOT NULL,
        "amount_usd" numeric(10,2) NOT NULL,
        "currency_from" character varying(3) NOT NULL,
        "currency_to" character varying(3) NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "expires_at" TIMESTAMP,
        "description" text,
        "webhook_url" character varying,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payment_links" PRIMARY KEY ("id")
      )
    `);

    // Create transactions table
    await queryRunner.query(`
      CREATE TABLE "transactions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "payment_link_id" uuid NOT NULL,
        "psp" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "amount_usd" numeric(10,2) NOT NULL,
        "amount_mxn" numeric(10,2) NOT NULL,
        "fees_total" numeric(10,2) NOT NULL,
        "psp_reference" character varying,
        "processed_at" TIMESTAMP,
        "error_message" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_transactions" PRIMARY KEY ("id")
      )
    `);

    // Create fee_rules table
    await queryRunner.query(`
      CREATE TABLE "fee_rules" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" character varying NOT NULL,
        "value" numeric(10,4) NOT NULL,
        "application_type" character varying NOT NULL DEFAULT 'ALWAYS',
        "applies_from_tx" integer,
        "applies_to_tx" integer,
        "applies_from_amount" numeric(10,2),
        "applies_to_amount" numeric(10,2),
        "priority" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "description" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_fee_rules" PRIMARY KEY ("id")
      )
    `);

    // Create psp_health table
    await queryRunner.query(`
      CREATE TABLE "psp_health" (
        "psp" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'HEALTHY',
        "last_failure_at" TIMESTAMP,
        "fail_count" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_psp_health" PRIMARY KEY ("psp")
      )
    `);

    // Create webhook_events table
    await queryRunner.query(`
      CREATE TABLE "webhook_events" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "payment_link_id" uuid NOT NULL,
        "event_type" character varying NOT NULL,
        "payload" json NOT NULL,
        "status" character varying NOT NULL DEFAULT 'PENDING',
        "attempts" integer NOT NULL DEFAULT 0,
        "next_retry_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_webhook_events" PRIMARY KEY ("id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "transactions" 
      ADD CONSTRAINT "FK_transaction_payment_link" 
      FOREIGN KEY ("payment_link_id") 
      REFERENCES "payment_links"("id") 
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "webhook_events" 
      ADD CONSTRAINT "FK_webhook_payment_link" 
      FOREIGN KEY ("payment_link_id") 
      REFERENCES "payment_links"("id") 
      ON DELETE CASCADE
    `);

    // Create indexes for better performance
    await queryRunner.query(
      `CREATE INDEX "IDX_payment_links_merchant_id" ON "payment_links" ("merchant_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_payment_links_status" ON "payment_links" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_payment_links_expires_at" ON "payment_links" ("expires_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_payment_link_id" ON "transactions" ("payment_link_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_psp" ON "transactions" ("psp")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transactions_status" ON "transactions" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fee_rules_type" ON "fee_rules" ("type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fee_rules_is_active" ON "fee_rules" ("is_active")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fee_rules_application_type" ON "fee_rules" ("application_type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fee_rules_priority" ON "fee_rules" ("priority")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webhook_events_payment_link_id" ON "webhook_events" ("payment_link_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webhook_events_status" ON "webhook_events" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webhook_events_next_retry_at" ON "webhook_events" ("next_retry_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "webhook_events" DROP CONSTRAINT "FK_webhook_payment_link"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_transaction_payment_link"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_webhook_events_next_retry_at"`);
    await queryRunner.query(`DROP INDEX "IDX_webhook_events_status"`);
    await queryRunner.query(`DROP INDEX "IDX_webhook_events_payment_link_id"`);
    await queryRunner.query(`DROP INDEX "IDX_fee_rules_priority"`);
    await queryRunner.query(`DROP INDEX "IDX_fee_rules_application_type"`);
    await queryRunner.query(`DROP INDEX "IDX_fee_rules_is_active"`);
    await queryRunner.query(`DROP INDEX "IDX_fee_rules_type"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_status"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_psp"`);
    await queryRunner.query(`DROP INDEX "IDX_transactions_payment_link_id"`);
    await queryRunner.query(`DROP INDEX "IDX_payment_links_expires_at"`);
    await queryRunner.query(`DROP INDEX "IDX_payment_links_status"`);
    await queryRunner.query(`DROP INDEX "IDX_payment_links_merchant_id"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "webhook_events"`);
    await queryRunner.query(`DROP TABLE "psp_health"`);
    await queryRunner.query(`DROP TABLE "fee_rules"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TABLE "payment_links"`);
  }
}
