CREATE TABLE "activity_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"action" text NOT NULL,
	"entity_type" text DEFAULT 'system' NOT NULL,
	"entity_id" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "colors" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"hex" text NOT NULL,
	"rgb" text NOT NULL,
	"brand" text NOT NULL,
	"finish_options" jsonb DEFAULT '["matte","eggshell","satin","glossy"]'::jsonb NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"undertone" text DEFAULT 'Neutral' NOT NULL,
	"lrv" integer DEFAULT 50 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "colors_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"project_id" text,
	"rating" integer NOT NULL,
	"comment" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patterns" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"style" text NOT NULL,
	"image_url" text NOT NULL,
	"scale_factor" double precision DEFAULT 1 NOT NULL,
	"dimensions" text DEFAULT '53cm × 10m roll' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "patterns_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "preset_rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"room_type" text NOT NULL,
	"image_url" text NOT NULL,
	"default_polygon" jsonb NOT NULL,
	"default_secondary_polygon" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "preset_rooms_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "project_trials" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"label" text NOT NULL,
	"wall_mode" text DEFAULT 'solid' NOT NULL,
	"primary_color_id" text,
	"secondary_color_id" text,
	"pattern_id" text,
	"finish" text DEFAULT 'matte' NOT NULL,
	"opacity" double precision DEFAULT 0.85 NOT NULL,
	"brightness" double precision DEFAULT 1 NOT NULL,
	"pattern_scale" double precision DEFAULT 1 NOT NULL,
	"dual_split_ratio" double precision DEFAULT 0.55 NOT NULL,
	"dual_split_direction" text DEFAULT 'horizontal' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"room_type" text DEFAULT 'Living Room' NOT NULL,
	"source_type" text DEFAULT 'preset' NOT NULL,
	"original_image_url" text NOT NULL,
	"preview_image_url" text,
	"wall_mode" text DEFAULT 'solid' NOT NULL,
	"selection_tool" text DEFAULT 'polygon' NOT NULL,
	"polygons_json" jsonb DEFAULT '{"polygons":[],"brushStrokes":[]}'::jsonb NOT NULL,
	"primary_color_id" text,
	"secondary_color_id" text,
	"pattern_id" text,
	"dual_split_ratio" double precision DEFAULT 0.55 NOT NULL,
	"dual_split_direction" text DEFAULT 'horizontal' NOT NULL,
	"finish" text DEFAULT 'matte' NOT NULL,
	"opacity" double precision DEFAULT 0.85 NOT NULL,
	"brightness" double precision DEFAULT 1 NOT NULL,
	"pattern_scale" double precision DEFAULT 1 NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"description" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"favorite_color_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"favorite_pattern_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"session_seconds" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_trials" ADD CONSTRAINT "project_trials_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_trials" ADD CONSTRAINT "project_trials_primary_color_id_colors_id_fk" FOREIGN KEY ("primary_color_id") REFERENCES "public"."colors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_trials" ADD CONSTRAINT "project_trials_secondary_color_id_colors_id_fk" FOREIGN KEY ("secondary_color_id") REFERENCES "public"."colors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_trials" ADD CONSTRAINT "project_trials_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_primary_color_id_colors_id_fk" FOREIGN KEY ("primary_color_id") REFERENCES "public"."colors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_secondary_color_id_colors_id_fk" FOREIGN KEY ("secondary_color_id") REFERENCES "public"."colors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_pattern_id_patterns_id_fk" FOREIGN KEY ("pattern_id") REFERENCES "public"."patterns"("id") ON DELETE set null ON UPDATE no action;