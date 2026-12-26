CREATE TABLE IF NOT EXISTS "pv_users" (
    "id" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "email" text NOT NULL UNIQUE,
    "password_hash" text NOT NULL,
    "role" text DEFAULT 'user' NOT NULL,
    "favorite_color_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "favorite_pattern_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "session_seconds" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pv_colors" (
    "id" text PRIMARY KEY NOT NULL,
    "code" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "hex" text NOT NULL,
    "rgb" text NOT NULL,
    "brand" text NOT NULL,
    "finish_options" jsonb DEFAULT '["matte","eggshell","satin","glossy"]'::jsonb NOT NULL,
    "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "undertone" text DEFAULT 'Neutral' NOT NULL,
    "lrv" integer DEFAULT 50 NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pv_patterns" (
    "id" text PRIMARY KEY NOT NULL,
    "code" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "description" text NOT NULL,
    "style" text NOT NULL,
    "image_url" text NOT NULL,
    "scale_factor" double precision DEFAULT 1.0 NOT NULL,
    "dimensions" text DEFAULT '53cm × 10m roll' NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pv_preset_rooms" (
    "id" text PRIMARY KEY NOT NULL,
    "slug" text NOT NULL UNIQUE,
    "name" text NOT NULL,
    "room_type" text NOT NULL,
    "image_url" text NOT NULL,
    "default_polygon" jsonb NOT NULL,
    "default_secondary_polygon" jsonb,
    "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pv_projects" (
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
    "brightness" double precision DEFAULT 1.0 NOT NULL,
    "pattern_scale" double precision DEFAULT 1.0 NOT NULL,
    "notes" text DEFAULT '' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "pv_projects_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "pv_users"("id") ON DELETE CASCADE,
    CONSTRAINT "pv_projects_primary_color_id_fkey"
        FOREIGN KEY ("primary_color_id") REFERENCES "pv_colors"("id") ON DELETE SET NULL,
    CONSTRAINT "pv_projects_secondary_color_id_fkey"
        FOREIGN KEY ("secondary_color_id") REFERENCES "pv_colors"("id") ON DELETE SET NULL,
    CONSTRAINT "pv_projects_pattern_id_fkey"
        FOREIGN KEY ("pattern_id") REFERENCES "pv_patterns"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "pv_project_trials" (
    "id" text PRIMARY KEY NOT NULL,
    "project_id" text NOT NULL,
    "label" text NOT NULL,
    "wall_mode" text DEFAULT 'solid' NOT NULL,
    "primary_color_id" text,
    "secondary_color_id" text,
    "pattern_id" text,
    "finish" text DEFAULT 'matte' NOT NULL,
    "opacity" double precision DEFAULT 0.85 NOT NULL,
    "brightness" double precision DEFAULT 1.0 NOT NULL,
    "pattern_scale" double precision DEFAULT 1.0 NOT NULL,
    "dual_split_ratio" double precision DEFAULT 0.55 NOT NULL,
    "dual_split_direction" text DEFAULT 'horizontal' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "pv_project_trials_project_id_fkey"
        FOREIGN KEY ("project_id") REFERENCES "pv_projects"("id") ON DELETE CASCADE,
    CONSTRAINT "pv_project_trials_primary_color_id_fkey"
        FOREIGN KEY ("primary_color_id") REFERENCES "pv_colors"("id") ON DELETE SET NULL,
    CONSTRAINT "pv_project_trials_secondary_color_id_fkey"
        FOREIGN KEY ("secondary_color_id") REFERENCES "pv_colors"("id") ON DELETE SET NULL,
    CONSTRAINT "pv_project_trials_pattern_id_fkey"
        FOREIGN KEY ("pattern_id") REFERENCES "pv_patterns"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "pv_activity_logs" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" text,
    "action" text NOT NULL,
    "entity_type" text DEFAULT 'system' NOT NULL,
    "entity_id" text,
    "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "pv_activity_logs_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "pv_users"("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "pv_system_settings" (
    "key" text PRIMARY KEY NOT NULL,
    "value" jsonb NOT NULL,
    "description" text NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pv_feedback" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" text,
    "project_id" text,
    "rating" integer NOT NULL,
    "comment" text DEFAULT '' NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "pv_feedback_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "pv_users"("id") ON DELETE SET NULL,
    CONSTRAINT "pv_feedback_project_id_fkey"
        FOREIGN KEY ("project_id") REFERENCES "pv_projects"("id") ON DELETE SET NULL
);
