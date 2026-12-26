import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(1, "Password is required"),
});

export const pointSchema = z.object({
  x: z.number().min(-0.05).max(1.05),
  y: z.number().min(-0.05).max(1.05),
});

export const brushStrokeSchema = z.object({
  id: z.string().min(1).max(64),
  size: z.number().min(0.004).max(0.25),
  mode: z.enum(["paint", "erase"]),
  points: z.array(pointSchema).min(1).max(2000),
});

export const wallSelectionSchema = z.object({
  polygons: z.array(z.array(pointSchema).min(3).max(200)).max(20),
  brushStrokes: z.array(brushStrokeSchema).max(200),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(120),
  roomType: z.string().trim().min(1).max(60).default("Living Room"),
  sourceType: z.enum(["preset", "upload"]).default("preset"),
  originalImageUrl: z.string().min(1).max(500),
  previewDataUrl: z.string().max(4_500_000).optional(),
  wallMode: z.enum(["solid", "dual-tone", "pattern"]).default("solid"),
  selectionTool: z.enum(["polygon", "brush"]).default("polygon"),
  polygonsJson: wallSelectionSchema.default({ polygons: [], brushStrokes: [] }),
  primaryColorId: z.string().uuid().nullable().optional(),
  secondaryColorId: z.string().uuid().nullable().optional(),
  patternId: z.string().uuid().nullable().optional(),
  dualSplitRatio: z.number().min(0.1).max(0.9).default(0.55),
  dualSplitDirection: z.enum(["horizontal", "vertical"]).default("horizontal"),
  finish: z.enum(["matte", "eggshell", "satin", "glossy"]).default("matte"),
  opacity: z.number().min(0.1).max(1).default(0.85),
  brightness: z.number().min(0.6).max(1.4).default(1.0),
  patternScale: z.number().min(0.4).max(2.5).default(1.0),
  notes: z.string().max(1000).default(""),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  previewDataUrl: z.string().max(4_500_000).optional(),
});

export const createTrialSchema = z.object({
  label: z.string().trim().min(1).max(100),
  wallMode: z.enum(["solid", "dual-tone", "pattern"]).default("solid"),
  primaryColorId: z.string().uuid().nullable().optional(),
  secondaryColorId: z.string().uuid().nullable().optional(),
  patternId: z.string().uuid().nullable().optional(),
  finish: z.enum(["matte", "eggshell", "satin", "glossy"]).default("matte"),
  opacity: z.number().min(0.1).max(1).default(0.85),
  brightness: z.number().min(0.6).max(1.4).default(1.0),
  patternScale: z.number().min(0.4).max(2.5).default(1.0),
  dualSplitRatio: z.number().min(0.1).max(0.9).default(0.55),
  dualSplitDirection: z.enum(["horizontal", "vertical"]).default("horizontal"),
});

export const colorInputSchema = z.object({
  code: z.string().trim().min(2).max(24),
  name: z.string().trim().min(2).max(80),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Hex must be in #RRGGBB format"),
  brand: z.string().trim().min(2).max(60),
  finishOptions: z
    .array(z.enum(["matte", "eggshell", "satin", "glossy"]))
    .min(1)
    .default(["matte", "eggshell", "satin", "glossy"]),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]),
  undertone: z.string().trim().min(2).max(32).default("Neutral"),
  lrv: z.number().int().min(1).max(99).default(50),
  isActive: z.boolean().default(true),
});

export const patternInputSchema = z.object({
  code: z.string().trim().min(2).max(24),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(300),
  style: z.string().trim().min(2).max(40),
  imageUrl: z.string().trim().min(1).max(500),
  scaleFactor: z.number().min(0.3).max(3.0).default(1.0),
  dimensions: z.string().trim().min(2).max(60).default("53cm × 10m roll"),
  isActive: z.boolean().default(true),
});

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default(""),
  projectId: z.string().uuid().nullable().optional(),
});

export const settingUpdateSchema = z.object({
  key: z.string().trim().min(2).max(80),
  value: z.unknown(),
  description: z.string().trim().max(240).optional(),
});
