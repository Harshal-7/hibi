CREATE TABLE "bills" (
	"id" text PRIMARY KEY NOT NULL,
	"tile" text NOT NULL,
	"icon" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"amount" integer NOT NULL,
	"every" text NOT NULL,
	"anchor" date NOT NULL,
	"next" date NOT NULL,
	"auto" boolean NOT NULL,
	"flow_id" text,
	"paid_on" date,
	"told" date
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" text PRIMARY KEY NOT NULL,
	"who" text NOT NULL,
	"why" text NOT NULL,
	"on" date NOT NULL,
	"done" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interviews" (
	"id" text PRIMARY KEY NOT NULL,
	"tile" text NOT NULL,
	"icon" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"who" text NOT NULL,
	"round" text NOT NULL,
	"date" date NOT NULL,
	"min" smallint NOT NULL,
	"len" smallint NOT NULL,
	"sheet" text NOT NULL,
	"list" jsonb NOT NULL,
	"done" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invites" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"date" date NOT NULL,
	"min" smallint,
	"len" integer NOT NULL,
	"place" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "links" (
	"name" text PRIMARY KEY NOT NULL,
	"on" boolean NOT NULL,
	"key_hash" text,
	"secret" text,
	"at" timestamp with time zone,
	"problem" text DEFAULT '' NOT NULL,
	"numbers" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_devices" (
	"endpoint" text PRIMARY KEY NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"device" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"key" text PRIMARY KEY NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "targets" (
	"id" text PRIMARY KEY NOT NULL,
	"tile" text NOT NULL,
	"icon" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"name" text NOT NULL,
	"has" integer NOT NULL,
	"needs" integer NOT NULL,
	"by" date
);
--> statement-breakpoint
CREATE TABLE "wins" (
	"id" text PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "reminders_at_index" ON "reminders" USING btree ("at");