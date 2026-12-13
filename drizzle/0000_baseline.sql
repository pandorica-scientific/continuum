-- GENERATED FILE — DO NOT EDIT.
--
-- Written by `npm run db:baseline` from the Drizzle schema in
-- src/lib/server/db/schema/. Everything above the appendix below is drizzle-kit's
-- output; everything in the appendix is exported from those same modules,
-- because drizzle-kit models tables, columns, indexes and foreign keys and
-- nothing else.
--
-- Change the schema in TypeScript and re-run the script. Editing this file by
-- hand puts it out of step with the modules, and
-- tests/unit/baseline-composition.test.ts fails when that happens.

CREATE TABLE "currency" (
	"code" text PRIMARY KEY NOT NULL,
	"exponent" integer NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "currency_rate" (
	"code" text NOT NULL,
	"day" date NOT NULL,
	"rate" numeric(14, 6) NOT NULL,
	CONSTRAINT "currency_rate_code_day_pk" PRIMARY KEY("code","day")
);
--> statement-breakpoint
CREATE TABLE "api_token" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"access" text DEFAULT 'read' NOT NULL,
	"areas" text[],
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "enrollment_token" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	CONSTRAINT "enrollment_token_person_id_unique" UNIQUE("person_id")
);
--> statement-breakpoint
CREATE TABLE "person" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"initials" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"birth_year" integer,
	"citizenship" text,
	"password_hash" text,
	"auth_generation" integer DEFAULT 0 NOT NULL,
	"deactivated_at" timestamp with time zone,
	"overview_layout" jsonb,
	"tax_view" jsonb,
	"theme" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"auth_generation" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "setup_claim" (
	"claimed" boolean PRIMARY KEY NOT NULL,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"photo" text,
	"organisation" text,
	"job_title" text,
	"phone" text,
	"email" text,
	"address" text,
	"notes" text,
	"category" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"shelf_id" uuid NOT NULL,
	"type" text DEFAULT 'other' NOT NULL,
	"note" text,
	"stored_name" text,
	"ext" text DEFAULT 'PDF' NOT NULL,
	"added_on" date NOT NULL,
	"expires_on" date,
	"expiry_verb" text DEFAULT 'expires' NOT NULL,
	"period_on" date,
	"period_end_on" date,
	"country" text,
	"content_hash" text,
	"lane_id" uuid
);
--> statement-breakpoint
CREATE TABLE "document_identity" (
	"document_id" uuid PRIMARY KEY NOT NULL,
	"kind" text DEFAULT 'other' NOT NULL,
	"country" text,
	"number" text,
	"issued_on" date,
	"issuer" text
);
--> statement-breakpoint
CREATE TABLE "document_identity_number" (
	"document_id" uuid NOT NULL,
	"ordinal" integer NOT NULL,
	"label" text NOT NULL,
	"value" text NOT NULL,
	CONSTRAINT "document_identity_number_document_id_ordinal_pk" PRIMARY KEY("document_id","ordinal")
);
--> statement-breakpoint
CREATE TABLE "document_text" (
	"document_id" uuid PRIMARY KEY NOT NULL,
	"engine" text NOT NULL,
	"engine_version" text NOT NULL,
	"languages" text NOT NULL,
	"mean_confidence" real,
	"extracted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"complete" boolean DEFAULT true NOT NULL,
	"pages_extracted" integer
);
--> statement-breakpoint
CREATE TABLE "document_text_chunk" (
	"document_id" uuid NOT NULL,
	"ordinal" integer NOT NULL,
	"page_no" integer,
	"source" text NOT NULL,
	"text" text NOT NULL,
	CONSTRAINT "document_text_chunk_document_id_ordinal_pk" PRIMARY KEY("document_id","ordinal")
);
--> statement-breakpoint
CREATE TABLE "document_type" (
	"key" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"builtin" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"reminder_days" integer
);
--> statement-breakpoint
CREATE TABLE "shelf" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"emoji" text DEFAULT '🗂️' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"system" boolean DEFAULT false NOT NULL,
	"template" text NOT NULL,
	"unit" text NOT NULL,
	"question" text NOT NULL,
	"lane_seeds" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shelf_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "shelf_type" (
	"shelf_id" uuid NOT NULL,
	"type" text NOT NULL,
	"ordinal" integer NOT NULL,
	CONSTRAINT "shelf_type_shelf_id_type_pk" PRIMARY KEY("shelf_id","type")
);
--> statement-breakpoint
CREATE TABLE "subject" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '🏠' NOT NULL,
	"shelf_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	"active_from" date,
	"active_to" date,
	CONSTRAINT "subject_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "tag" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"normalised_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tag_normalised_name_unique" UNIQUE("normalised_name")
);
--> statement-breakpoint
CREATE TABLE "engagement" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"role" text,
	"starts_on" date,
	"ends_on" date,
	"document_id" uuid
);
--> statement-breakpoint
CREATE TABLE "lane" (
	"id" uuid PRIMARY KEY NOT NULL,
	"entity_id" uuid NOT NULL,
	"person_id" uuid,
	"label" text NOT NULL,
	"cadence" text NOT NULL,
	"every" integer DEFAULT 1 NOT NULL,
	"conditions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"accepted_count" integer DEFAULT 0 NOT NULL,
	"corrected_count" integer DEFAULT 0 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organisation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'other' NOT NULL,
	"emoji" text DEFAULT '🏛️' NOT NULL,
	"country" text,
	"notes" text,
	"shelf_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_link" (
	"contact_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	CONSTRAINT "contact_link_contact_id_target_id_pk" PRIMARY KEY("contact_id","target_id")
);
--> statement-breakpoint
CREATE TABLE "document_link" (
	"document_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	CONSTRAINT "document_link_document_id_target_id_pk" PRIMARY KEY("document_id","target_id")
);
--> statement-breakpoint
CREATE TABLE "entity" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tag_link" (
	"tag_id" uuid NOT NULL,
	"target_id" uuid NOT NULL,
	CONSTRAINT "tag_link_tag_id_target_id_pk" PRIMARY KEY("tag_id","target_id")
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '🏦' NOT NULL,
	"bank" text NOT NULL,
	"kind" text DEFAULT 'current' NOT NULL,
	"currency" text NOT NULL,
	"owner_person_id" uuid,
	"organisation_id" uuid,
	"numbers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"balance_minor" bigint DEFAULT 0 NOT NULL,
	"balance_on" date,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank" (
	"key" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"emoji" text DEFAULT '🏦' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category" (
	"id" text PRIMARY KEY NOT NULL,
	"group_key" text NOT NULL,
	"name" text NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"is_catch_all" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "category_group" (
	"key" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"color_token" text NOT NULL,
	"role" text DEFAULT 'expense' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_file" (
	"id" uuid PRIMARY KEY NOT NULL,
	"filename" text NOT NULL,
	"bank" text NOT NULL,
	"format" text NOT NULL,
	"account_id" uuid,
	"content_hash" text NOT NULL,
	"stored_name" text,
	"rows_read" integer DEFAULT 0 NOT NULL,
	"rows_added" integer DEFAULT 0 NOT NULL,
	"rows_duplicate" integer DEFAULT 0 NOT NULL,
	"rows_paired" integer DEFAULT 0 NOT NULL,
	"acknowledged_at" timestamp with time zone,
	"source_method" text NOT NULL,
	"proof_class" text NOT NULL,
	"ledger_model" text,
	"currency" text NOT NULL,
	"opening_balance_minor" bigint,
	"closing_balance_minor" bigint,
	"stated_credit_total_minor" bigint,
	"stated_debit_total_minor" bigint,
	"stated_row_count" integer,
	"reconciliation" jsonb,
	"document_id" uuid,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "import_file_content_hash_unique" UNIQUE("content_hash")
);
--> statement-breakpoint
CREATE TABLE "import_profile" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"bank" text,
	"source" text NOT NULL,
	"encoding" text,
	"delimiter" text,
	"signature" text NOT NULL,
	"headers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"mapping" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"origin" text DEFAULT 'user' NOT NULL,
	"filename_pattern" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rule" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"provenance" text DEFAULT 'learned' NOT NULL,
	"conditions" jsonb NOT NULL,
	"category_id" text,
	"accepted_count" integer DEFAULT 0 NOT NULL,
	"corrected_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rule_tag" (
	"rule_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "rule_tag_rule_id_tag_id_pk" PRIMARY KEY("rule_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "transaction" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"booked_on" date NOT NULL,
	"value_on" date,
	"amount_minor" bigint NOT NULL,
	"fee_minor" bigint,
	"currency" text NOT NULL,
	"balance_after_minor" bigint,
	"original_amount_minor" bigint,
	"original_currency" text,
	"counterparty" text,
	"counterparty_account" text,
	"variable_symbol" text,
	"constant_symbol" text,
	"specific_symbol" text,
	"description" text,
	"bank_ref" text,
	"dedup_fingerprint" text NOT NULL,
	"fingerprint_version" integer DEFAULT 1 NOT NULL,
	"category_id" text,
	"suggested_category_id" text,
	"review_state" text DEFAULT 'needs_review' NOT NULL,
	"review_reason" text,
	"import_file_id" uuid,
	"source_method" text,
	"proof_class" text,
	"transfer_to_account_id" uuid,
	"transfer_to_untracked" boolean DEFAULT false NOT NULL,
	"transfer_pair_id" uuid
);
--> statement-breakpoint
CREATE TABLE "transaction_fingerprint_alias" (
	"account_id" uuid NOT NULL,
	"fingerprint" text NOT NULL,
	"transaction_id" uuid NOT NULL,
	CONSTRAINT "transaction_fingerprint_alias_account_id_fingerprint_pk" PRIMARY KEY("account_id","fingerprint")
);
--> statement-breakpoint
CREATE TABLE "transaction_split" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"amount_minor" bigint NOT NULL,
	"category_id" text,
	"note" text,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfer_pair" (
	"id" uuid PRIMARY KEY NOT NULL,
	"out_transaction_id" uuid NOT NULL,
	"in_transaction_id" uuid NOT NULL,
	"state" text DEFAULT 'auto' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfer_pair_leg" (
	"transaction_id" uuid PRIMARY KEY NOT NULL,
	"pair_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"size_label" text DEFAULT '' NOT NULL,
	"kind" text NOT NULL,
	"currency" text DEFAULT 'CZK' NOT NULL,
	"value_minor" bigint DEFAULT 0 NOT NULL,
	"valued_on" date,
	"money_in_minor" bigint DEFAULT 0 NOT NULL,
	"bought_year" integer,
	"owner_person_id" uuid,
	"images" jsonb DEFAULT '{"photos":[]}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property_bill" (
	"id" uuid PRIMARY KEY NOT NULL,
	"property_id" uuid NOT NULL,
	"label" text NOT NULL,
	"amount_minor" bigint DEFAULT 0 NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"document_id" uuid
);
--> statement-breakpoint
CREATE TABLE "property_opening" (
	"property_id" uuid PRIMARY KEY NOT NULL,
	"purchased_on" date,
	"price_minor" bigint DEFAULT 0 NOT NULL,
	"costs_minor" bigint DEFAULT 0 NOT NULL,
	"deposit_minor" bigint DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'CZK' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property_valuation" (
	"id" uuid PRIMARY KEY NOT NULL,
	"property_id" uuid NOT NULL,
	"valued_on" date NOT NULL,
	"value_minor" bigint NOT NULL,
	"currency" text NOT NULL,
	"source" text DEFAULT 'estimate' NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenancy" (
	"id" uuid PRIMARY KEY NOT NULL,
	"property_id" uuid NOT NULL,
	"tenant_name" text NOT NULL,
	"rent_minor" bigint DEFAULT 0 NOT NULL,
	"deposit_minor" bigint DEFAULT 0 NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"renewal_notice_on" date
);
--> statement-breakpoint
CREATE TABLE "loan" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"lender" text DEFAULT '' NOT NULL,
	"kind" text DEFAULT 'mortgage' NOT NULL,
	"currency" text DEFAULT 'CZK' NOT NULL,
	"principal_minor" bigint NOT NULL,
	"owed_minor" bigint NOT NULL,
	"owed_on" date,
	"owner_person_id" uuid,
	"starts_on" date,
	"ends_on" date,
	"regime" text DEFAULT 'fixed_period' NOT NULL,
	"day_count" text DEFAULT '30/360' NOT NULL,
	"accrual_style" text DEFAULT 'payment' NOT NULL,
	"payment_day" integer,
	"interest_deductible" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loan_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"loan_id" uuid NOT NULL,
	"happened_on" date NOT NULL,
	"kind" text NOT NULL,
	"amount_minor" bigint NOT NULL,
	"interest_minor" bigint,
	"note" text,
	"transaction_id" uuid
);
--> statement-breakpoint
CREATE TABLE "loan_fixation_period" (
	"id" uuid PRIMARY KEY NOT NULL,
	"loan_id" uuid NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"annual_rate_pct" numeric(6, 3) NOT NULL,
	"payment_minor" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loan_property" (
	"id" uuid PRIMARY KEY NOT NULL,
	"loan_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"share_pct" numeric(6, 3)
);
--> statement-breakpoint
CREATE TABLE "broker_import_state" (
	"id" text PRIMARY KEY NOT NULL,
	"latest_generated_at" timestamp with time zone NOT NULL,
	"currency" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "broker_operation" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"ticker" text,
	"happened_at" timestamp with time zone NOT NULL,
	"amount_minor" bigint NOT NULL,
	"currency" text NOT NULL,
	"comment" text,
	"position_id" text
);
--> statement-breakpoint
CREATE TABLE "broker_position" (
	"id" text PRIMARY KEY NOT NULL,
	"ticker" text NOT NULL,
	"purchase_value_minor" bigint,
	"sale_value_minor" bigint,
	"currency" text NOT NULL,
	"opened_at" timestamp with time zone NOT NULL,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "holding" (
	"id" uuid PRIMARY KEY NOT NULL,
	"ticker" text NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'STOCK' NOT NULL,
	"units" numeric(18, 6) NOT NULL,
	"value_minor" bigint NOT NULL,
	"currency" text NOT NULL,
	"net_profit_pct" numeric(9, 2),
	"valued_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "net_worth_snapshot" (
	"day" date PRIMARY KEY NOT NULL,
	"value_minor" bigint NOT NULL,
	"currency" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio_snapshot" (
	"day" date PRIMARY KEY NOT NULL,
	"value_minor" bigint NOT NULL,
	"currency" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calendar_account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"label" text NOT NULL,
	"remote_cal_id" text,
	"remote_cal_name" text,
	"credential" text NOT NULL,
	"cursor" text,
	"last_sync_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calendar_conflict" (
	"id" uuid PRIMARY KEY NOT NULL,
	"local_key" text NOT NULL,
	"account_id" uuid NOT NULL,
	"detected_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ours" jsonb NOT NULL,
	"theirs" jsonb NOT NULL,
	"resolution" text NOT NULL,
	"acknowledged_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "calendar_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"notes" text,
	"category" text,
	"all_day" boolean DEFAULT false NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"tz" text NOT NULL,
	"rrule" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "calendar_event_exception" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"recurrence_id" text NOT NULL,
	"cancelled" boolean DEFAULT false NOT NULL,
	"title" text,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"notes" text,
	"category" text,
	"all_day" boolean,
	"tz" text
);
--> statement-breakpoint
CREATE TABLE "calendar_sync_link" (
	"local_key" text NOT NULL,
	"account_id" uuid NOT NULL,
	"remote_id" text NOT NULL,
	"remote_etag" text,
	"pushed_hash" text,
	"seen_hash" text,
	"suppressed_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "calendar_sync_link_local_key_account_id_pk" PRIMARY KEY("local_key","account_id")
);
--> statement-breakpoint
CREATE TABLE "salary_attribution" (
	"id" uuid PRIMARY KEY NOT NULL,
	"match_key" text NOT NULL,
	"person_id" uuid NOT NULL,
	"account_id" uuid,
	"created_on" date DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "salary_entry" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"period_month" text NOT NULL,
	"gross_minor" bigint,
	"net_minor" bigint,
	"bonus_minor" bigint,
	"currency" text NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"document_id" uuid,
	"transaction_id" uuid,
	"amount_overridden" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "equity_grant" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"engagement_id" uuid,
	"ticker" text NOT NULL,
	"currency" text NOT NULL,
	"granted_on" date NOT NULL,
	"total_units" numeric(18, 6) NOT NULL,
	"label" text,
	"document_id" uuid,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "equity_tranche" (
	"id" uuid PRIMARY KEY NOT NULL,
	"grant_id" uuid NOT NULL,
	"vests_on" date NOT NULL,
	"units" numeric(18, 6) NOT NULL,
	"settled_on" date,
	"delivered_units" numeric(18, 6),
	"withheld_units" numeric(18, 6),
	"sold_units" numeric(18, 6) DEFAULT '0' NOT NULL,
	"moved_units" numeric(18, 6) DEFAULT '0' NOT NULL,
	"forfeited_on" date,
	"on_payslip" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "security_price" (
	"ticker" text NOT NULL,
	"day" date NOT NULL,
	"close_minor" bigint NOT NULL,
	"currency" text NOT NULL,
	"source" text NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "security_price_ticker_day_pk" PRIMARY KEY("ticker","day")
);
--> statement-breakpoint
CREATE TABLE "tax_filing_override" (
	"id" uuid PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"country" text NOT NULL,
	"person_id" uuid,
	"expected" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_residence" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"year" integer NOT NULL,
	"country" text NOT NULL,
	"from_on" date,
	"to_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_statement" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"year" integer NOT NULL,
	"country" text NOT NULL,
	"currency" text NOT NULL,
	"gross_income_minor" bigint NOT NULL,
	"tax_paid_minor" bigint NOT NULL,
	"role" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tax_statement_line" (
	"id" uuid PRIMARY KEY NOT NULL,
	"statement_id" uuid NOT NULL,
	"label" text NOT NULL,
	"amount_minor" bigint NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"subject_id" uuid,
	"state" text DEFAULT 'queued' NOT NULL,
	"filename" text,
	"blob" text,
	"byte_size" integer DEFAULT 0 NOT NULL,
	"claimed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"result" jsonb,
	"error" text,
	"queued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "bottle" (
	"id" uuid PRIMARY KEY NOT NULL,
	"collection_id" uuid NOT NULL,
	"type" text NOT NULL,
	"producer" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"vintage" integer,
	"age_years" integer,
	"country" char(2),
	"region" text DEFAULT '' NOT NULL,
	"grape_or_cask" text DEFAULT '' NOT NULL,
	"abv" numeric(4, 1),
	"size_ml" integer,
	"photo" text,
	"label_photo" text,
	"barcode" text,
	"drink_from" integer,
	"drink_to" integer,
	"owned" integer DEFAULT 0 NOT NULL,
	"opened" integer DEFAULT 0 NOT NULL,
	"bought_on" date,
	"bought_where" text DEFAULT '' NOT NULL,
	"bought_minor" bigint,
	"bought_currency" text,
	"transaction_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collection" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '🍷' NOT NULL,
	"question" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "collection_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "place" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"country" char(2) NOT NULL,
	"region" text,
	"kind" text NOT NULL,
	"importance" integer NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"sort_order" integer NOT NULL,
	"retired" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe" (
	"id" uuid PRIMARY KEY NOT NULL,
	"category_id" uuid NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"servings" integer DEFAULT 2 NOT NULL,
	"minutes" integer,
	"photo" text,
	"art" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_category" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '' NOT NULL,
	"series" text DEFAULT '--series-r1' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredient" (
	"id" uuid PRIMARY KEY NOT NULL,
	"recipe_id" uuid NOT NULL,
	"ordinal" integer DEFAULT 0 NOT NULL,
	"quantity" numeric(10, 3),
	"unit" text DEFAULT '' NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_step" (
	"id" uuid PRIMARY KEY NOT NULL,
	"recipe_id" uuid NOT NULL,
	"ordinal" integer DEFAULT 0 NOT NULL,
	"body" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_tag" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"series" text NOT NULL,
	CONSTRAINT "recipe_tag_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "recipe_tag_link" (
	"recipe_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "recipe_tag_link_recipe_id_tag_id_pk" PRIMARY KEY("recipe_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "sight_visit" (
	"id" uuid PRIMARY KEY NOT NULL,
	"place_id" text NOT NULL,
	"year" integer NOT NULL,
	"seen_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sight_visit_place_id_unique" UNIQUE("place_id")
);
--> statement-breakpoint
CREATE TABLE "tasting" (
	"id" uuid PRIMARY KEY NOT NULL,
	"bottle_id" uuid NOT NULL,
	"tasted_on" date NOT NULL,
	"person_id" uuid,
	"score" integer,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasting_note" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tasting_id" uuid NOT NULL,
	"note" text NOT NULL,
	"series" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trip" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '' NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"art" jsonb,
	"from_idea_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "trip_booking" (
	"id" uuid PRIMARY KEY NOT NULL,
	"trip_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"reference" text DEFAULT '' NOT NULL,
	"document_id" uuid
);
--> statement-breakpoint
CREATE TABLE "trip_destination" (
	"id" uuid PRIMARY KEY NOT NULL,
	"trip_id" uuid NOT NULL,
	"ordinal" integer DEFAULT 0 NOT NULL,
	"country" char(2) NOT NULL,
	"region" text,
	"city" text
);
--> statement-breakpoint
CREATE TABLE "trip_idea" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"country" char(2),
	"art" jsonb,
	"photo" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "trip_idea_heart" (
	"idea_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	CONSTRAINT "trip_idea_heart_idea_id_person_id_pk" PRIMARY KEY("idea_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "trip_member" (
	"trip_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	CONSTRAINT "trip_member_trip_id_person_id_pk" PRIMARY KEY("trip_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "trip_place" (
	"id" uuid PRIMARY KEY NOT NULL,
	"trip_id" uuid NOT NULL,
	"ordinal" integer DEFAULT 0 NOT NULL,
	"label" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"place_id" text
);
--> statement-breakpoint
CREATE TABLE "visit" (
	"id" uuid PRIMARY KEY NOT NULL,
	"country" char(2) NOT NULL,
	"region" text,
	"city" text,
	"year" integer NOT NULL,
	"trip_id" uuid,
	"source" text NOT NULL,
	"revealed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "visit_member" (
	"visit_id" uuid NOT NULL,
	"person_id" uuid NOT NULL,
	CONSTRAINT "visit_member_visit_id_person_id_pk" PRIMARY KEY("visit_id","person_id")
);
--> statement-breakpoint
CREATE TABLE "health_condition" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"onset_on" date,
	"resolved_on" date,
	"notes" text DEFAULT '' NOT NULL,
	"analyte_keys" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "health_profile" (
	"person_id" uuid PRIMARY KEY NOT NULL,
	"sex" text,
	"born_on" date,
	"blood_type" text DEFAULT '' NOT NULL,
	"allergies" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "health_visit" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"visited_on" date NOT NULL,
	"kind" text DEFAULT 'checkup' NOT NULL,
	"provider" text DEFAULT '' NOT NULL,
	"specialty" text DEFAULT '' NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"condition_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "imaging_image" (
	"id" uuid PRIMARY KEY NOT NULL,
	"study_id" uuid NOT NULL,
	"stored_name" text NOT NULL,
	"preview_name" text,
	"original_name" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"width" integer,
	"height" integer,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "imaging_study" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"taken_on" date,
	"modality" text DEFAULT 'xray' NOT NULL,
	"body_part" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"findings" text DEFAULT '' NOT NULL,
	"visit_id" uuid,
	"condition_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_alias" (
	"id" uuid PRIMARY KEY NOT NULL,
	"raw_key" text NOT NULL,
	"lab_key" text DEFAULT '' NOT NULL,
	"analyte_key" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_analyte" (
	"id" uuid PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"category" text DEFAULT 'other' NOT NULL,
	"canonical_unit" text DEFAULT '' NOT NULL,
	"decimals" integer DEFAULT 1 NOT NULL,
	"aliases" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lab_analyte_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "lab_report" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"document_id" uuid,
	"collected_on" date,
	"lab_name" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"source" text,
	"confidence" double precision,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "lab_result" (
	"id" uuid PRIMARY KEY NOT NULL,
	"report_id" uuid NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"page" integer,
	"line" text DEFAULT '' NOT NULL,
	"raw_name" text NOT NULL,
	"raw_value" text DEFAULT '' NOT NULL,
	"raw_unit" text,
	"raw_range" text,
	"analyte_key" text,
	"matched_by" text,
	"value" double precision,
	"comparator" text,
	"value_text" text,
	"unit" text,
	"range_low" double precision,
	"range_high" double precision,
	"canonical_value" double precision,
	"canonical_low" double precision,
	"canonical_high" double precision,
	"flag" text,
	"warnings" text[] DEFAULT '{}' NOT NULL,
	"included" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medication" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"name" text NOT NULL,
	"strength" text DEFAULT '' NOT NULL,
	"dose" text DEFAULT '' NOT NULL,
	"as_needed" boolean DEFAULT false NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"condition_id" uuid,
	"prescriber" text DEFAULT '' NOT NULL,
	"started_on" date,
	"stopped_on" date,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vaccination" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_id" uuid NOT NULL,
	"vaccine" text NOT NULL,
	"dose_label" text DEFAULT '' NOT NULL,
	"given_on" date NOT NULL,
	"next_due_on" date,
	"lot" text DEFAULT '' NOT NULL,
	"given_by" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "currency_rate" ADD CONSTRAINT "currency_rate_code_currency_code_fk" FOREIGN KEY ("code") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollment_token" ADD CONSTRAINT "enrollment_token_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_shelf_id_shelf_id_fk" FOREIGN KEY ("shelf_id") REFERENCES "public"."shelf"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_type_document_type_key_fk" FOREIGN KEY ("type") REFERENCES "public"."document_type"("key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_identity" ADD CONSTRAINT "document_identity_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_identity_number" ADD CONSTRAINT "document_identity_number_document_id_document_identity_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document_identity"("document_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_text" ADD CONSTRAINT "document_text_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_text_chunk" ADD CONSTRAINT "document_text_chunk_document_id_document_text_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document_text"("document_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_type" ADD CONSTRAINT "shelf_type_shelf_id_shelf_id_fk" FOREIGN KEY ("shelf_id") REFERENCES "public"."shelf"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_type" ADD CONSTRAINT "shelf_type_type_document_type_key_fk" FOREIGN KEY ("type") REFERENCES "public"."document_type"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject" ADD CONSTRAINT "subject_shelf_id_shelf_id_fk" FOREIGN KEY ("shelf_id") REFERENCES "public"."shelf"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "engagement" ADD CONSTRAINT "engagement_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "engagement" ADD CONSTRAINT "engagement_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "engagement" ADD CONSTRAINT "engagement_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lane" ADD CONSTRAINT "lane_entity_id_entity_id_fk" FOREIGN KEY ("entity_id") REFERENCES "public"."entity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lane" ADD CONSTRAINT "lane_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organisation" ADD CONSTRAINT "organisation_shelf_id_shelf_id_fk" FOREIGN KEY ("shelf_id") REFERENCES "public"."shelf"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_link" ADD CONSTRAINT "contact_link_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_link" ADD CONSTRAINT "contact_link_target_id_entity_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."entity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_link" ADD CONSTRAINT "document_link_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_link" ADD CONSTRAINT "document_link_target_id_entity_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."entity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag_link" ADD CONSTRAINT "tag_link_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tag_link" ADD CONSTRAINT "tag_link_target_id_entity_id_fk" FOREIGN KEY ("target_id") REFERENCES "public"."entity"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_owner_person_id_person_id_fk" FOREIGN KEY ("owner_person_id") REFERENCES "public"."person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisation"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_group_key_category_group_key_fk" FOREIGN KEY ("group_key") REFERENCES "public"."category_group"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_file" ADD CONSTRAINT "import_file_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_file" ADD CONSTRAINT "import_file_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_file" ADD CONSTRAINT "import_file_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule" ADD CONSTRAINT "rule_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule_tag" ADD CONSTRAINT "rule_tag_rule_id_rule_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."rule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rule_tag" ADD CONSTRAINT "rule_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_original_currency_currency_code_fk" FOREIGN KEY ("original_currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_suggested_category_id_category_id_fk" FOREIGN KEY ("suggested_category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_import_file_id_import_file_id_fk" FOREIGN KEY ("import_file_id") REFERENCES "public"."import_file"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_transfer_to_account_id_account_id_fk" FOREIGN KEY ("transfer_to_account_id") REFERENCES "public"."account"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_fingerprint_alias" ADD CONSTRAINT "transaction_fingerprint_alias_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_fingerprint_alias" ADD CONSTRAINT "transaction_fingerprint_alias_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_split" ADD CONSTRAINT "transaction_split_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_pair" ADD CONSTRAINT "transfer_pair_out_transaction_id_transaction_id_fk" FOREIGN KEY ("out_transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_pair" ADD CONSTRAINT "transfer_pair_in_transaction_id_transaction_id_fk" FOREIGN KEY ("in_transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_pair_leg" ADD CONSTRAINT "transfer_pair_leg_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_pair_leg" ADD CONSTRAINT "transfer_pair_leg_pair_id_transfer_pair_id_fk" FOREIGN KEY ("pair_id") REFERENCES "public"."transfer_pair"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_owner_person_id_person_id_fk" FOREIGN KEY ("owner_person_id") REFERENCES "public"."person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_bill" ADD CONSTRAINT "property_bill_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_bill" ADD CONSTRAINT "property_bill_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_opening" ADD CONSTRAINT "property_opening_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_opening" ADD CONSTRAINT "property_opening_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_valuation" ADD CONSTRAINT "property_valuation_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_valuation" ADD CONSTRAINT "property_valuation_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenancy" ADD CONSTRAINT "tenancy_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan" ADD CONSTRAINT "loan_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan" ADD CONSTRAINT "loan_owner_person_id_person_id_fk" FOREIGN KEY ("owner_person_id") REFERENCES "public"."person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_event" ADD CONSTRAINT "loan_event_loan_id_loan_id_fk" FOREIGN KEY ("loan_id") REFERENCES "public"."loan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_event" ADD CONSTRAINT "loan_event_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_fixation_period" ADD CONSTRAINT "loan_fixation_period_loan_id_loan_id_fk" FOREIGN KEY ("loan_id") REFERENCES "public"."loan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_property" ADD CONSTRAINT "loan_property_loan_id_loan_id_fk" FOREIGN KEY ("loan_id") REFERENCES "public"."loan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_property" ADD CONSTRAINT "loan_property_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_import_state" ADD CONSTRAINT "broker_import_state_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_operation" ADD CONSTRAINT "broker_operation_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_operation" ADD CONSTRAINT "broker_operation_position_id_broker_position_id_fk" FOREIGN KEY ("position_id") REFERENCES "public"."broker_position"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broker_position" ADD CONSTRAINT "broker_position_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holding" ADD CONSTRAINT "holding_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "net_worth_snapshot" ADD CONSTRAINT "net_worth_snapshot_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_snapshot" ADD CONSTRAINT "portfolio_snapshot_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_conflict" ADD CONSTRAINT "calendar_conflict_account_id_calendar_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."calendar_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_created_by_person_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_event_exception" ADD CONSTRAINT "calendar_event_exception_event_id_calendar_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."calendar_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_sync_link" ADD CONSTRAINT "calendar_sync_link_account_id_calendar_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."calendar_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_attribution" ADD CONSTRAINT "salary_attribution_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_attribution" ADD CONSTRAINT "salary_attribution_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_entry" ADD CONSTRAINT "salary_entry_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_entry" ADD CONSTRAINT "salary_entry_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_entry" ADD CONSTRAINT "salary_entry_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "salary_entry" ADD CONSTRAINT "salary_entry_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equity_grant" ADD CONSTRAINT "equity_grant_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equity_grant" ADD CONSTRAINT "equity_grant_engagement_id_engagement_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagement"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equity_grant" ADD CONSTRAINT "equity_grant_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equity_grant" ADD CONSTRAINT "equity_grant_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equity_tranche" ADD CONSTRAINT "equity_tranche_grant_id_equity_grant_id_fk" FOREIGN KEY ("grant_id") REFERENCES "public"."equity_grant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "security_price" ADD CONSTRAINT "security_price_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_filing_override" ADD CONSTRAINT "tax_filing_override_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_residence" ADD CONSTRAINT "tax_residence_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_statement" ADD CONSTRAINT "tax_statement_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_statement" ADD CONSTRAINT "tax_statement_currency_currency_code_fk" FOREIGN KEY ("currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tax_statement_line" ADD CONSTRAINT "tax_statement_line_statement_id_tax_statement_id_fk" FOREIGN KEY ("statement_id") REFERENCES "public"."tax_statement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottle" ADD CONSTRAINT "bottle_collection_id_collection_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collection"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottle" ADD CONSTRAINT "bottle_bought_currency_currency_code_fk" FOREIGN KEY ("bought_currency") REFERENCES "public"."currency"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bottle" ADD CONSTRAINT "bottle_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_category_id_recipe_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."recipe_category"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredient" ADD CONSTRAINT "recipe_ingredient_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_step" ADD CONSTRAINT "recipe_step_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_tag_link" ADD CONSTRAINT "recipe_tag_link_recipe_id_recipe_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipe"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_tag_link" ADD CONSTRAINT "recipe_tag_link_tag_id_recipe_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."recipe_tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sight_visit" ADD CONSTRAINT "sight_visit_place_id_place_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."place"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasting" ADD CONSTRAINT "tasting_bottle_id_bottle_id_fk" FOREIGN KEY ("bottle_id") REFERENCES "public"."bottle"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasting" ADD CONSTRAINT "tasting_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasting_note" ADD CONSTRAINT "tasting_note_tasting_id_tasting_id_fk" FOREIGN KEY ("tasting_id") REFERENCES "public"."tasting"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip" ADD CONSTRAINT "trip_from_idea_id_trip_idea_id_fk" FOREIGN KEY ("from_idea_id") REFERENCES "public"."trip_idea"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_booking" ADD CONSTRAINT "trip_booking_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_booking" ADD CONSTRAINT "trip_booking_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_destination" ADD CONSTRAINT "trip_destination_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_idea_heart" ADD CONSTRAINT "trip_idea_heart_idea_id_trip_idea_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."trip_idea"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_idea_heart" ADD CONSTRAINT "trip_idea_heart_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_member" ADD CONSTRAINT "trip_member_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_member" ADD CONSTRAINT "trip_member_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_place" ADD CONSTRAINT "trip_place_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_place" ADD CONSTRAINT "trip_place_place_id_place_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."place"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit" ADD CONSTRAINT "visit_trip_id_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trip"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_member" ADD CONSTRAINT "visit_member_visit_id_visit_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visit"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_member" ADD CONSTRAINT "visit_member_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "health_condition" ADD CONSTRAINT "health_condition_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "health_profile" ADD CONSTRAINT "health_profile_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "health_visit" ADD CONSTRAINT "health_visit_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "health_visit" ADD CONSTRAINT "health_visit_condition_id_health_condition_id_fk" FOREIGN KEY ("condition_id") REFERENCES "public"."health_condition"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imaging_image" ADD CONSTRAINT "imaging_image_study_id_imaging_study_id_fk" FOREIGN KEY ("study_id") REFERENCES "public"."imaging_study"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imaging_study" ADD CONSTRAINT "imaging_study_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imaging_study" ADD CONSTRAINT "imaging_study_visit_id_health_visit_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."health_visit"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "imaging_study" ADD CONSTRAINT "imaging_study_condition_id_health_condition_id_fk" FOREIGN KEY ("condition_id") REFERENCES "public"."health_condition"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_report" ADD CONSTRAINT "lab_report_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_report" ADD CONSTRAINT "lab_report_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_result" ADD CONSTRAINT "lab_result_report_id_lab_report_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."lab_report"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medication" ADD CONSTRAINT "medication_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medication" ADD CONSTRAINT "medication_condition_id_health_condition_id_fk" FOREIGN KEY ("condition_id") REFERENCES "public"."health_condition"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vaccination" ADD CONSTRAINT "vaccination_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "session_person_idx" ON "session" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "session_expires_idx" ON "session" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "document_shelf_id_idx" ON "document" USING btree ("shelf_id");--> statement-breakpoint
CREATE INDEX "document_type_idx" ON "document" USING btree ("type");--> statement-breakpoint
CREATE INDEX "document_content_hash_idx" ON "document" USING btree ("content_hash");--> statement-breakpoint
CREATE INDEX "dtc_document_idx" ON "document_text_chunk" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "shelf_type_type_idx" ON "shelf_type" USING btree ("type");--> statement-breakpoint
CREATE UNIQUE INDEX "subject_name_ci_idx" ON "subject" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "subject_shelf_id_idx" ON "subject" USING btree ("shelf_id");--> statement-breakpoint
CREATE INDEX "engagement_organisation_idx" ON "engagement" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "engagement_person_idx" ON "engagement" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "engagement_document_idx" ON "engagement" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "lane_entity_idx" ON "lane" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "lane_person_idx" ON "lane" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "organisation_name_ci_idx" ON "organisation" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "organisation_shelf_id_idx" ON "organisation" USING btree ("shelf_id");--> statement-breakpoint
CREATE INDEX "contact_link_target_idx" ON "contact_link" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "document_link_target_idx" ON "document_link" USING btree ("target_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entity_id_kind_key" ON "entity" USING btree ("id","kind");--> statement-breakpoint
CREATE INDEX "entity_kind_idx" ON "entity" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "tag_link_target_idx" ON "tag_link" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "account_currency_idx" ON "account" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "account_owner_person_idx" ON "account" USING btree ("owner_person_id");--> statement-breakpoint
CREATE INDEX "account_organisation_idx" ON "account" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "category_group_key_idx" ON "category" USING btree ("group_key");--> statement-breakpoint
CREATE INDEX "import_file_currency_idx" ON "import_file" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "import_file_account_idx" ON "import_file" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "import_file_document_idx" ON "import_file" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "rule_category_idx" ON "rule" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "rule_tag_tag_idx" ON "rule_tag" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "transaction_currency_idx" ON "transaction" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "transaction_original_currency_idx" ON "transaction" USING btree ("original_currency");--> statement-breakpoint
CREATE UNIQUE INDEX "transaction_dedup_idx" ON "transaction" USING btree ("account_id","dedup_fingerprint");--> statement-breakpoint
CREATE INDEX "transaction_booked_on_idx" ON "transaction" USING btree ("booked_on");--> statement-breakpoint
CREATE INDEX "transaction_review_idx" ON "transaction" USING btree ("review_state");--> statement-breakpoint
CREATE INDEX "transaction_category_idx" ON "transaction" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "transaction_suggested_category_idx" ON "transaction" USING btree ("suggested_category_id");--> statement-breakpoint
CREATE INDEX "transaction_import_file_idx" ON "transaction" USING btree ("import_file_id");--> statement-breakpoint
CREATE INDEX "transaction_transfer_to_account_idx" ON "transaction" USING btree ("transfer_to_account_id");--> statement-breakpoint
CREATE INDEX "transaction_fingerprint_alias_transaction_idx" ON "transaction_fingerprint_alias" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transaction_split_txn_idx" ON "transaction_split" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transaction_split_category_idx" ON "transaction_split" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "transfer_pair_out_transaction_idx" ON "transfer_pair" USING btree ("out_transaction_id");--> statement-breakpoint
CREATE INDEX "transfer_pair_in_transaction_idx" ON "transfer_pair" USING btree ("in_transaction_id");--> statement-breakpoint
CREATE INDEX "transfer_pair_leg_pair_idx" ON "transfer_pair_leg" USING btree ("pair_id");--> statement-breakpoint
CREATE INDEX "property_currency_idx" ON "property" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "property_owner_person_idx" ON "property" USING btree ("owner_person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "property_bill_meter_property_idx" ON "property_bill" USING btree ("property_id") WHERE "property_bill"."source" = 'meter';--> statement-breakpoint
CREATE INDEX "property_bill_property_idx" ON "property_bill" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "property_bill_document_idx" ON "property_bill" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "property_opening_currency_idx" ON "property_opening" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "property_valuation_property_idx" ON "property_valuation" USING btree ("property_id","valued_on");--> statement-breakpoint
CREATE INDEX "property_valuation_currency_idx" ON "property_valuation" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "tenancy_property_idx" ON "tenancy" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "loan_currency_idx" ON "loan" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "loan_owner_person_idx" ON "loan" USING btree ("owner_person_id");--> statement-breakpoint
CREATE INDEX "loan_event_loan_idx" ON "loan_event" USING btree ("loan_id");--> statement-breakpoint
CREATE INDEX "loan_event_transaction_idx" ON "loan_event" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "loan_fixation_loan_idx" ON "loan_fixation_period" USING btree ("loan_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loan_fixation_start_idx" ON "loan_fixation_period" USING btree ("loan_id","starts_on");--> statement-breakpoint
CREATE UNIQUE INDEX "loan_property_idx" ON "loan_property" USING btree ("loan_id","property_id");--> statement-breakpoint
CREATE INDEX "loan_property_property_idx" ON "loan_property" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "broker_import_state_currency_idx" ON "broker_import_state" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "broker_operation_currency_idx" ON "broker_operation" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "broker_operation_position_idx" ON "broker_operation" USING btree ("position_id");--> statement-breakpoint
CREATE INDEX "broker_position_currency_idx" ON "broker_position" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "holding_currency_idx" ON "holding" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "net_worth_snapshot_currency_idx" ON "net_worth_snapshot" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "portfolio_snapshot_currency_idx" ON "portfolio_snapshot" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "calendar_conflict_account_idx" ON "calendar_conflict" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "calendar_event_created_by_idx" ON "calendar_event" USING btree ("created_by");--> statement-breakpoint
CREATE UNIQUE INDEX "calendar_event_exception_occurrence_idx" ON "calendar_event_exception" USING btree ("event_id","recurrence_id");--> statement-breakpoint
CREATE INDEX "calendar_sync_link_account_idx" ON "calendar_sync_link" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "salary_attribution_key_idx" ON "salary_attribution" USING btree ("match_key");--> statement-breakpoint
CREATE INDEX "salary_attribution_person_idx" ON "salary_attribution" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "salary_attribution_account_idx" ON "salary_attribution" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "salary_entry_person_month_doc_key" ON "salary_entry" USING btree ("person_id","period_month","document_id") WHERE document_id is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "salary_entry_person_month_key" ON "salary_entry" USING btree ("person_id","period_month") WHERE document_id is null;--> statement-breakpoint
CREATE INDEX "salary_entry_person_month_idx" ON "salary_entry" USING btree ("person_id","period_month");--> statement-breakpoint
CREATE INDEX "salary_entry_currency_idx" ON "salary_entry" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "salary_entry_document_idx" ON "salary_entry" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "salary_entry_transaction_idx" ON "salary_entry" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "equity_grant_person_idx" ON "equity_grant" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "equity_grant_engagement_idx" ON "equity_grant" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "equity_grant_document_idx" ON "equity_grant" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "equity_grant_currency_idx" ON "equity_grant" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "equity_grant_ticker_idx" ON "equity_grant" USING btree ("ticker");--> statement-breakpoint
CREATE INDEX "equity_tranche_grant_idx" ON "equity_tranche" USING btree ("grant_id");--> statement-breakpoint
CREATE INDEX "equity_tranche_vests_idx" ON "equity_tranche" USING btree ("grant_id","vests_on");--> statement-breakpoint
CREATE INDEX "security_price_currency_idx" ON "security_price" USING btree ("currency");--> statement-breakpoint
CREATE INDEX "tax_filing_override_person_idx" ON "tax_filing_override" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_residence_unique_idx" ON "tax_residence" USING btree ("person_id","year","country");--> statement-breakpoint
CREATE INDEX "tax_statement_currency_idx" ON "tax_statement" USING btree ("currency");--> statement-breakpoint
CREATE UNIQUE INDEX "tax_statement_unique_idx" ON "tax_statement" USING btree ("person_id","year","country");--> statement-breakpoint
CREATE INDEX "tax_statement_line_statement_idx" ON "tax_statement_line" USING btree ("statement_id");--> statement-breakpoint
CREATE INDEX "job_claimable_idx" ON "job" USING btree ("kind","state","queued_at");--> statement-breakpoint
CREATE INDEX "job_subject_idx" ON "job" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "bottle_collection_type_idx" ON "bottle" USING btree ("collection_id","type");--> statement-breakpoint
CREATE INDEX "bottle_barcode_idx" ON "bottle" USING btree ("barcode");--> statement-breakpoint
CREATE INDEX "bottle_bought_currency_idx" ON "bottle" USING btree ("bought_currency");--> statement-breakpoint
CREATE INDEX "bottle_transaction_idx" ON "bottle" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "place_country_idx" ON "place" USING btree ("country","sort_order");--> statement-breakpoint
CREATE INDEX "place_country_region_idx" ON "place" USING btree ("country","region");--> statement-breakpoint
CREATE INDEX "recipe_category_idx" ON "recipe" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "recipe_ingredient_recipe_idx" ON "recipe_ingredient" USING btree ("recipe_id","ordinal");--> statement-breakpoint
CREATE INDEX "recipe_step_recipe_idx" ON "recipe_step" USING btree ("recipe_id","ordinal");--> statement-breakpoint
CREATE INDEX "recipe_tag_link_tag_idx" ON "recipe_tag_link" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "tasting_bottle_idx" ON "tasting" USING btree ("bottle_id","tasted_on");--> statement-breakpoint
CREATE INDEX "tasting_person_idx" ON "tasting" USING btree ("person_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tasting_note_unique" ON "tasting_note" USING btree ("tasting_id","note");--> statement-breakpoint
CREATE INDEX "trip_starts_on_idx" ON "trip" USING btree ("starts_on");--> statement-breakpoint
CREATE INDEX "trip_from_idea_idx" ON "trip" USING btree ("from_idea_id");--> statement-breakpoint
CREATE INDEX "trip_booking_trip_idx" ON "trip_booking" USING btree ("trip_id","starts_at");--> statement-breakpoint
CREATE INDEX "trip_booking_document_idx" ON "trip_booking" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "trip_destination_trip_idx" ON "trip_destination" USING btree ("trip_id","ordinal");--> statement-breakpoint
CREATE INDEX "trip_idea_heart_person_idx" ON "trip_idea_heart" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "trip_member_person_idx" ON "trip_member" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "trip_place_trip_idx" ON "trip_place" USING btree ("trip_id","ordinal");--> statement-breakpoint
CREATE INDEX "trip_place_place_idx" ON "trip_place" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "visit_country_idx" ON "visit" USING btree ("country");--> statement-breakpoint
CREATE INDEX "visit_country_region_idx" ON "visit" USING btree ("country","region");--> statement-breakpoint
CREATE INDEX "visit_trip_idx" ON "visit" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "visit_member_person_idx" ON "visit_member" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "health_condition_person_idx" ON "health_condition" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "health_visit_person_idx" ON "health_visit" USING btree ("person_id","visited_on");--> statement-breakpoint
CREATE INDEX "health_visit_condition_idx" ON "health_visit" USING btree ("condition_id");--> statement-breakpoint
CREATE INDEX "imaging_image_study_idx" ON "imaging_image" USING btree ("study_id","sort");--> statement-breakpoint
CREATE INDEX "imaging_study_person_idx" ON "imaging_study" USING btree ("person_id","taken_on");--> statement-breakpoint
CREATE INDEX "imaging_study_visit_idx" ON "imaging_study" USING btree ("visit_id");--> statement-breakpoint
CREATE INDEX "imaging_study_condition_idx" ON "imaging_study" USING btree ("condition_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lab_alias_unique" ON "lab_alias" USING btree ("raw_key","lab_key");--> statement-breakpoint
CREATE INDEX "lab_report_person_idx" ON "lab_report" USING btree ("person_id","collected_on");--> statement-breakpoint
CREATE INDEX "lab_report_document_idx" ON "lab_report" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "lab_result_report_idx" ON "lab_result" USING btree ("report_id","sort");--> statement-breakpoint
CREATE INDEX "lab_result_analyte_idx" ON "lab_result" USING btree ("analyte_key");--> statement-breakpoint
CREATE INDEX "medication_person_idx" ON "medication" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "medication_condition_idx" ON "medication" USING btree ("condition_id");--> statement-breakpoint
CREATE INDEX "vaccination_person_idx" ON "vaccination" USING btree ("person_id","given_on");
--> statement-breakpoint

-- =========================================================================
-- Everything below this line cannot be generated by drizzle-kit: triggers,
-- generated columns, CHECK constraints, expression indexes, the net-worth view,
-- and the seed rows a foreign key needs to be satisfiable.
--
-- So `db:generate` alone cannot notice any of it going missing, and a database
-- built with `drizzle-kit push` would have the tables without the integrity they
-- depend on. Build the schema with migrations.
--
-- Each block is exported from the schema module that owns the tables it
-- constrains; the two lists that were once repeated here — the enum CHECK
-- constraints and the entity kinds — are generated from src/lib/enums.ts.
-- =========================================================================

-- ---- Extensions ----
CREATE EXTENSION IF NOT EXISTS pgcrypto;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint

-- ---- Folding diacritics for search ----
CREATE OR REPLACE FUNCTION contact_fold(value text) RETURNS text
	LANGUAGE sql
	IMMUTABLE
	STRICT
	PARALLEL SAFE
AS $$
	select lower(
		public.unaccent('public.unaccent'::regdictionary, translate(value, 'łđøħŧ', 'ldoht'))
	)
$$;
--> statement-breakpoint

-- ---- Contact search ----
CREATE INDEX contact_search_idx ON contact USING gin (
	to_tsvector(
		'simple',
		contact_fold(coalesce(name, '') || ' ' || coalesce(organisation, ''))
	)
);
--> statement-breakpoint

-- ---- Document search ----
CREATE INDEX dtc_fts_idx ON document_text_chunk
	USING gin (to_tsvector('simple', public.contact_fold(text)));
--> statement-breakpoint
CREATE INDEX dtc_trgm_idx ON document_text_chunk
	USING gin (public.contact_fold(text) gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX document_name_trgm_idx ON document
	USING gin (public.contact_fold(name) gin_trgm_ops);
--> statement-breakpoint

-- ---- The date a movement is read on ----
CREATE INDEX "transaction_effective_on_idx" ON "transaction"
	(coalesce("value_on", "booked_on"));
--> statement-breakpoint

-- ---- Transfer pair legs ----
CREATE FUNCTION maintain_transfer_pair_legs() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
	IF TG_OP = 'UPDATE' AND OLD.state IN ('auto', 'proposed', 'confirmed') THEN
		DELETE FROM transfer_pair_leg WHERE pair_id = OLD.id;
	END IF;

	IF NEW.state IN ('auto', 'proposed', 'confirmed') THEN
		INSERT INTO transfer_pair_leg (transaction_id, pair_id)
		VALUES (NEW.out_transaction_id, NEW.id), (NEW.in_transaction_id, NEW.id);
	END IF;
	RETURN NEW;
END
$$;
--> statement-breakpoint
CREATE TRIGGER transfer_pair_leg_claims
AFTER INSERT OR UPDATE OF state, out_transaction_id, in_transaction_id ON transfer_pair
FOR EACH ROW EXECUTE FUNCTION maintain_transfer_pair_legs();
--> statement-breakpoint

-- ---- Enum CHECK constraints ----
ALTER TABLE person ADD CONSTRAINT person_role_check
	CHECK (role in ('admin', 'member'));
--> statement-breakpoint
ALTER TABLE api_token ADD CONSTRAINT api_token_access_check
	CHECK (access in ('read', 'read-write'));
--> statement-breakpoint
ALTER TABLE account ADD CONSTRAINT account_kind_check
	CHECK (kind in ('current', 'savings', 'brokerage'));
--> statement-breakpoint
ALTER TABLE organisation ADD CONSTRAINT organisation_kind_check
	CHECK (kind in ('employer', 'authority', 'insurer', 'broker', 'other'));
--> statement-breakpoint
ALTER TABLE shelf ADD CONSTRAINT shelf_template_check
	CHECK (template in ('queue', 'wallet', 'completeness', 'dossier', 'timeline', 'kit', 'obligations'));
--> statement-breakpoint
ALTER TABLE shelf ADD CONSTRAINT shelf_unit_check
	CHECK (unit in ('document', 'person', 'account', 'organisation', 'property', 'subject'));
--> statement-breakpoint
ALTER TABLE lane ADD CONSTRAINT lane_cadence_check
	CHECK (cadence in ('monthly', 'yearly', 'once', 'none'));
--> statement-breakpoint
ALTER TABLE category_group ADD CONSTRAINT category_group_role_check
	CHECK (role in ('income', 'expense', 'savings'));
--> statement-breakpoint
ALTER TABLE person ADD CONSTRAINT person_theme_check
	CHECK (theme in ('dark', 'light'));
--> statement-breakpoint
ALTER TABLE property ADD CONSTRAINT property_kind_check
	CHECK (kind in ('lived', 'rented'));
--> statement-breakpoint
ALTER TABLE property_bill ADD CONSTRAINT property_bill_source_check
	CHECK (source in ('manual', 'meter'));
--> statement-breakpoint
ALTER TABLE loan ADD CONSTRAINT loan_kind_check
	CHECK (kind in ('mortgage', 'car', 'consumer', 'family'));
--> statement-breakpoint
ALTER TABLE loan ADD CONSTRAINT loan_regime_check
	CHECK (regime in ('fixed_period', 'fixed_term', 'floating'));
--> statement-breakpoint
ALTER TABLE loan ADD CONSTRAINT loan_day_count_check
	CHECK (day_count in ('30/360', 'act/365', 'act/360'));
--> statement-breakpoint
ALTER TABLE loan ADD CONSTRAINT loan_accrual_style_check
	CHECK (accrual_style in ('payment', 'calendar'));
--> statement-breakpoint
ALTER TABLE loan_event ADD CONSTRAINT loan_event_kind_check
	CHECK (kind in ('payment', 'extra_payment', 'refix', 'fee', 'balance'));
--> statement-breakpoint
ALTER TABLE transaction ADD CONSTRAINT transaction_review_state_check
	CHECK (review_state in ('auto', 'needs_review', 'confirmed', 'filed'));
--> statement-breakpoint
ALTER TABLE transaction ADD CONSTRAINT transaction_proof_class_check
	CHECK (proof_class in ('P4', 'P3', 'P2', 'P1', 'P0'));
--> statement-breakpoint
ALTER TABLE transfer_pair ADD CONSTRAINT transfer_pair_state_check
	CHECK (state in ('auto', 'proposed', 'confirmed', 'rejected'));
--> statement-breakpoint
ALTER TABLE security_price ADD CONSTRAINT security_price_source_check
	CHECK (source in ('yahoo', 'stooq', 'manual'));
--> statement-breakpoint
ALTER TABLE job ADD CONSTRAINT job_kind_check
	CHECK (kind in ('import', 'calendar_sync', 'extract_text'));
--> statement-breakpoint
ALTER TABLE job ADD CONSTRAINT job_state_check
	CHECK (state in ('queued', 'running', 'done', 'failed'));
--> statement-breakpoint
ALTER TABLE import_profile ADD CONSTRAINT import_profile_source_check
	CHECK (source in ('delimited', 'xlsx'));
--> statement-breakpoint
ALTER TABLE import_profile ADD CONSTRAINT import_profile_origin_check
	CHECK (origin in ('builtin', 'user', 'imported'));
--> statement-breakpoint
ALTER TABLE import_file ADD CONSTRAINT import_file_proof_class_check
	CHECK (proof_class in ('P4', 'P3', 'P2', 'P1', 'P0'));
--> statement-breakpoint
ALTER TABLE rule ADD CONSTRAINT rule_provenance_check
	CHECK (provenance in ('learned', 'manual'));
--> statement-breakpoint
ALTER TABLE document_text_chunk ADD CONSTRAINT document_text_chunk_source_check
	CHECK (source in ('text_layer', 'ocr', 'plain'));
--> statement-breakpoint
ALTER TABLE document ADD CONSTRAINT document_expiry_verb_check
	CHECK (expiry_verb in ('expires', 'renews', 'due'));
--> statement-breakpoint
ALTER TABLE document_identity ADD CONSTRAINT document_identity_kind_check
	CHECK (kind in ('passport', 'id_card', 'driving_licence', 'residence_permit', 'other'));
--> statement-breakpoint
ALTER TABLE calendar_account ADD CONSTRAINT calendar_account_provider_check
	CHECK (provider in ('icloud', 'google'));
--> statement-breakpoint
ALTER TABLE calendar_conflict ADD CONSTRAINT calendar_conflict_resolution_check
	CHECK (resolution in ('local-won', 'remote-won', 'wrote-back'));
--> statement-breakpoint
ALTER TABLE trip_booking ADD CONSTRAINT trip_booking_kind_check
	CHECK (kind in ('flight', 'train', 'bus', 'ferry', 'car', 'hotel', 'other'));
--> statement-breakpoint
ALTER TABLE visit ADD CONSTRAINT visit_source_check
	CHECK (source in ('trip', 'manual'));
--> statement-breakpoint
ALTER TABLE place ADD CONSTRAINT place_kind_check
	CHECK (kind in ('city', 'town', 'village', 'landmark', 'natural_landmark', 'national_park', 'island', 'beach', 'mountain', 'lake', 'archaeological_site', 'religious_site', 'museum', 'historic_site'));
--> statement-breakpoint
ALTER TABLE bottle ADD CONSTRAINT bottle_type_check
	CHECK (type in ('wine', 'champagne', 'whisky', 'bourbon', 'gin', 'rum', 'beer', 'liqueur', 'cognac', 'other'));
--> statement-breakpoint
ALTER TABLE tax_statement ADD CONSTRAINT tax_statement_role_check
	CHECK (role in ('residence', 'source'));
--> statement-breakpoint
ALTER TABLE health_profile ADD CONSTRAINT health_profile_sex_check
	CHECK (sex in ('female', 'male'));
--> statement-breakpoint
ALTER TABLE lab_report ADD CONSTRAINT lab_report_status_check
	CHECK (status in ('reading', 'draft', 'confirmed', 'failed'));
--> statement-breakpoint
ALTER TABLE lab_report ADD CONSTRAINT lab_report_source_check
	CHECK (source in ('text_layer', 'ocr', 'manual'));
--> statement-breakpoint
ALTER TABLE lab_result ADD CONSTRAINT lab_result_comparator_check
	CHECK (comparator in ('<', '<=', '>', '>='));
--> statement-breakpoint
ALTER TABLE lab_result ADD CONSTRAINT lab_result_flag_check
	CHECK (flag in ('low', 'high', 'normal', 'abnormal'));
--> statement-breakpoint
ALTER TABLE health_condition ADD CONSTRAINT health_condition_status_check
	CHECK (status in ('active', 'chronic', 'resolved'));
--> statement-breakpoint
ALTER TABLE health_visit ADD CONSTRAINT health_visit_kind_check
	CHECK (kind in ('checkup', 'specialist', 'emergency', 'hospital', 'dental', 'other'));
--> statement-breakpoint
ALTER TABLE imaging_study ADD CONSTRAINT imaging_study_modality_check
	CHECK (modality in ('xray', 'ct', 'mri', 'ultrasound', 'photo', 'other'));
--> statement-breakpoint
ALTER TABLE entity ADD CONSTRAINT entity_kind_check
	CHECK (kind in ('person', 'account', 'transaction', 'transaction_split', 'property', 'tenancy', 'loan', 'document', 'contact', 'tag', 'subject', 'tax_statement', 'organisation', 'trip', 'bottle', 'recipe', 'trip_idea', 'health_visit', 'health_condition', 'imaging_study'));
--> statement-breakpoint

-- ---- Singletons and shapes ----
-- One row, ever: the wizard is claimed or it is not.
ALTER TABLE setup_claim ADD CONSTRAINT setup_claim_singleton CHECK (claimed = true);
--> statement-breakpoint
-- Two upper-case letters, the same shape document.country, tax_statement.country
-- and tax_residence.country carry. One folding rule has to serve all of them,
-- or a person and their paper stop agreeing about which country is which.
ALTER TABLE person ADD CONSTRAINT person_citizenship_check
	CHECK (citizenship IS NULL OR citizenship ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- An array, so the generated enum CHECKs (one value per column) cannot cover
-- it; written from the same list instead.
ALTER TABLE api_token ADD CONSTRAINT api_token_areas_check
	CHECK (areas IS NULL OR areas <@ ARRAY['ledger', 'household', 'import', 'property', 'investments', 'loans', 'retirement', 'salary', 'home', 'calendar', 'tax', 'documents', 'contacts', 'trips', 'cookbook', 'collections', 'health']::text[]);
--> statement-breakpoint
ALTER TABLE broker_import_state ADD CONSTRAINT broker_import_state_singleton
	CHECK (id = 'global');
--> statement-breakpoint
-- period_on means "the month this document covers", so a mid-month day is either
-- a different fact or a mistake.
ALTER TABLE document ADD CONSTRAINT document_period_first_of_month
	CHECK (period_on IS NULL OR extract(day from period_on) = 1);
--> statement-breakpoint
-- The other end of the same fact. period_end_on closes the LAST month a document
-- covers, so it is that month's last day — the mirror of the rule above, and
-- what lets a statement say "April and May" without saying which days.
ALTER TABLE document ADD CONSTRAINT document_period_end_last_of_month
	CHECK (period_end_on IS NULL OR period_end_on = (date_trunc('month', period_end_on) + interval '1 month - 1 day')::date);
--> statement-breakpoint
-- A period that ends before it starts is not a period, and would draw a box of
-- negative width. period_end_on without period_on is an end to nothing.
ALTER TABLE document ADD CONSTRAINT document_period_order_check
	CHECK (period_end_on IS NULL OR (period_on IS NOT NULL AND period_end_on >= period_on));
--> statement-breakpoint
-- The same shape as document_identity.country below, for the same reason: the
-- field feeds a flag and a country name from Intl, and both need a code rather
-- than whatever somebody typed.
ALTER TABLE document ADD CONSTRAINT document_country_check
	CHECK (country IS NULL OR country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- Two upper-case letters or nothing. The field is a picker, so this is not
-- defending against a typist; it is what keeps the artwork lookup and the flag
-- from being handed 'Czechia' by a future importer and drawing nothing.
ALTER TABLE document_identity ADD CONSTRAINT document_identity_country_check
	CHECK (country IS NULL OR country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- A period that ends before it starts is not a period. NULLs are legal on both
-- sides: a subject that is simply current has neither.
ALTER TABLE subject ADD CONSTRAINT subject_active_period_check
	CHECK (active_from IS NULL OR active_to IS NULL OR active_from <= active_to);
--> statement-breakpoint
-- A period that ends before it starts is not a period, and would make a lane
-- expect a negative number of filings.
ALTER TABLE engagement ADD CONSTRAINT engagement_period_order_check
	CHECK (ends_on IS NULL OR starts_on IS NULL OR ends_on >= starts_on);
--> statement-breakpoint
-- Two upper-case letters or nothing, as document.country and
-- document_identity.country: the tax year card matches on it, and a card and
-- its employer have to fold the same way or they never meet.
ALTER TABLE organisation ADD CONSTRAINT organisation_country_check
	CHECK (country IS NULL OR country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- Every N years, where N is a whole number of years. Zero would divide the
-- ribbon by nothing and a negative would run it backwards.
ALTER TABLE lane ADD CONSTRAINT lane_every_check CHECK (every >= 1);
--> statement-breakpoint
-- `document.lane_id` lives here rather than on the column, because `lane` is
-- declared in this file and `document` in the one that imports it: a Drizzle
-- reference would make the two modules import each other. SET NULL, so deleting
-- a lane sends its paper back to the card's history and never deletes it.
ALTER TABLE document ADD CONSTRAINT document_lane_id_fk
	FOREIGN KEY (lane_id) REFERENCES lane(id) ON DELETE SET NULL;
--> statement-breakpoint
-- The covering index every foreign key gets; `schema-invariants` holds us to it.
CREATE INDEX document_lane_idx ON document (lane_id);
--> statement-breakpoint
-- More bottles open than the household owns is not a state, it is a bug that
-- has already happened. Neither count may go negative either: a display that
-- clamps to zero hides exactly this.
ALTER TABLE bottle ADD CONSTRAINT bottle_counts_check
	CHECK (owned >= 0 AND opened >= 0 AND opened <= owned);
--> statement-breakpoint
-- A window that closes before it opens would draw a bar of negative width, and
-- the phase read off it would be nonsense. Either end alone is fine: a wine
-- that is drinking now with no closing year is an ordinary thing to record.
ALTER TABLE bottle ADD CONSTRAINT bottle_drink_window_check
	CHECK (drink_to IS NULL OR drink_from IS NULL OR drink_to >= drink_from);
--> statement-breakpoint
-- A price is an amount AND the currency it is in. Half of one is a number
-- nobody can convert, and it would be summed as base currency by whichever
-- caller forgot to check.
ALTER TABLE bottle ADD CONSTRAINT bottle_bought_money_check
	CHECK ((bought_minor IS NULL) = (bought_currency IS NULL));
--> statement-breakpoint
-- Out of 100, and 0 is not a score anybody writes down.
ALTER TABLE tasting ADD CONSTRAINT tasting_score_check
	CHECK (score IS NULL OR (score BETWEEN 1 AND 100));
--> statement-breakpoint
-- A trip that ends before it starts has no nights, and the year grouping on the
-- stamp wall would file it twice.
ALTER TABLE trip ADD CONSTRAINT trip_dates_check
	CHECK (ends_on >= starts_on);
--> statement-breakpoint
-- Two upper-case letters, the same rule the identity documents carry: this is
-- what keeps the map lookup and the flag from being handed 'Czechia'.
ALTER TABLE trip_destination ADD CONSTRAINT trip_destination_country_check
	CHECK (country ~ '^[A-Z]{2}$');
--> statement-breakpoint
ALTER TABLE trip_idea ADD CONSTRAINT trip_idea_country_check
	CHECK (country IS NULL OR country ~ '^[A-Z]{2}$');
--> statement-breakpoint
ALTER TABLE bottle ADD CONSTRAINT bottle_country_check
	CHECK (country IS NULL OR country ~ '^[A-Z]{2}$');
--> statement-breakpoint
ALTER TABLE visit ADD CONSTRAINT visit_country_check
	CHECK (country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- A visit is to a year somebody was alive for and the map can label.
ALTER TABLE visit ADD CONSTRAINT visit_year_check
	CHECK (year BETWEEN 1900 AND 2200);
--> statement-breakpoint
-- A recipe scales FROM its stored servings, so zero would divide by nothing.
ALTER TABLE recipe ADD CONSTRAINT recipe_servings_check
	CHECK (servings > 0);
--> statement-breakpoint
-- Two upper-case letters, matching document.country and document_identity.country:
-- one folding rule has to serve all three, or a card and its paper stop matching.
ALTER TABLE tax_filing_override ADD CONSTRAINT tax_filing_override_country_check
	CHECK (country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- The same two letters, for the same reason: a declared residence and the
-- paper that would prove it have to fold to one spelling or they never meet.
ALTER TABLE tax_residence ADD CONSTRAINT tax_residence_country_check
	CHECK (country ~ '^[A-Z]{2}$');
--> statement-breakpoint
-- A period that ends before it starts is not a half-year, it is a typo, and
-- it would silently contribute no residence to the year it claims to cover.
ALTER TABLE tax_residence ADD CONSTRAINT tax_residence_period_check
	CHECK (from_on IS NULL OR to_on IS NULL OR from_on <= to_on);
--> statement-breakpoint
-- NULLS NOT DISTINCT, because person_id IS NULL is the card ITSELF and there is
-- exactly one of those per year and country. Postgres treats nulls as distinct by
-- default, which would let one card be both added and dismissed at once, and would
-- make the upsert that writes these rows insert a second one instead of flipping
-- the first.
CREATE UNIQUE INDEX tax_filing_override_unique_idx
	ON tax_filing_override (year, country, person_id) NULLS NOT DISTINCT;
--> statement-breakpoint
ALTER TABLE health_condition ADD CONSTRAINT health_condition_dates_check
	CHECK (resolved_on IS NULL OR onset_on IS NULL OR resolved_on >= onset_on);
--> statement-breakpoint
ALTER TABLE medication ADD CONSTRAINT medication_dates_check
	CHECK (stopped_on IS NULL OR started_on IS NULL OR stopped_on >= started_on);
--> statement-breakpoint
ALTER TABLE vaccination ADD CONSTRAINT vaccination_due_check
	CHECK (next_due_on IS NULL OR next_due_on >= given_on);
--> statement-breakpoint
-- "<0.5" is a figure with a bound; a bound alone says nothing.
ALTER TABLE lab_result ADD CONSTRAINT lab_result_bound_check
	CHECK (comparator IS NULL OR value IS NOT NULL);
--> statement-breakpoint
-- A household's own test can never be mistaken for one the catalogue ships.
ALTER TABLE lab_analyte ADD CONSTRAINT lab_analyte_key_check
	CHECK (key ~ '^custom_[a-z0-9_]+$');
--> statement-breakpoint
ALTER TABLE health_profile ADD CONSTRAINT health_profile_blood_type_check
	CHECK (blood_type IN ('', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'));
--> statement-breakpoint

-- ---- One visit per trip destination ----
CREATE UNIQUE INDEX visit_from_trip_unique
	ON visit (trip_id, country, COALESCE(region, ''), COALESCE(city, ''))
	WHERE source = 'trip';
--> statement-breakpoint

-- ---- The entity supertype ----
DO $outer$
DECLARE
	t text;
	has_created_at boolean;
BEGIN
	FOREACH t IN ARRAY ARRAY['person', 'account', 'transaction', 'transaction_split', 'property', 'tenancy', 'loan', 'document', 'contact', 'tag', 'subject', 'tax_statement', 'organisation', 'trip', 'bottle', 'recipe', 'trip_idea', 'health_visit', 'health_condition', 'imaging_study']
	LOOP
		EXECUTE format(
			'ALTER TABLE %I ADD COLUMN entity_kind text GENERATED ALWAYS AS (%L) STORED', t, t);

		EXECUTE format(
			'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY (id, entity_kind)
				REFERENCES entity (id, kind) ON DELETE CASCADE',
			t, t || '_entity_fk');

		-- A table that records its own creation time hands it to the entity, so
		-- the two never disagree. The demo seed inserts rows dated years back;
		-- stamping now() here would have given those records an entity younger
		-- than the record itself, which is the divergence that makes a shared
		-- audit column worth having in the first place.
		SELECT EXISTS (
			SELECT 1 FROM information_schema.columns
			WHERE table_schema = 'public' AND table_name = t AND column_name = 'created_at'
		) INTO has_created_at;

		IF has_created_at THEN
			EXECUTE format($f$
				CREATE FUNCTION %I() RETURNS trigger LANGUAGE plpgsql AS $b$
				BEGIN
					INSERT INTO entity (id, kind, created_at)
						VALUES (NEW.id, %L, COALESCE(NEW.created_at, now()))
						ON CONFLICT (id) DO NOTHING;
					RETURN NEW;
				END $b$;
			$f$, t || '_register_entity', t);
		ELSE
			EXECUTE format($f$
				CREATE FUNCTION %I() RETURNS trigger LANGUAGE plpgsql AS $b$
				BEGIN
					INSERT INTO entity (id, kind) VALUES (NEW.id, %L)
						ON CONFLICT (id) DO NOTHING;
					RETURN NEW;
				END $b$;
			$f$, t || '_register_entity', t);
		END IF;
		EXECUTE format(
			'CREATE TRIGGER %I BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION %I()',
			t || '_register_entity_trg', t, t || '_register_entity');

		EXECUTE format($f$
			CREATE FUNCTION %I() RETURNS trigger LANGUAGE plpgsql AS $b$
			BEGIN
				DELETE FROM entity WHERE id = OLD.id;
				RETURN OLD;
			END $b$;
		$f$, t || '_retire_entity');
		EXECUTE format(
			'CREATE TRIGGER %I AFTER DELETE ON %I FOR EACH ROW EXECUTE FUNCTION %I()',
			t || '_retire_entity_trg', t, t || '_retire_entity');
	END LOOP;
END $outer$;
--> statement-breakpoint

-- ---- The net-worth contract ----
CREATE VIEW net_worth_component AS
	SELECT id, 'property'::text AS kind, kind::text AS subkind, owner_person_id,
	       currency, value_minor, valued_on
	  FROM property
	UNION ALL
	-- A closed account is not money you have. Its transactions stay in the
	-- ledger and in cash-flow history; only the balance leaves.
	SELECT id, 'account', kind::text, owner_person_id,
	       currency, balance_minor, balance_on
	  FROM account
	 WHERE archived_at IS NULL
	UNION ALL
	SELECT id, 'loan', kind::text, owner_person_id,
	       currency, -owed_minor, owed_on
	  FROM loan
	UNION ALL
	SELECT id, 'holding', category, NULL,
	       currency, value_minor, valued_at::date
	  FROM holding
	UNION ALL
	-- Still held: delivered (or scheduled) less sold, less moved to a broker
	-- whose report already counts them under 'holding'.
	SELECT t.id, 'equity', 'rsu', g.person_id,
	       p.currency,
	       round((coalesce(t.delivered_units, t.units) - t.sold_units - t.moved_units) * p.close_minor)::bigint,
	       p.day
	  FROM equity_tranche t
	  JOIN equity_grant g ON g.id = t.grant_id
	  JOIN LATERAL (
	    SELECT close_minor, currency, day FROM security_price sp
	     WHERE sp.ticker = g.ticker ORDER BY sp.day DESC LIMIT 1
	  ) p ON true
	 WHERE t.forfeited_on IS NULL
	   AND (t.settled_on IS NOT NULL OR t.vests_on <= current_date)
	   AND (coalesce(t.delivered_units, t.units) - t.sold_units - t.moved_units) > 0;
--> statement-breakpoint

-- ---- Seed rows ----
INSERT INTO currency (code, exponent, name)
VALUES ('CZK', 2, 'Czech Koruna'), ('EUR', 2, 'Euro')
ON CONFLICT (code) DO NOTHING;
--> statement-breakpoint
INSERT INTO "category_group" ("key", "label", "color_token", "role", "sort") VALUES
	('income',        'Income',            '--series-income',        'income',  0),
	('taxes',         'Taxes & fees',      '--series-taxes',         'expense', 1),
	('bills',         'Bills & utilities', '--series-bills',         'expense', 2),
	('subscriptions', 'Subscriptions',     '--series-subscriptions', 'expense', 3),
	('health',        'Health & care',     '--series-health',        'expense', 4),
	('transport',     'Transport',         '--series-transport',     'expense', 5),
	('living',        'Food & lifestyle',  '--series-living',        'expense', 6),
	('housing',       'Housing',           '--series-housing',       'expense', 7),
	('savings',       'Saved & invested',  '--series-savings',       'savings', 8)
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO "bank" ("key", "label", "emoji") VALUES
	('fio', 'Fio banka', '🏦'),
	('revolut', 'Revolut', '💠'),
	('mbank', 'mBank', '🅜'),
	('rb', 'Raiffeisenbank', '🟡'),
	('cs', 'Česká spořitelna', '🔵'),
	('other', 'Other', '💼')
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
INSERT INTO document_type (key, label, builtin, sort_order, reminder_days) VALUES
	('contract', 'Contract', true, 0, NULL),
	('invoice', 'Invoice', true, 10, NULL),
	('receipt', 'Receipt', true, 20, NULL),
	('payslip', 'Payslip', true, 30, NULL),
	('bank_statement', 'Bank statement', true, 40, NULL),
	('broker_report', 'Broker report', true, 50, NULL),
	('insurance_policy', 'Insurance policy', true, 60, NULL),
	('claim', 'Claim', true, 70, NULL),
	-- Six months, because that is how long replacing one takes. A warning that
	-- arrives with sixty days left is a warning about a trip you can no longer
	-- make.
	('id_document', 'Identity document', true, 80, 180),
	('certificate', 'Certificate', true, 90, NULL),
	('medical_record', 'Medical record', true, 100, NULL),
	('tax_document', 'Tax document', true, 110, NULL),
	('technical_plan', 'Technical plan', true, 120, NULL),
	('correspondence', 'Correspondence', true, 130, NULL),
	('warranty', 'Warranty', true, 140, NULL),
	('manual', 'Manual', true, 150, NULL),
	('other', 'Other', true, 160, NULL)
ON CONFLICT (key) DO NOTHING;
--> statement-breakpoint
INSERT INTO shelf (id, key, label, emoji, sort_order, system, template, unit, question, lane_seeds) VALUES
	(gen_random_uuid(), 'inbox', 'Inbox', '📥', 0, true, 'queue', 'document', 'What still needs deciding?', '[]'::jsonb),
	(gen_random_uuid(), 'identity', 'IDs', '🪪', 10, true, 'wallet', 'person', 'Does everybody hold a valid document?', '[]'::jsonb),
	(gen_random_uuid(), 'statements', 'Statements', '🧾', 20, true, 'completeness', 'account', 'Is any month missing?', '[]'::jsonb),
	(gen_random_uuid(), 'income_tax', 'Income & Tax', '🏛️', 30, true, 'dossier', 'organisation', 'Which filing never arrived?', '[]'::jsonb),
	(gen_random_uuid(), 'health', 'Health', '🩺', 40, true, 'timeline', 'person', 'What happened to this person, and when?', '[]'::jsonb),
	(gen_random_uuid(), 'inventory', 'Inventory', '🔧', 50, true, 'kit', 'subject', 'Is this still under warranty?', '[{"label":"Receipt","cadence":"once","every":1},{"label":"Warranty","cadence":"once","every":1},{"label":"Manual","cadence":"once","every":1}]'::jsonb),
	(gen_random_uuid(), 'property', 'Property', '🏠', 60, true, 'obligations', 'property', 'What does this address require of us?', '[{"label":"Home insurance","cadence":"yearly","every":1},{"label":"Boiler inspection","cadence":"yearly","every":1}]'::jsonb),
	(gen_random_uuid(), 'vehicles', 'Vehicles', '🚗', 70, false, 'obligations', 'subject', 'Is this vehicle covered and legal?', '[{"label":"Insurance","cadence":"yearly","every":1},{"label":"Technical inspection","cadence":"yearly","every":2},{"label":"Road tax","cadence":"yearly","every":1}]'::jsonb)
ON CONFLICT (key) DO NOTHING;
--> statement-breakpoint
INSERT INTO shelf_type (shelf_id, type, ordinal) VALUES
	((SELECT id FROM shelf WHERE key = 'identity'), 'id_document', 0),
	((SELECT id FROM shelf WHERE key = 'identity'), 'certificate', 1),
	((SELECT id FROM shelf WHERE key = 'statements'), 'bank_statement', 0),
	((SELECT id FROM shelf WHERE key = 'statements'), 'broker_report', 1),
	((SELECT id FROM shelf WHERE key = 'income_tax'), 'payslip', 0),
	((SELECT id FROM shelf WHERE key = 'income_tax'), 'tax_document', 1),
	((SELECT id FROM shelf WHERE key = 'income_tax'), 'certificate', 2),
	((SELECT id FROM shelf WHERE key = 'income_tax'), 'correspondence', 3),
	((SELECT id FROM shelf WHERE key = 'income_tax'), 'contract', 4),
	((SELECT id FROM shelf WHERE key = 'health'), 'medical_record', 0),
	((SELECT id FROM shelf WHERE key = 'health'), 'certificate', 1),
	((SELECT id FROM shelf WHERE key = 'health'), 'insurance_policy', 2),
	((SELECT id FROM shelf WHERE key = 'health'), 'invoice', 3),
	((SELECT id FROM shelf WHERE key = 'inventory'), 'warranty', 0),
	((SELECT id FROM shelf WHERE key = 'inventory'), 'manual', 1),
	((SELECT id FROM shelf WHERE key = 'inventory'), 'invoice', 2),
	((SELECT id FROM shelf WHERE key = 'inventory'), 'receipt', 3),
	((SELECT id FROM shelf WHERE key = 'inventory'), 'contract', 4),
	((SELECT id FROM shelf WHERE key = 'property'), 'insurance_policy', 0),
	((SELECT id FROM shelf WHERE key = 'property'), 'technical_plan', 1),
	((SELECT id FROM shelf WHERE key = 'property'), 'contract', 2),
	((SELECT id FROM shelf WHERE key = 'property'), 'invoice', 3),
	((SELECT id FROM shelf WHERE key = 'property'), 'correspondence', 4),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'insurance_policy', 0),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'contract', 1),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'invoice', 2),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'correspondence', 3),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'warranty', 4),
	((SELECT id FROM shelf WHERE key = 'vehicles'), 'manual', 5)
ON CONFLICT (shelf_id, type) DO NOTHING;
--> statement-breakpoint
INSERT INTO collection (id, key, name, emoji, question, sort_order) VALUES
	(gen_random_uuid(), 'cellar', 'Cellar', '🍷', 'What is worth opening, and when?', 0)
ON CONFLICT (key) DO NOTHING;
