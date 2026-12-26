"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import type {
  PaintColor,
  PatternItem,
  PresetRoom,
  ProjectItem,
  TrialItem,
} from "@/lib/types";
import type { Point2D, BrushStroke, WallSelectionData } from "@/db/schema";
import { formatFinishLabel, getFinishSheenAlpha } from "@/lib/color-utils";
import {
  Upload,
  MousePointer2,
  Pentagon,
  Brush,
  Eraser,
  Undo2,
  Trash2,
  RotateCcw,
  SplitSquareHorizontal,
  Eye,
  Download,
  Save,
  Plus,
  Search,
  Heart,
  Check,
  Sparkles,
  Info,
  MoveHorizontal,
  Star,
  X,
  Layers,
  ImagePlus,
  AlertCircle,
} from "lucide-react";

type ToolMode = "drag" | "polygon" | "brush" | "erase";
type WallMode = "solid" | "dual-tone" | "pattern";
type FinishType = "matte" | "eggshell" | "satin" | "glossy";

interface StudioProps {
  initialColors: PaintColor[];
  initialPatterns: PatternItem[];
  presetRooms: PresetRoom[];
  initialProject?: ProjectItem | null;
  initialRoomSlug?: string;
  initialColorCode?: string;
  initialPatternCode?: string;
  disclaimerText?: string;
}

