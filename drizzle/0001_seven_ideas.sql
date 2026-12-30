CREATE TABLE "flows" (
	"id" text PRIMARY KEY NOT NULL,
	"tile" text NOT NULL,
	"icon" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"way" text NOT NULL,
	"monthly" jsonb NOT NULL,
	"sort" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nights" (
	"date" date PRIMARY KEY NOT NULL,
	"bed" smallint,
	"up" smallint,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY NOT NULL,
	"flow_id" text NOT NULL,
	"date" date NOT NULL,
	"amount" integer NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pins" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"picture" text,
	"text" text NOT NULL,
	"tile" text NOT NULL,
	"goal_id" text,
	"x" smallint NOT NULL,
	"y" smallint NOT NULL,
	"size" smallint NOT NULL,
	"turn" smallint NOT NULL,
	"sort" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rare_days" (
	"rare_id" text NOT NULL,
	"date" date NOT NULL,
	CONSTRAINT "rare_days_rare_id_date_pk" PRIMARY KEY("rare_id","date")
);
--> statement-breakpoint
CREATE TABLE "rares" (
	"id" text PRIMARY KEY NOT NULL,
	"tile" text NOT NULL,
	"icon" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"every" smallint,
	"sort" bigint NOT NULL
);
--> statement-breakpoint
CREATE INDEX "payments_date_index" ON "payments" USING btree ("date");