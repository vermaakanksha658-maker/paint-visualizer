import {
  pgTable,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export type Point2D = {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
};

export type BrushStroke = {
  id: string;
  size: number; // normalized relative to canvas width
  mode: "paint" | "erase";
  points: Point2D[];
};

export type WallSelectionData = {
  polygons: Point2D[][];
  brushStrokes: BrushStroke[];
};

export const users = pgTable("pv_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // 'user' | 'admin'
  favoriteColorIds: jsonb("favorite_color_ids").$type<string[]>().notNull().default([]),
  favoritePatternIds: jsonb("favorite_pattern_ids").$type<string[]>().notNull().default([]),
  sessionSeconds: integer("session_seconds").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const colors = pgTable("pv_colors", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  hex: text("hex").notNull(),
  rgb: text("rgb").notNull(),
  brand: text("brand").notNull(),
  finishOptions: jsonb("finish_options")
    .$type<string[]>()
    .notNull()
    .default(["matte", "eggshell", "satin", "glossy"]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  undertone: text("undertone").notNull().default("Neutral"),
  lrv: integer("lrv").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const patterns = pgTable("pv_patterns", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  style: text("style").notNull(),
  imageUrl: text("image_url").notNull(),
  scaleFactor: doublePrecision("scale_factor").notNull().default(1.0),
  dimensions: text("dimensions").notNull().default("53cm × 10m roll"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const presetRooms = pgTable("pv_preset_rooms", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  roomType: text("room_type").notNull(),
  imageUrl: text("image_url").notNull(),
  defaultPolygon: jsonb("default_polygon").$type<Point2D[]>().notNull(),
  defaultSecondaryPolygon: jsonb("default_secondary_polygon").$type<Point2D[] | null>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("pv_projects", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  roomType: text("room_type").notNull().default("Living Room"),
  sourceType: text("source_type").notNull().default("preset"), // 'upload' | 'preset'
  originalImageUrl: text("original_image_url").notNull(),
  previewImageUrl: text("preview_image_url"),
  wallMode: text("wall_mode").notNull().default("solid"), // 'solid' | 'dual-tone' | 'pattern'
  selectionTool: text("selection_tool").notNull().default("polygon"), // 'polygon' | 'brush'
  polygonsJson: jsonb("polygons_json")
    .$type<WallSelectionData>()
    .notNull()
    .default({ polygons: [], brushStrokes: [] }),
  primaryColorId: text("primary_color_id").references(() => colors.id, {
    onDelete: "set null",
  }),
  secondaryColorId: text("secondary_color_id").references(() => colors.id, {
    onDelete: "set null",
  }),
  patternId: text("pattern_id").references(() => patterns.id, {
    onDelete: "set null",
  }),
  dualSplitRatio: doublePrecision("dual_split_ratio").notNull().default(0.55),
  dualSplitDirection: text("dual_split_direction").notNull().default("horizontal"), // 'horizontal' | 'vertical'
  finish: text("finish").notNull().default("matte"), // 'matte' | 'eggshell' | 'satin' | 'glossy'
  opacity: doublePrecision("opacity").notNull().default(0.85),
  brightness: doublePrecision("brightness").notNull().default(1.0),
  patternScale: doublePrecision("pattern_scale").notNull().default(1.0),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const projectTrials = pgTable("pv_project_trials", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  wallMode: text("wall_mode").notNull().default("solid"),
  primaryColorId: text("primary_color_id").references(() => colors.id, {
    onDelete: "set null",
  }),
  secondaryColorId: text("secondary_color_id").references(() => colors.id, {
    onDelete: "set null",
  }),
  patternId: text("pattern_id").references(() => patterns.id, {
    onDelete: "set null",
  }),
  finish: text("finish").notNull().default("matte"),
  opacity: doublePrecision("opacity").notNull().default(0.85),
  brightness: doublePrecision("brightness").notNull().default(1.0),
  patternScale: doublePrecision("pattern_scale").notNull().default(1.0),
  dualSplitRatio: doublePrecision("dual_split_ratio").notNull().default(0.55),
  dualSplitDirection: text("dual_split_direction").notNull().default("horizontal"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const activityLogs = pgTable("pv_activity_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull().default("system"),
  entityId: text("entity_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const systemSettings = pgTable("pv_system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  description: text("description").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedback = pgTable("pv_feedback", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