export function VisualizerStudio({
  initialColors,
  initialPatterns,
  presetRooms,
  initialProject,
  initialRoomSlug,
  initialColorCode,
  initialPatternCode,
  disclaimerText,
}: StudioProps) {
  const router = useRouter();
  const { user, toggleFavorite } = useAuth();

  // Pick starting room
  const startingPreset = useMemo(() => {
    if (initialRoomSlug) {
      return presetRooms.find((r) => r.slug === initialRoomSlug) || presetRooms[0];
    }
    return presetRooms[0];
  }, [initialRoomSlug, presetRooms]);

  // Project metadata
  const [projectId, setProjectId] = useState<string | null>(initialProject?.id ?? null);
  const [projectTitle, setProjectTitle] = useState<string>(
    initialProject?.title || `${startingPreset?.name || "My Room"} Redesign`
  );
  const [roomType, setRoomType] = useState<string>(
    initialProject?.roomType || startingPreset?.roomType || "Living Room"
  );
  const [sourceType, setSourceType] = useState<"preset" | "upload">(
    initialProject?.sourceType || "preset"
  );
  const [imageUrl, setImageUrl] = useState<string>(
    initialProject?.originalImageUrl || startingPreset?.imageUrl || "/images/room-living.jpg"
  );
  const [trials, setTrials] = useState<TrialItem[]>(initialProject?.trials || []);

  // Mask geometry state
  const initialSelection: WallSelectionData = initialProject?.polygonsJson || {
    polygons: startingPreset ? [startingPreset.defaultPolygon] : [],
    brushStrokes: [],
  };
  const [polygons, setPolygons] = useState<Point2D[][]>(initialSelection.polygons || []);
  const [brushStrokes, setBrushStrokes] = useState<BrushStroke[]>(
    initialSelection.brushStrokes || []
  );
  const [draftPolygon, setDraftPolygon] = useState<Point2D[]>([]);
  const [history, setHistory] = useState<WallSelectionData[]>([]);

  // Active tool & visual settings
  const [tool, setTool] = useState<ToolMode>("drag");
  const [brushSize, setBrushSize] = useState<number>(0.032);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [wallMode, setWallMode] = useState<WallMode>(() => {
    if (initialProject) return initialProject.wallMode;
    if (initialPatternCode) return "pattern";
    return "solid";
  });

  const defaultPrimary = useMemo(() => {
    if (initialProject?.primaryColorId) return initialProject.primaryColorId;
    if (initialColorCode) {
      const found = initialColors.find((c) => c.code.toUpperCase() === initialColorCode.toUpperCase());
      if (found) return found.id;
    }
    return initialColors.find((c) => c.code === "HW-B402")?.id || initialColors[0]?.id || null;
  }, [initialProject, initialColorCode, initialColors]);

  const defaultSecondary = useMemo(() => {
    if (initialProject?.secondaryColorId) return initialProject.secondaryColorId;
    return initialColors.find((c) => c.code === "HW-N101")?.id || initialColors[1]?.id || null;
  }, [initialProject, initialColors]);

  const defaultPattern = useMemo(() => {
    if (initialProject?.patternId) return initialProject.patternId;
    if (initialPatternCode) {
      const found = initialPatterns.find(
        (p) => p.code.toUpperCase() === initialPatternCode.toUpperCase()
      );
      if (found) return found.id;
    }
    return initialPatterns[0]?.id || null;
  }, [initialProject, initialPatternCode, initialPatterns]);

  const [primaryColorId, setPrimaryColorId] = useState<string | null>(defaultPrimary);
  const [secondaryColorId, setSecondaryColorId] = useState<string | null>(defaultSecondary);
  const [activeSlot, setActiveSlot] = useState<"primary" | "secondary">("primary");
  const [patternId, setPatternId] = useState<string | null>(defaultPattern);
  const [finish, setFinish] = useState<FinishType>(initialProject?.finish || "matte");
  const [opacity, setOpacity] = useState<number>(initialProject?.opacity ?? 0.86);
  const [brightness, setBrightness] = useState<number>(initialProject?.brightness ?? 1.0);
  const [patternScale, setPatternScale] = useState<number>(initialProject?.patternScale ?? 1.0);
  const [dualSplitRatio, setDualSplitRatio] = useState<number>(
    initialProject?.dualSplitRatio ?? 0.56
  );
  const [dualSplitDirection, setDualSplitDirection] = useState<"horizontal" | "vertical">(
    initialProject?.dualSplitDirection || "horizontal"
  );

  // Compare Before/After state
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [compareSplit, setCompareSplit] = useState<number>(52);
  const [peekOriginal, setPeekOriginal] = useState<boolean>(false);

  // Catalog filter state
  const [colorSearch, setColorSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");

  // UI feedback states
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [trialLabel, setTrialLabel] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");

  // Image elements & canvas refs
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [roomImg, setRoomImg] = useState<HTMLImageElement | null>(null);
  const [patternImg, setPatternImg] = useState<HTMLImageElement | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 1200,
    height: 800,
  });

  // Pointer interaction refs
  const draggingVertexRef = useRef<{ polyIdx: number; ptIdx: number } | null>(null);
  const activeStrokeRef = useRef<BrushStroke | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  const primaryColor = useMemo(
    () => initialColors.find((c) => c.id === primaryColorId) || initialColors[0] || null,
    [initialColors, primaryColorId]
  );
  const secondaryColor = useMemo(
    () => initialColors.find((c) => c.id === secondaryColorId) || initialColors[1] || null,
    [initialColors, secondaryColorId]
  );
  const selectedPattern = useMemo(
    () => initialPatterns.find((p) => p.id === patternId) || initialPatterns[0] || null,
    [initialPatterns, patternId]
  );

  const showToast = useCallback((type: "ok" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  // Load room photo HTMLImageElement
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      const maxW = 1280;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      setCanvasDims({
        width: Math.round(img.naturalWidth * scale),
        height: Math.round(img.naturalHeight * scale),
      });
      setRoomImg(img);
    };
    img.onerror = () => {
      if (active) showToast("error", "Could not load room image.");
    };
    img.src = imageUrl;
    return () => {
      active = false;
    };
  }, [imageUrl, showToast]);

  // Load active pattern texture
  useEffect(() => {
    const url = selectedPattern?.imageUrl;
    if (!url) return;
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (active) setPatternImg(img);
    };
    img.src = url;
    return () => {
      active = false;
    };
  }, [selectedPattern?.imageUrl]);

  // Core pure render function reusable for live canvas & PNG export
  const renderSceneToCanvas = useCallback(
    (
      targetCanvas: HTMLCanvasElement,
      options: {
        includeHandles: boolean;
        includeCompareSplit: boolean;
        forceOriginal: boolean;
        includeFooterCard?: boolean;
      }
    ) => {
      if (!roomImg) return;
      const { width, height } = canvasDims;
      const footerH = options.includeFooterCard ? 88 : 0;

      targetCanvas.width = width;
      targetCanvas.height = height + footerH;
      const ctx = targetCanvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

      // 1. Draw base unpainted room image
      ctx.drawImage(roomImg, 0, 0, width, height);

      if (!options.forceOriginal && (polygons.length > 0 || brushStrokes.length > 0)) {
        // 2. Build offscreen Mask Canvas
        const maskCanvas = document.createElement("canvas");
        maskCanvas.width = width;
        maskCanvas.height = height;
        const mCtx = maskCanvas.getContext("2d");

        if (mCtx) {
          mCtx.fillStyle = "#FFFFFF";
          let minX = width;
          let minY = height;
          let maxX = 0;
          let maxY = 0;

          for (const poly of polygons) {
            if (poly.length < 3) continue;
            mCtx.beginPath();
            poly.forEach((pt, idx) => {
              const px = pt.x * width;
              const py = pt.y * height;
              if (px < minX) minX = px;
              if (py < minY) minY = py;
              if (px > maxX) maxX = px;
              if (py > maxY) maxY = py;
              if (idx === 0) mCtx.moveTo(px, py);
              else mCtx.lineTo(px, py);
            });
            mCtx.closePath();
            mCtx.fill();
          }

          mCtx.lineCap = "round";
          mCtx.lineJoin = "round";
          for (const stroke of brushStrokes) {
            if (stroke.points.length === 0) continue;
            mCtx.globalCompositeOperation =
              stroke.mode === "erase" ? "destination-out" : "source-over";
            mCtx.strokeStyle = "#FFFFFF";
            mCtx.fillStyle = "#FFFFFF";
            const pxSize = Math.max(4, stroke.size * width);
            mCtx.lineWidth = pxSize;
            if (stroke.points.length === 1) {
              const p = stroke.points[0];
              mCtx.beginPath();
              mCtx.arc(p.x * width, p.y * height, pxSize / 2, 0, Math.PI * 2);
              mCtx.fill();
              if (stroke.mode === "paint") {
                minX = Math.min(minX, p.x * width - pxSize / 2);
                minY = Math.min(minY, p.y * height - pxSize / 2);
                maxX = Math.max(maxX, p.x * width + pxSize / 2);
                maxY = Math.max(maxY, p.y * height + pxSize / 2);
              }
            } else {
              mCtx.beginPath();
              stroke.points.forEach((pt, i) => {
                const px = pt.x * width;
                const py = pt.y * height;
                if (stroke.mode === "paint") {
                  if (px < minX) minX = px;
                  if (py < minY) minY = py;
                  if (px > maxX) maxX = px;
                  if (py > maxY) maxY = py;
                }
                if (i === 0) mCtx.moveTo(px, py);
                else mCtx.lineTo(px, py);
              });
              mCtx.stroke();
            }
          }
          mCtx.globalCompositeOperation = "source-over";

          if (minX >= maxX || minY >= maxY) {
            minX = 0;
            minY = 0;
            maxX = width;
            maxY = height;
          }

          // 3. Build offscreen Paint Layer Canvas
          const paintCanvas = document.createElement("canvas");
          paintCanvas.width = width;
          paintCanvas.height = height;
          const pCtx = paintCanvas.getContext("2d");

          if (pCtx) {
            if (wallMode === "solid" && primaryColor) {
              pCtx.fillStyle = primaryColor.hex;
              pCtx.fillRect(0, 0, width, height);
            } else if (wallMode === "dual-tone" && primaryColor && secondaryColor) {
              if (dualSplitDirection === "horizontal") {
                const splitY = minY + (maxY - minY) * dualSplitRatio;
                pCtx.fillStyle = primaryColor.hex;
                pCtx.fillRect(0, 0, width, splitY);
                pCtx.fillStyle = secondaryColor.hex;
                pCtx.fillRect(0, splitY, width, height - splitY);
                // Crisp subtle chair-rail molding shadow
                pCtx.fillStyle = "rgba(255,255,255,0.4)";
                pCtx.fillRect(0, splitY - 2, width, 2);
                pCtx.fillStyle = "rgba(0,0,0,0.12)";
                pCtx.fillRect(0, splitY, width, 2);
              } else {
                const splitX = minX + (maxX - minX) * dualSplitRatio;
                pCtx.fillStyle = primaryColor.hex;
                pCtx.fillRect(0, 0, splitX, height);
                pCtx.fillStyle = secondaryColor.hex;
                pCtx.fillRect(splitX, 0, width - splitX, height);
                pCtx.fillStyle = "rgba(0,0,0,0.08)";
                pCtx.fillRect(splitX - 1, 0, 2, height);
              }
            } else if (wallMode === "pattern" && patternImg) {
              const tile = document.createElement("canvas");
              const baseTileSize = Math.round(
                240 * patternScale * (selectedPattern?.scaleFactor || 1)
              );
              const clampedTile = Math.max(80, Math.min(520, baseTileSize));
              tile.width = clampedTile;
              tile.height = clampedTile;
              const tCtx = tile.getContext("2d");
              if (tCtx) {
                tCtx.drawImage(patternImg, 0, 0, clampedTile, clampedTile);
                const patternObj = pCtx.createPattern(tile, "repeat");
                if (patternObj) {
                  pCtx.fillStyle = patternObj;
                  pCtx.fillRect(0, 0, width, height);
                }
              }
            } else if (primaryColor) {
              pCtx.fillStyle = primaryColor.hex;
              pCtx.fillRect(0, 0, width, height);
            }

            // Softly clip paint to mask
            pCtx.globalCompositeOperation = "destination-in";
            pCtx.drawImage(maskCanvas, 0, 0);
            pCtx.globalCompositeOperation = "source-over";

            // 4. Optional wall brightness adjustment on masked area
            if (Math.abs(brightness - 1.0) > 0.01) {
              const litCanvas = document.createElement("canvas");
              litCanvas.width = width;
              litCanvas.height = height;
              const lCtx = litCanvas.getContext("2d");
              if (lCtx) {
                lCtx.filter = `brightness(${brightness})`;
                lCtx.drawImage(roomImg, 0, 0, width, height);
                lCtx.filter = "none";
                lCtx.globalCompositeOperation = "destination-in";
                lCtx.drawImage(maskCanvas, 0, 0);
                ctx.drawImage(litCanvas, 0, 0);
              }
            }

            // 5. Multiply composite preserves authentic daylight shadows & plaster texture!
            ctx.save();
            ctx.globalAlpha = opacity;
            ctx.globalCompositeOperation = "multiply";
            ctx.drawImage(paintCanvas, 0, 0);
            ctx.restore();

            // 6. Subtle finish sheen (eggshell / satin / glossy)
            const sheenAlpha = getFinishSheenAlpha(finish);
            if (sheenAlpha > 0) {
              const sheenCanvas = document.createElement("canvas");
              sheenCanvas.width = width;
              sheenCanvas.height = height;
              const sCtx = sheenCanvas.getContext("2d");
              if (sCtx) {
                const grad = sCtx.createLinearGradient(0, 0, width, height * 0.85);
                grad.addColorStop(0, `rgba(255,255,255,${sheenAlpha * 0.1})`);
                grad.addColorStop(0.32, `rgba(255,255,255,${sheenAlpha})`);
                grad.addColorStop(0.55, `rgba(255,255,255,${sheenAlpha * 0.18})`);
                grad.addColorStop(0.82, `rgba(255,255,255,${sheenAlpha * 0.65})`);
                grad.addColorStop(1, "rgba(255,255,255,0)");
                sCtx.fillStyle = grad;
                sCtx.fillRect(0, 0, width, height);
                sCtx.globalCompositeOperation = "destination-in";
                sCtx.drawImage(maskCanvas, 0, 0);

                ctx.save();
                ctx.globalCompositeOperation = "screen";
                ctx.drawImage(sheenCanvas, 0, 0);
                ctx.restore();
              }
            }
          }
        }
      }

      // 7. Before / After Split Clip Overlay
      if (options.includeCompareSplit) {
        const splitX = Math.round((compareSplit / 100) * width);
        ctx.save();
        ctx.beginPath();
        ctx.rect(splitX, 0, width - splitX, height);
        ctx.clip();
        ctx.drawImage(roomImg, 0, 0, width, height);
        ctx.restore();

        // Divider line
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "rgba(0,0,0,0.28)";
        ctx.shadowBlur = 8;
        ctx.fillRect(splitX - 1.5, 0, 3, height);
        ctx.restore();

        // Handle circle
        ctx.save();
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#E5E7EB";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(splitX, height / 2, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.moveTo(splitX - 8, height / 2);
        ctx.lineTo(splitX - 3, height / 2 - 5);
        ctx.lineTo(splitX - 3, height / 2 + 5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(splitX + 8, height / 2);
        ctx.lineTo(splitX + 3, height / 2 - 5);
        ctx.lineTo(splitX + 3, height / 2 + 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Labels
        ctx.save();
        ctx.font = "600 13px sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fillRect(16, 16, 72, 26);
        ctx.fillStyle = "#111827";
        ctx.fillText("AFTER", 30, 34);

        ctx.fillStyle = "rgba(17,24,39,0.78)";
        ctx.fillRect(width - 96, 16, 80, 26);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText("BEFORE", width - 82, 34);
        ctx.restore();
      }

      // 8. Editable Polygon Outline & Draggable Handles
      if (options.includeHandles && !options.forceOriginal && !options.includeCompareSplit) {
        if (tool === "drag" || tool === "polygon") {
          for (const poly of polygons) {
            if (poly.length < 3) continue;
            ctx.save();
            ctx.beginPath();
            poly.forEach((pt, idx) => {
              const px = pt.x * width;
              const py = pt.y * height;
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.stroke();
            ctx.setLineDash([]);

            if (tool === "drag") {
              for (const pt of poly) {
                const px = pt.x * width;
                const py = pt.y * height;
                ctx.beginPath();
                ctx.arc(px, py, 6.5, 0, Math.PI * 2);
                ctx.fillStyle = "#FFFFFF";
                ctx.fill();
                ctx.strokeStyle = "#111827";
                ctx.lineWidth = 2;
                ctx.stroke();
              }
            }
            ctx.restore();
          }
        }

        // Draft polygon being traced
        if (draftPolygon.length > 0) {
          ctx.save();
          ctx.beginPath();
          draftPolygon.forEach((pt, idx) => {
            const px = pt.x * width;
            const py = pt.y * height;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.strokeStyle = "#355C7D";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          draftPolygon.forEach((pt, idx) => {
            const px = pt.x * width;
            const py = pt.y * height;
            ctx.beginPath();
            ctx.arc(px, py, idx === 0 ? 9 : 6, 0, Math.PI * 2);
            ctx.fillStyle = idx === 0 ? "#111827" : "#FFFFFF";
            ctx.fill();
            ctx.strokeStyle = idx === 0 ? "#FFFFFF" : "#355C7D";
            ctx.lineWidth = 2;
            ctx.stroke();
          });
          ctx.restore();
        }
      }

      // 9. Optional Export Spec Footer Card
      if (options.includeFooterCard) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, height, width, footerH);
        ctx.fillStyle = "#E5E7EB";
        ctx.fillRect(0, height, width, 1);

        // Swatch box
        if (wallMode === "pattern" && patternImg) {
          ctx.drawImage(patternImg, 24, height + 18, 52, 52);
        } else if (wallMode === "dual-tone" && primaryColor && secondaryColor) {
          ctx.fillStyle = primaryColor.hex;
          ctx.fillRect(24, height + 18, 52, 26);
          ctx.fillStyle = secondaryColor.hex;
          ctx.fillRect(24, height + 44, 52, 26);
        } else if (primaryColor) {
          ctx.fillStyle = primaryColor.hex;
          ctx.fillRect(24, height + 18, 52, 52);
        }
        ctx.strokeStyle = "rgba(0,0,0,0.12)";
        ctx.strokeRect(24, height + 18, 52, 52);

        ctx.fillStyle = "#111827";
        ctx.font = "600 18px sans-serif";
        ctx.fillText(projectTitle, 92, height + 40);

        ctx.fillStyle = "#4B5563";
        ctx.font = "400 13px monospace";
        const specLine =
          wallMode === "pattern" && selectedPattern
            ? `PATTERN: ${selectedPattern.name} (${selectedPattern.code}) · ${selectedPattern.style} · ${formatFinishLabel(finish)}`
            : wallMode === "dual-tone" && primaryColor && secondaryColor
              ? `DUAL-TONE: ${primaryColor.name} ${primaryColor.hex} + ${secondaryColor.name} ${secondaryColor.hex} · ${formatFinishLabel(finish)}`
              : primaryColor
                ? `${primaryColor.brand} · ${primaryColor.name} (${primaryColor.code}) · ${primaryColor.hex} · ${primaryColor.rgb} · ${formatFinishLabel(finish)} · Opacity ${Math.round(opacity * 100)}%`
                : "";
        ctx.fillText(specLine, 92, height + 64);

        ctx.fillStyle = "#6B7280";
        ctx.font = "600 13px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("HueWall Smart Paint Visualizer", width - 24, height + 42);
        ctx.font = "400 11px sans-serif";
        ctx.fillText("Colors approximate daylight preview", width - 24, height + 60);
        ctx.textAlign = "left";
      }
    },
    [
      roomImg,
      canvasDims,
      polygons,
      brushStrokes,
      draftPolygon,
      wallMode,
      primaryColor,
      secondaryColor,
      patternImg,
      selectedPattern,
      patternScale,
      dualSplitRatio,
      dualSplitDirection,
      finish,
      opacity,
      brightness,
      compareSplit,
      tool,
      projectTitle,
    ]
  );

  // Redraw display canvas whenever any visual state changes
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas || !roomImg) return;
    renderSceneToCanvas(canvas, {
      includeHandles: showOverlay,
      includeCompareSplit: compareMode,
      forceOriginal: peekOriginal,
    });
  }, [renderSceneToCanvas, roomImg, showOverlay, compareMode, peekOriginal]);

  // Helper: convert mouse/pointer event to normalized 0..1 coordinates
  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const pushHistory = () => {
    setHistory((prev) => [
      ...prev.slice(-14),
      {
        polygons: polygons.map((poly) => poly.map((p) => ({ ...p }))),
        brushStrokes: brushStrokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
      },
    ]);
  };

  // Pointer handlers for Drag / Polygon / Brush / Eraser / Split compare
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (compareMode) {
      draggingSplitRef.current = true;
      setCompareSplit(Math.max(5, Math.min(95, pt.x * 100)));
      return;
    }

    if (tool === "drag") {
      // Find nearest vertex within ~0.025 normalized distance
      let best: { polyIdx: number; ptIdx: number; dist: number } | null = null;
      polygons.forEach((poly, polyIdx) => {
        poly.forEach((v, ptIdx) => {
          const dist = Math.hypot(v.x - pt.x, v.y - pt.y);
          if (dist < 0.028 && (!best || dist < best.dist)) {
            best = { polyIdx, ptIdx, dist };
          }
        });
      });
      if (best) {
        pushHistory();
        draggingVertexRef.current = {
          polyIdx: (best as { polyIdx: number; ptIdx: number }).polyIdx,
          ptIdx: (best as { polyIdx: number; ptIdx: number }).ptIdx,
        };
      }
      return;
    }

    if (tool === "polygon") {
      // Close polygon if clicking near first vertex
      if (draftPolygon.length >= 3) {
        const first = draftPolygon[0];
        if (Math.hypot(first.x - pt.x, first.y - pt.y) < 0.026) {
          pushHistory();
          setPolygons((prev) => [...prev, draftPolygon]);
          setDraftPolygon([]);
          setTool("drag");
          showToast("ok", "Wall area added! Choose a color or adjust nodes.");
          return;
        }
      }
      setDraftPolygon((prev) => [...prev, pt]);
      return;
    }

    if (tool === "brush" || tool === "erase") {
      pushHistory();
      const stroke: BrushStroke = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        size: brushSize,
        mode: tool === "brush" ? "paint" : "erase",
        points: [pt],
      };
      activeStrokeRef.current = stroke;
      setBrushStrokes((prev) => [...prev, stroke]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormPoint(e);

    if (draggingSplitRef.current && compareMode) {
      setCompareSplit(Math.max(5, Math.min(95, pt.x * 100)));
      return;
    }

    if (draggingVertexRef.current) {
      const { polyIdx, ptIdx } = draggingVertexRef.current;
      setPolygons((prev) =>
        prev.map((poly, pi) =>
          pi === polyIdx ? poly.map((p, vi) => (vi === ptIdx ? pt : p)) : poly
        )
      );
      return;
    }

    if (activeStrokeRef.current) {
      const current = activeStrokeRef.current;
      const last = current.points[current.points.length - 1];
      if (!last || Math.hypot(last.x - pt.x, last.y - pt.y) > 0.004) {
        const updatedStroke: BrushStroke = {
          ...current,
          points: [...current.points, pt],
        };
        activeStrokeRef.current = updatedStroke;
        setBrushStrokes((prev) =>
          prev.map((s) => (s.id === updatedStroke.id ? updatedStroke : s))
        );
      }
    }
  };

  const handlePointerUp = () => {
    draggingVertexRef.current = null;
    activeStrokeRef.current = null;
    draggingSplitRef.current = false;
  };

  const closeDraftPolygon = () => {
    if (draftPolygon.length < 3) {
      showToast("error", "Add at least 3 corner points to close a wall polygon.");
      return;
    }
    pushHistory();
    setPolygons((prev) => [...prev, draftPolygon]);
    setDraftPolygon([]);
    setTool("drag");
    showToast("ok", "Wall polygon closed and painted.");
  };

  const handleUndo = () => {
    if (draftPolygon.length > 0) {
      setDraftPolygon((prev) => prev.slice(0, -1));
      return;
    }
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setPolygons(prev.polygons);
    setBrushStrokes(prev.brushStrokes);
  };

  const handleClearMask = () => {
    pushHistory();
    setPolygons([]);
    setBrushStrokes([]);
    setDraftPolygon([]);
    showToast("ok", "Wall mask cleared. Use Polygon or Brush to select a wall.");
  };

  const switchPresetRoom = (preset: PresetRoom) => {
    setProjectId(null);
    setTrials([]);
    setProjectTitle(`${preset.name} Redesign`);
    setRoomType(preset.roomType);
    setSourceType("preset");
    setImageUrl(preset.imageUrl);
    setPolygons([preset.defaultPolygon]);
    setBrushStrokes([]);
    setDraftPolygon([]);
    setHistory([]);
    setCompareMode(false);
    showToast("ok", `Loaded ${preset.name} with pre-masked wall.`);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Upload failed.");
        return;
      }

      setProjectId(null);
      setTrials([]);
      setSourceType("upload");
      setProjectTitle(file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Uploaded Room");
      setImageUrl(data.url);
      setPolygons([]);
      setBrushStrokes([]);
      setDraftPolygon([]);
      setTool("polygon");
      setCompareMode(false);
      showToast("ok", "Room photo uploaded! Click wall corners to draw a polygon or use Brush.");
    } catch {
      showToast("error", "Could not upload image. Please check file format (JPG/PNG/WEBP).");
    } finally {
      setUploading(false);
    }
  };

  const buildPreviewDataUrl = (): string | undefined => {
    try {
      const tmp = document.createElement("canvas");
      renderSceneToCanvas(tmp, {
        includeHandles: false,
        includeCompareSplit: false,
        forceOriginal: false,
      });
      // Downscale thumbnail cleanly for fast DB save
      const thumb = document.createElement("canvas");
      const thumbW = 640;
      const thumbH = Math.round((tmp.height / tmp.width) * thumbW);
      thumb.width = thumbW;
      thumb.height = thumbH;
      const tCtx = thumb.getContext("2d");
      if (!tCtx) return undefined;
      tCtx.drawImage(tmp, 0, 0, thumbW, thumbH);
      return thumb.toDataURL("image/jpeg", 0.82);
    } catch {
      return undefined;
    }
  };

  const handleSaveProject = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: projectTitle.trim() || "Untitled Room Redesign",
        roomType,
        sourceType,
        originalImageUrl: imageUrl,
        previewDataUrl: buildPreviewDataUrl(),
        wallMode,
        selectionTool: tool === "brush" || tool === "erase" ? "brush" : "polygon",
        polygonsJson: { polygons, brushStrokes },
        primaryColorId,
        secondaryColorId,
        patternId,
        dualSplitRatio,
        dualSplitDirection,
        finish,
        opacity,
        brightness,
        patternScale,
      };

      const res = projectId
        ? await fetch(`/api/projects/${projectId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Could not save design.");
        return;
      }

      if (!projectId && data.project?.id) {
        setProjectId(data.project.id);
        router.replace(`/studio?project=${data.project.id}`, { scroll: false });
      }
      showToast("ok", projectId ? "Design updated in your gallery." : "Project saved!");
    } catch {
      showToast("error", "Network error while saving project.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTrial = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!projectId) {
      showToast("error", "Save your project first before adding comparison trials.");
      return;
    }
    const label =
      trialLabel.trim() ||
      (wallMode === "pattern"
        ? `${selectedPattern?.name || "Pattern"} · ${formatFinishLabel(finish)}`
        : wallMode === "dual-tone"
          ? `${primaryColor?.name.split(" ")[0] || "Top"} + ${secondaryColor?.name.split(" ")[0] || "Bottom"}`
          : `${primaryColor?.name || "Shade"} · ${formatFinishLabel(finish)}`);

    try {
      const res = await fetch(`/api/projects/${projectId}/trials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          wallMode,
          primaryColorId,
          secondaryColorId,
          patternId,
          finish,
          opacity,
          brightness,
          patternScale,
          dualSplitRatio,
          dualSplitDirection,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Could not save trial.");
        return;
      }
      setTrials((prev) => [data.trial, ...prev]);
      setTrialLabel("");
      setTrialModalOpen(false);
      showToast("ok", `Saved design trial "${label}".`);
    } catch {
      showToast("error", "Error saving design trial.");
    }
  };

  const applyTrial = (t: TrialItem) => {
    setWallMode(t.wallMode);
    if (t.primaryColorId) setPrimaryColorId(t.primaryColorId);
    if (t.secondaryColorId) setSecondaryColorId(t.secondaryColorId);
    if (t.patternId) setPatternId(t.patternId);
    setFinish(t.finish);
    setOpacity(t.opacity);
    setBrightness(t.brightness);
    setPatternScale(t.patternScale);
    setDualSplitRatio(t.dualSplitRatio);
    setDualSplitDirection(t.dualSplitDirection);
    showToast("ok", `Applied trial "${t.label}".`);
  };

  const handleDownloadPng = () => {
    if (!roomImg) return;
    const exportCanvas = document.createElement("canvas");
    renderSceneToCanvas(exportCanvas, {
      includeHandles: false,
      includeCompareSplit: false,
      forceOriginal: false,
      includeFooterCard: true,
    });
    const link = document.createElement("a");
    const safeName = projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.download = `${safeName || "huewall-preview"}.png`;
    link.href = exportCanvas.toDataURL("image/png");
    link.click();

    fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "design_downloaded",
        entityId: projectId || undefined,
        metadata: { title: projectTitle, wallMode },
      }),
    }).catch(() => {});

    showToast("ok", "High-res PNG downloaded with paint specification card!");
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: feedbackComment, projectId }),
      });
      if (res.ok) {
        setFeedbackOpen(false);
        setFeedbackComment("");
        showToast("ok", "Thank you! Your satisfaction feedback was recorded.");
      }
    } catch {
      showToast("error", "Could not submit feedback.");
    }
  };

  // Filtered color catalog
  const filteredColors = useMemo(() => {
    return initialColors.filter((c) => {
      if (brandFilter === "favorites") {
        if (!user?.favoriteColorIds.includes(c.id)) return false;
      } else if (brandFilter !== "all" && c.brand !== brandFilter) {
        return false;
      }
      if (colorSearch.trim()) {
        const q = colorSearch.trim().toLowerCase();
        const hay = `${c.name} ${c.code} ${c.brand} ${c.hex} ${c.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialColors, brandFilter, colorSearch, user?.favoriteColorIds]);

  const brands = useMemo(() => {
    return Array.from(new Set(initialColors.map((c) => c.brand))).sort();
  }, [initialColors]);

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col bg-gray-50">
      {/* Studio Action Bar */}
      <div className="border-b border-gray-200 bg-white px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          {/* Editable Project Title */}
          <div className="flex min-w-0 items-center gap-2.5">
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              aria-label="Project title"
              className="w-48 rounded-md border border-transparent bg-transparent px-2 py-1 text-[14px] font-semibold text-gray-900 transition-colors hover:border-gray-200 focus:border-gray-300 focus:bg-gray-50 focus:outline-none sm:w-64"
            />
            <span className="hidden rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 sm:inline">
              {roomType}
            </span>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleUploadFile}
            />
            <button
              type="button"
              onClick={() => (user ? fileInputRef.current?.click() : setAuthModalOpen(true))}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Room"}
            </button>

            <button
              type="button"
              onClick={() => setCompareMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                compareMode
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <SplitSquareHorizontal className="h-3.5 w-3.5" />
              Before / After
            </button>

            <button
              type="button"
              onMouseDown={() => setPeekOriginal(true)}
              onMouseUp={() => setPeekOriginal(false)}
              onMouseLeave={() => setPeekOriginal(false)}
              onTouchStart={() => setPeekOriginal(true)}
              onTouchEnd={() => setPeekOriginal(false)}
              className="hidden items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:inline-flex"
              title="Hold to view original unpainted room"
            >
              <Eye className="h-3.5 w-3.5" />
              Hold Original
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export PNG
            </button>

            <button
              type="button"
              onClick={handleSaveProject}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3.5 py-1.5 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : projectId ? "Update" : "Save Project"}
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Column Studio Grid */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 gap-4 p-4 lg:grid-cols-12 lg:p-5">
        {/* LEFT RAIL — Selection Tools & Room Switcher */}
        <aside className="flex flex-col gap-4 lg:col-span-2">
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Wall Selection
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 lg:grid-cols-1">
              {[
                { id: "drag" as ToolMode, icon: MousePointer2, label: "Adjust Nodes" },
                { id: "polygon" as ToolMode, icon: Pentagon, label: "Draw Polygon" },
                { id: "brush" as ToolMode, icon: Brush, label: "Brush Paint" },
                { id: "erase" as ToolMode, icon: Eraser, label: "Erase Edge" },
              ].map((item) => {
                const active = tool === item.id && !compareMode;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCompareMode(false);
                      setTool(item.id);
                    }}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-gray-900 text-white"
                        : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Polygon draft finalize action */}
            {tool === "polygon" && draftPolygon.length > 0 && (
              <div className="mt-3 rounded-lg border border-[#355c7d]/30 bg-[#355c7d]/5 p-2.5">
                <p className="text-[11px] font-medium text-[#355c7d]">
                  {draftPolygon.length} corner{draftPolygon.length !== 1 ? "s" : ""} placed
                </p>
                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={closeDraftPolygon}
                    className="flex-1 rounded-md bg-[#355c7d] px-2 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                  >
                    Close Wall
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftPolygon([])}
                    className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] text-gray-600"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Brush size slider */}
            {(tool === "brush" || tool === "erase") && (
              <div className="mt-3.5 border-t border-gray-100 pt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-gray-600">Brush Size</span>
                  <span className="font-mono text-gray-900">
                    {Math.round(brushSize * 1000)}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.09}
                  step={0.004}
                  value={brushSize}
                  onChange={(e) => setBrushSize(parseFloat(e.target.value))}
                  className="studio-slider mt-2"
                />
              </div>
            )}

            {/* Mask actions */}
            <div className="mt-3.5 flex items-center justify-between gap-1 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 && draftPolygon.length === 0}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-gray-200 py-1.5 text-[11px] font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                title="Undo last mask edit"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleClearMask}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-gray-200 py-1.5 text-[11px] font-medium text-gray-600 hover:bg-red-50 hover:text-red-600"
                title="Clear wall selection"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>

            <label className="mt-3 flex cursor-pointer items-center justify-between text-[12px] text-gray-600">
              <span>Show Outline</span>
              <input
                type="checkbox"
                checked={showOverlay}
                onChange={(e) => setShowOverlay(e.target.checked)}
                className="h-4 w-4 rounded accent-gray-900"
              />
            </label>
          </div>

          {/* Preset Rooms Strip */}
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                Sample Rooms
              </h2>
              <button
                type="button"
                onClick={() => (user ? fileInputRef.current?.click() : setAuthModalOpen(true))}
                className="text-[11px] font-medium text-[#355c7d] hover:underline"
              >
                + Own
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {presetRooms.map((room) => {
                const active = imageUrl === room.imageUrl;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => switchPresetRoom(room)}
                    className={`group overflow-hidden rounded-lg border text-left transition-all ${
                      active
                        ? "border-gray-900 ring-1 ring-gray-900"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="aspect-[3/2] bg-gray-100">
                      <img
                        src={room.imageUrl}
                        alt={room.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="truncate px-1.5 py-1 text-[10px] font-medium text-gray-700">
                      {room.roomType.split(" ")[0]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rate Feedback Pill */}
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[12px] font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Star className="h-3.5 w-3.5 text-[#c87d55]" />
            Rate Visualizer
          </button>
        </aside>

        {/* CENTER STAGE — Interactive HTML5 Canvas */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          <div className="studio-canvas-bg relative flex min-h-[380px] flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border border-gray-200 p-3 sm:p-5">
            {!roomImg ? (
              <div className="flex flex-col items-center gap-2 text-gray-500">
                <ImagePlus className="h-8 w-8 animate-pulse text-gray-400" />
                <p className="text-[13px]">Loading room photograph...</p>
              </div>
            ) : (
              <div className="relative w-full max-w-[920px] overflow-hidden rounded-xl border border-gray-200/80 bg-white shadow-[0_12px_40px_-10px_rgba(17,24,39,0.16)]">
                <canvas
                  ref={displayCanvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`block w-full touch-none select-none ${
                    compareMode
                      ? "cursor-ew-resize"
                      : tool === "polygon"
                        ? "cursor-crosshair"
                        : tool === "brush" || tool === "erase"
                          ? "cursor-cell"
                          : "cursor-grab active:cursor-grabbing"
                  }`}
                />
              </div>
            )}

            {/* Helper Tip Pill */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-gray-600">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white/95 px-3 py-1 shadow-sm">
                <Info className="h-3 w-3 text-[#355c7d]" />
                {compareMode
                  ? "Drag horizontally across the photo to compare Before vs. After"
                  : tool === "drag"
                    ? "Drag white corner dots to fine-tune the wall mask edge"
                    : tool === "polygon"
                      ? "Click corners around a wall, then click the first dot (or Close Wall)"
                      : tool === "brush"
                        ? "Drag freely on the wall to add paint mask strokes"
                        : "Drag over lamps, curtains, or furniture to erase paint"}
              </span>
              {compareMode && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 font-mono text-gray-700">
                  <MoveHorizontal className="h-3 w-3" />
                  {Math.round(compareSplit)}%
                </span>
              )}
            </div>
          </div>

          {/* Active Swatch Telemetry & Design Trials Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {wallMode === "pattern" && selectedPattern ? (
                  <img
                    src={selectedPattern.imageUrl}
                    alt={selectedPattern.name}
                    className="h-10 w-10 rounded-lg border border-gray-200 object-cover"
                  />
                ) : wallMode === "dual-tone" && primaryColor && secondaryColor ? (
                  <div className="h-10 w-10 overflow-hidden rounded-lg border border-gray-200">
                    <div className="h-1/2 w-full" style={{ backgroundColor: primaryColor.hex }} />
                    <div className="h-1/2 w-full" style={{ backgroundColor: secondaryColor.hex }} />
                  </div>
                ) : (
                  <div
                    className="h-10 w-10 rounded-lg border border-black/10 shadow-inner"
                    style={{ backgroundColor: primaryColor?.hex || "#355c7d" }}
                  />
                )}
                <div>
                  <p className="text-[13px] font-semibold text-gray-900">
                    {wallMode === "pattern"
                      ? selectedPattern?.name || "Pattern Mode"
                      : wallMode === "dual-tone"
                        ? `${primaryColor?.name} + ${secondaryColor?.name}`
                        : primaryColor?.name || "Select a shade"}
                  </p>
                  <p className="font-mono text-[11px] text-gray-500">
                    {wallMode === "pattern"
                      ? `${selectedPattern?.code} · ${selectedPattern?.style} · Scale ${patternScale.toFixed(2)}×`
                      : `${primaryColor?.brand} · ${primaryColor?.code} · ${primaryColor?.hex} · ${formatFinishLabel(finish)} · ${Math.round(opacity * 100)}%`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {projectId && (
                  <button
                    type="button"
                    onClick={() => setTrialModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12px] font-medium text-gray-800 hover:bg-gray-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save Trial
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const preset = presetRooms.find((r) => r.imageUrl === imageUrl);
                    if (preset) {
                      setPolygons([preset.defaultPolygon]);
                      setBrushStrokes([]);
                      showToast("ok", "Reset to preset wall polygon.");
                    } else {
                      handleClearMask();
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] text-gray-600 hover:bg-gray-50"
                  title="Reset wall selection"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Multiple Design Trials per Image Strip */}
            {trials.length > 0 && (
              <div className="border-t border-gray-100 pt-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <Layers className="h-3 w-3" />
                  Saved Trials ({trials.length}) — Click to switch
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {trials.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTrial(t)}
                      className="flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-[12px] font-medium text-gray-800 transition-colors hover:border-gray-900 hover:bg-white"
                    >
                      {t.wallMode === "pattern" && t.pattern ? (
                        <img
                          src={t.pattern.imageUrl}
                          alt={t.label}
                          className="h-4 w-4 rounded border border-gray-200 object-cover"
                        />
                      ) : (
                        <span
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: t.primaryColor?.hex || "#355c7d" }}
                        />
                      )}
                      <span className="max-w-[140px] truncate">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Calibration Disclaimer */}
            <p className="text-[11px] leading-relaxed text-gray-400">
              {disclaimerText ||
                "Digital paint previews approximate natural daylight appearance. Final painted shades may vary with room lighting, screen calibration, primer, and wall texture."}
            </p>
          </div>
        </section>

        {/* RIGHT INSPECTOR — Modes, Finishes, Sliders & Swatch Catalog */}
        <aside className="flex flex-col gap-4 lg:col-span-3">
          <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            {/* Wall Mode Segmented Tabs */}
            <div className="grid grid-cols-3 rounded-lg bg-gray-100 p-1">
              {(["solid", "dual-tone", "pattern"] as WallMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setWallMode(m)}
                  className={`rounded-md py-1.5 text-[12px] font-medium capitalize transition-all ${
                    wallMode === m
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {m === "dual-tone" ? "Dual-Tone" : m}
                </button>
              ))}
            </div>

            {/* Dual-Tone Controls */}
            {wallMode === "dual-tone" && (
              <div className="mt-3.5 space-y-2.5 rounded-lg border border-gray-200 bg-gray-50 p-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSlot("primary")}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-[11px] transition-all ${
                      activeSlot === "primary"
                        ? "border-gray-900 bg-white shadow-sm"
                        : "border-gray-200 bg-transparent"
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded border border-black/15"
                      style={{ backgroundColor: primaryColor?.hex || "#F2EFE9" }}
                    />
                    <span className="truncate font-semibold text-gray-900">
                      {dualSplitDirection === "horizontal" ? "Upper" : "Left"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSlot("secondary")}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-[11px] transition-all ${
                      activeSlot === "secondary"
                        ? "border-gray-900 bg-white shadow-sm"
                        : "border-gray-200 bg-transparent"
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded border border-black/15"
                      style={{ backgroundColor: secondaryColor?.hex || "#8A9A86" }}
                    />
                    <span className="truncate font-semibold text-gray-900">
                      {dualSplitDirection === "horizontal" ? "Lower" : "Right"}
                    </span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-gray-600">Split Direction</span>
                  <div className="flex gap-1">
                    {(["horizontal", "vertical"] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setDualSplitDirection(dir)}
                        className={`rounded px-2 py-0.5 font-medium capitalize ${
                          dualSplitDirection === dir
                            ? "bg-gray-900 text-white"
                            : "bg-white text-gray-600 border border-gray-200"
                        }`}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-gray-600">Split Position</span>
                    <span className="font-mono text-gray-900">
                      {Math.round(dualSplitRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.8}
                    step={0.01}
                    value={dualSplitRatio}
                    onChange={(e) => setDualSplitRatio(parseFloat(e.target.value))}
                    className="studio-slider mt-1.5"
                  />
                </div>
              </div>
            )}

            {/* Opacity, Brightness & Sheen Controls */}
            <div className="mt-4 space-y-3 border-b border-gray-100 pb-4">
              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-gray-700">Paint Opacity</span>
                  <span className="font-mono text-[11px] text-gray-900">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={1.0}
                  step={0.01}
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="studio-slider mt-1.5"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-gray-700">Wall Brightness</span>
                  <span className="font-mono text-[11px] text-gray-900">
                    {Math.round(brightness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.01}
                  value={brightness}
                  onChange={(e) => setBrightness(parseFloat(e.target.value))}
                  className="studio-slider mt-1.5"
                />
              </div>

              {wallMode === "pattern" && (
                <div>
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-gray-700">Pattern Scale</span>
                    <span className="font-mono text-[11px] text-gray-900">
                      {patternScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={patternScale}
                    onChange={(e) => setPatternScale(parseFloat(e.target.value))}
                    className="studio-slider mt-1.5"
                  />
                </div>
              )}

              <div>
                <span className="block text-[12px] font-medium text-gray-700">
                  Surface Finish
                </span>
                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {(["matte", "eggshell", "satin", "glossy"] as FinishType[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFinish(f)}
                      className={`rounded-md border py-1 text-[11px] font-medium capitalize transition-colors ${
                        finish === f
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Color Swatch Picker or Pattern Picker */}
            {wallMode === "pattern" ? (
              <div className="mt-3.5 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  Seamless Textures ({initialPatterns.length})
                </p>
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {initialPatterns.map((p) => {
                    const active = p.id === patternId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPatternId(p.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-all ${
                          active
                            ? "border-gray-900 bg-gray-50 ring-1 ring-gray-900"
                            : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-12 w-12 shrink-0 rounded-lg border border-gray-100 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-gray-900">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {p.style} · {p.code}
                          </p>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-gray-900" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-3.5 flex flex-col">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={colorSearch}
                    onChange={(e) => setColorSearch(e.target.value)}
                    placeholder="Search shade, code, hex..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 py-1.5 pl-8 pr-3 text-[12px] text-gray-900 placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Brand Filter Chips */}
                <div className="mt-2 flex gap-1 overflow-x-auto pb-1">
                  {["all", ...(user ? ["favorites"] : []), ...brands].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBrandFilter(b)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                        brandFilter === b
                          ? "bg-gray-900 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {b === "all" ? "All" : b}
                    </button>
                  ))}
                </div>

                {/* Swatch Grid */}
                <div className="mt-2.5 grid max-h-[320px] grid-cols-3 gap-2 overflow-y-auto pr-1">
                  {filteredColors.map((c) => {
                    const isPrimary = c.id === primaryColorId;
                    const isSecondary =
                      wallMode === "dual-tone" && c.id === secondaryColorId;
                    const isFav = user?.favoriteColorIds.includes(c.id) || false;
                    return (
                      <div key={c.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => {
                            if (wallMode === "dual-tone" && activeSlot === "secondary") {
                              setSecondaryColorId(c.id);
                            } else {
                              setPrimaryColorId(c.id);
                            }
                          }}
                          className={`w-full overflow-hidden rounded-lg border text-left transition-all ${
                            isPrimary || isSecondary
                              ? "border-gray-900 ring-1 ring-gray-900"
                              : "border-gray-200 hover:border-gray-400"
                          }`}
                        >
                          <div
                            className="h-12 w-full border-b border-black/5"
                            style={{ backgroundColor: c.hex }}
                          />
                          <div className="bg-white p-1.5">
                            <p className="truncate text-[10px] font-semibold text-gray-900">
                              {c.name}
                            </p>
                            <p className="font-mono text-[9px] text-gray-400">{c.hex}</p>
                          </div>
                        </button>
                        {user && (
                          <button
                            type="button"
                            onClick={() => toggleFavorite("color", c.id)}
                            aria-label={`Favorite ${c.name}`}
                            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/85 text-gray-600 opacity-0 shadow-sm transition-opacity hover:text-red-500 group-hover:opacity-100"
                          >
                            <Heart
                              className={`h-3 w-3 ${isFav ? "fill-red-500 text-red-500" : ""}`}
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {filteredColors.length === 0 && (
                  <p className="py-6 text-center text-[12px] text-gray-500">
                    No matching paint shades found.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px] font-medium shadow-lg ${
            toast.type === "ok"
              ? "border-gray-800 bg-gray-900 text-white"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {toast.type === "ok" ? (
            <Sparkles className="h-4 w-4 text-[#8a9a86]" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600" />
          )}
          {toast.text}
        </div>
      )}

      {/* SIGN-IN PROMPT MODAL */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <h3 className="text-[17px] font-semibold text-gray-900">
                Sign in to save or upload
              </h3>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
              Create a free account or sign in to upload your own room photographs, save
              projects to your gallery, and compare multiple design trials.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/login?next=/studio"
                className="flex items-center justify-center rounded-lg bg-gray-900 px-4 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800"
              >
                Sign In / Create Account
              </Link>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-[13px] text-gray-600 hover:bg-gray-50"
              >
                Continue Previewing Guest Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAVE TRIAL MODAL */}
      {trialModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <h3 className="text-[16px] font-semibold text-gray-900">
                Save Design Trial Variant
              </h3>
              <button
                type="button"
                onClick={() => setTrialModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[12px] text-gray-500">
              Store the current color, finish, and opacity as a comparison trial on this room.
            </p>
            <input
              type="text"
              value={trialLabel}
              onChange={(e) => setTrialLabel(e.target.value)}
              placeholder={`e.g. ${primaryColor?.name || "Trial"} · ${formatFinishLabel(finish)}`}
              className="mt-4 w-full rounded-lg border border-gray-200 px-3 py-2 text-[13px] focus:border-gray-900 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTrialModalOpen(false)}
                className="rounded-lg border border-gray-200 px-3.5 py-2 text-[13px] text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTrial}
                className="rounded-lg bg-gray-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-gray-800"
              >
                Save Trial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SATISFACTION FEEDBACK MODAL */}
      {feedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitFeedback}
            className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <h3 className="text-[16px] font-semibold text-gray-900">
                How realistic is this preview?
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= rating
                        ? "fill-[#c87d55] text-[#c87d55]"
                        : "text-gray-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              rows={3}
              placeholder="Share optional notes on lighting realism or usability..."
              className="mt-4 w-full rounded-lg border border-gray-200 p-2.5 text-[13px] focus:border-gray-900 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="rounded-lg border border-gray-200 px-3.5 py-2 text-[13px] text-gray-600"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-lg bg-gray-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-gray-800"
              >
                Submit Feedback
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
