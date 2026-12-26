import type { WallSelectionData } from "@/db/schema";

export interface PaintColor {
  id: string;
  code: string;
  name: string;
  hex: string;
  rgb: string;
  brand: string;
  finishOptions: string[];
  tags: string[];
  undertone: string;
  lrv: number;
  isActive: boolean;
  createdAt?: string | Date;
}

export interface PatternItem {
  id: string;
  code: string;
  name: string;
  description: string;
  style: string;
  imageUrl: string;
  scaleFactor: number;
  dimensions: string;
  isActive: boolean;
  createdAt?: string | Date;
}

export interface PresetRoom {
  id: string;
  slug: string;
  name: string;
  roomType: string;
  imageUrl: string;
  defaultPolygon: Array<{ x: number; y: number }>;
  defaultSecondaryPolygon: Array<{ x: number; y: number }> | null;
}

export interface TrialItem {
  id: string;
  projectId: string;
  label: string;
  wallMode: "solid" | "dual-tone" | "pattern";
  primaryColorId: string | null;
  secondaryColorId: string | null;
  patternId: string | null;
  finish: "matte" | "eggshell" | "satin" | "glossy";
  opacity: number;
  brightness: number;
  patternScale: number;
  dualSplitRatio: number;
  dualSplitDirection: "horizontal" | "vertical";
  primaryColor?: PaintColor | null;
  secondaryColor?: PaintColor | null;
  pattern?: PatternItem | null;
  createdAt: string | Date;
}

export interface ProjectItem {
  id: string;
  userId: string;
  title: string;
  roomType: string;
  sourceType: "preset" | "upload";
  originalImageUrl: string;
  previewImageUrl: string | null;
  wallMode: "solid" | "dual-tone" | "pattern";
  selectionTool: "polygon" | "brush";
  polygonsJson: WallSelectionData;
  primaryColorId: string | null;
  secondaryColorId: string | null;
  patternId: string | null;
  dualSplitRatio: number;
  dualSplitDirection: "horizontal" | "vertical";
  finish: "matte" | "eggshell" | "satin" | "glossy";
  opacity: number;
  brightness: number;
  patternScale: number;
  notes: string;
  primaryColor?: PaintColor | null;
  secondaryColor?: PaintColor | null;
  pattern?: PatternItem | null;
  owner?: { id: string; name: string; email: string } | null;
  trialCount?: number;
  trials?: TrialItem[];
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  favoriteColorIds: string[];
  favoritePatternIds: string[];
}
