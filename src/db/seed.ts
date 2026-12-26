import "dotenv/config";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./index";
import {
  users,
  colors,
  patterns,
  presetRooms,
  projects,
  projectTrials,
  activityLogs,
  systemSettings,
  feedback,
} from "./schema";
import { eq } from "drizzle-orm";
import { hexToRgbString } from "../lib/color-utils";

function deterministicId(namespace: string): string {
  const hash = crypto.createHash("sha256").update(namespace).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

async function seed() {
  console.log("Seeding HueWall Smart Wall Paint Visualizer database...");

  // 1. Seed Users (Admin + Demo Homeowner)
  const adminId = deterministicId("user:admin@huewall.studio");
  const demoId = deterministicId("user:demo@huewall.studio");
  const designerId = deterministicId("user:priya.design@huewall.studio");

  const adminHash = await bcrypt.hash("Admin@12345", 10);
  const demoHash = await bcrypt.hash("Demo@12345", 10);

  // 2. Seed Paint Color Catalog (20 curated architectural shades including PRD sample)
  const seedColorsData = [
    {
      code: "HW-B402",
      name: "Ocean Breeze Blue",
      hex: "#355C7D",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin", "glossy"],
      tags: ["Living Room", "Accent", "Cool"],
      undertone: "Slate Cool",
      lrv: 12,
    },
    {
      code: "HW-G210",
      name: "Eucalyptus Sage",
      hex: "#8A9A86",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Bedroom", "Living Room", "Calm"],
      undertone: "Green Grey",
      lrv: 31,
    },
    {
      code: "HW-T305",
      name: "Baked Terracotta",
      hex: "#C87D55",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Accent", "Dining", "Warm"],
      undertone: "Clay Warm",
      lrv: 26,
    },
    {
      code: "HW-N101",
      name: "Alabaster Linen",
      hex: "#F2EFE9",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin", "glossy"],
      tags: ["Living Room", "Bedroom", "Neutral"],
      undertone: "Soft Warm",
      lrv: 82,
    },
    {
      code: "HW-N108",
      name: "Nordic Greige",
      hex: "#D7CFC3",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Living Room", "Office", "Neutral"],
      undertone: "Balanced Warm",
      lrv: 63,
    },
    {
      code: "HW-B415",
      name: "Harbor Mist",
      hex: "#7D95A6",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Bedroom", "Office", "Cool"],
      undertone: "Blue Grey",
      lrv: 29,
    },
    {
      code: "HW-B428",
      name: "Midnight Blueprint",
      hex: "#233647",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin", "glossy"],
      tags: ["Office", "Accent", "Moody"],
      undertone: "Deep Navy",
      lrv: 4,
    },
    {
      code: "HW-G224",
      name: "Olive Branch",
      hex: "#616C57",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Dining", "Office", "Earthy"],
      undertone: "Muted Moss",
      lrv: 15,
    },
    {
      code: "HW-G230",
      name: "Morning Dew",
      hex: "#CBD6CD",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell", "satin", "glossy"],
      tags: ["Bedroom", "Kitchen", "Airy"],
      undertone: "Pale Sage",
      lrv: 65,
    },
    {
      code: "HW-W502",
      name: "Sandstone Ochre",
      hex: "#D4B895",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Living Room", "Warm", "Earthy"],
      undertone: "Golden Sand",
      lrv: 49,
    },
    {
      code: "HW-W510",
      name: "Spiced Amber",
      hex: "#B87E4C",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Dining", "Accent", "Warm"],
      undertone: "Honey Bronze",
      lrv: 24,
    },
    {
      code: "HW-R604",
      name: "Blush Clay",
      hex: "#D9B3A6",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Bedroom", "Nursery", "Soft"],
      undertone: "Dusty Rose",
      lrv: 50,
    },
    {
      code: "HW-R612",
      name: "Venetian Rose",
      hex: "#9E6A65",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell"],
      tags: ["Bedroom", "Accent", "Moody"],
      undertone: "Plum Clay",
      lrv: 18,
    },
    {
      code: "HW-N115",
      name: "Gallery Plaster",
      hex: "#E5E0D8",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Living Room", "Neutral", "Office"],
      undertone: "Warm Chalk",
      lrv: 74,
    },
    {
      code: "HW-N124",
      name: "River Pebble",
      hex: "#A8A49E",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Office", "Kitchen", "Neutral"],
      undertone: "Soft Stone",
      lrv: 37,
    },
    {
      code: "HW-N140",
      name: "Graphite Slate",
      hex: "#3E4348",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin", "glossy"],
      tags: ["Office", "Accent", "Moody"],
      undertone: "Cool Charcoal",
      lrv: 6,
    },
    {
      code: "HW-B440",
      name: "Coastal Sky",
      hex: "#B5CAD6",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Bedroom", "Kitchen", "Airy"],
      undertone: "Crisp Mist",
      lrv: 56,
    },
    {
      code: "HW-W522",
      name: "Buttercream Silk",
      hex: "#EEE1C6",
      brand: "Sherwin-Williams",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Kitchen", "Dining", "Warm"],
      undertone: "Soft Ivory",
      lrv: 74,
    },
    {
      code: "HW-G242",
      name: "Pine Needle",
      hex: "#3B5249",
      brand: "Behr",
      finishOptions: ["matte", "eggshell", "satin"],
      tags: ["Living Room", "Accent", "Moody"],
      undertone: "Cool Evergreen",
      lrv: 8,
    },
    {
      code: "HW-T320",
      name: "Tuscan Sienna",
      hex: "#8F4E3E",
      brand: "HueWall Studio",
      finishOptions: ["matte", "eggshell"],
      tags: ["Dining", "Accent", "Earthy"],
      undertone: "Rust Warm",
      lrv: 11,
    },
  ];

  const colorIdByCode = new Map<string, string>();
  for (const item of seedColorsData) {
    const id = deterministicId(`color:${item.code}`);
    colorIdByCode.set(item.code, id);
    await db
      .insert(colors)
      .values({
        id,
        code: item.code,
        name: item.name,
        hex: item.hex,
        rgb: hexToRgbString(item.hex),
        brand: item.brand,
        finishOptions: item.finishOptions,
        tags: item.tags,
        undertone: item.undertone,
        lrv: item.lrv,
        isActive: true,
      })
      .onConflictDoNothing({ target: colors.code });
  }

  // 3. Seed Wallpaper / Texture Patterns
  const seedPatternsData = [
    {
      code: "PAT-001",
      name: "Nordic Herringbone Plaster",
      description: "Subtle embossed ivory and warm grey herringbone plaster wall texture for sunlit living spaces.",
      style: "Geometric",
      imageUrl: "/images/pattern-herringbone.jpg",
      scaleFactor: 1.0,
      dimensions: "53cm × 10m roll",
    },
    {
      code: "PAT-002",
      name: "Eucalyptus Botanical Line",
      description: "Calm sage green hand-drawn eucalyptus foliage pattern on warm matte alabaster ground.",
      style: "Botanical",
      imageUrl: "/images/pattern-botanical.jpg",
      scaleFactor: 1.1,
      dimensions: "52cm × 10m roll",
    },
    {
      code: "PAT-003",
      name: "Alabaster Terrazzo Speck",
      description: "Architectural stone wallcovering with subtle muted terracotta, slate, and sand aggregate flecks.",
      style: "Terrazzo",
      imageUrl: "/images/pattern-terrazzo.jpg",
      scaleFactor: 0.9,
      dimensions: "68cm × 8m roll",
    },
    {
      code: "PAT-004",
      name: "Belgian Flax Linen",
      description: "Tactile cross-woven organic grasscloth texture delivering soft acoustic warmth in bedrooms and offices.",
      style: "Textured",
      imageUrl: "/images/pattern-linen.jpg",
      scaleFactor: 1.0,
      dimensions: "91cm × 7.3m roll",
    },
    {
      code: "PAT-005",
      name: "Slate Art Deco Arch",
      description: "Refined champagne gold geometric arch fan linework set over a matte deep slate blue field.",
      style: "Art Deco",
      imageUrl: "/images/pattern-artdeco.jpg",
      scaleFactor: 0.95,
      dimensions: "53cm × 10m roll",
    },
  ];

  const patternIdByCode = new Map<string, string>();
  for (const item of seedPatternsData) {
    const id = deterministicId(`pattern:${item.code}`);
    patternIdByCode.set(item.code, id);
    await db
      .insert(patterns)
      .values({
        id,
        code: item.code,
        name: item.name,
        description: item.description,
        style: item.style,
        imageUrl: item.imageUrl,
        scaleFactor: item.scaleFactor,
        dimensions: item.dimensions,
        isActive: true,
      })
      .onConflictDoNothing({ target: patterns.code });
  }

  // Insert Users with favorite references
  await db
    .insert(users)
    .values([
      {
        id: adminId,
        name: "Aarav Mehta (Admin)",
        email: "admin@huewall.studio",
        passwordHash: adminHash,
        role: "admin",
        favoriteColorIds: [
          colorIdByCode.get("HW-B402")!,
          colorIdByCode.get("HW-G210")!,
        ],
        favoritePatternIds: [patternIdByCode.get("PAT-001")!],
        sessionSeconds: 1840,
      },
      {
        id: demoId,
        name: "Riya Sharma",
        email: "demo@huewall.studio",
        passwordHash: demoHash,
        role: "user",
        favoriteColorIds: [
          colorIdByCode.get("HW-B402")!,
          colorIdByCode.get("HW-T305")!,
          colorIdByCode.get("HW-G210")!,
        ],
        favoritePatternIds: [patternIdByCode.get("PAT-002")!],
        sessionSeconds: 920,
      },
      {
        id: designerId,
        name: "Priya Nair",
        email: "priya.design@huewall.studio",
        passwordHash: demoHash,
        role: "user",
        favoriteColorIds: [colorIdByCode.get("HW-G224")!, colorIdByCode.get("HW-N101")!],
        favoritePatternIds: [patternIdByCode.get("PAT-004")!],
        sessionSeconds: 1420,
      },
    ])
    .onConflictDoNothing({ target: users.email });

  // 4. Seed Preset Rooms (pixel-matched normalized polygons for our generated photography)
  const roomsData = [
    {
      slug: "nordic-living-room",
      name: "Sunlit Living Room",
      roomType: "Living Room",
      imageUrl: "/images/room-living.jpg",
      defaultPolygon: [
        { x: 0.044, y: 0.0 },
        { x: 1.0, y: 0.0 },
        { x: 1.0, y: 0.728 },
        { x: 0.736, y: 0.728 },
        { x: 0.725, y: 0.585 },
        { x: 0.69, y: 0.565 },
        { x: 0.308, y: 0.565 },
        { x: 0.275, y: 0.585 },
        { x: 0.26, y: 0.728 },
        { x: 0.044, y: 0.728 },
      ],
      defaultSecondaryPolygon: null,
    },
    {
      slug: "calm-master-bedroom",
      name: "Minimal Master Bedroom",
      roomType: "Bedroom",
      imageUrl: "/images/room-bedroom.jpg",
      defaultPolygon: [
        { x: 0.0, y: 0.0 },
        { x: 0.912, y: 0.0 },
        { x: 0.912, y: 0.812 },
        { x: 0.816, y: 0.812 },
        { x: 0.816, y: 0.495 },
        { x: 0.278, y: 0.495 },
        { x: 0.278, y: 0.672 },
        { x: 0.24, y: 0.672 },
        { x: 0.268, y: 0.592 },
        { x: 0.22, y: 0.518 },
        { x: 0.16, y: 0.592 },
        { x: 0.188, y: 0.672 },
        { x: 0.115, y: 0.672 },
        { x: 0.115, y: 0.812 },
        { x: 0.0, y: 0.812 },
      ],
      defaultSecondaryPolygon: null,
    },
    {
      slug: "modern-dining-nook",
      name: "Modern Dining & Kitchen",
      roomType: "Dining & Kitchen",
      imageUrl: "/images/room-kitchen.jpg",
      defaultPolygon: [
        { x: 0.104, y: 0.025 },
        { x: 0.822, y: 0.025 },
        { x: 0.822, y: 0.848 },
        { x: 0.59, y: 0.848 },
        { x: 0.598, y: 0.715 },
        { x: 0.305, y: 0.64 },
        { x: 0.104, y: 0.635 },
      ],
      defaultSecondaryPolygon: null,
    },
    {
      slug: "architectural-home-office",
      name: "Architectural Home Office",
      roomType: "Home Office",
      imageUrl: "/images/room-office.jpg",
      defaultPolygon: [
        { x: 0.122, y: 0.0 },
        { x: 1.0, y: 0.0 },
        { x: 1.0, y: 0.608 },
        { x: 0.648, y: 0.608 },
        { x: 0.632, y: 0.502 },
        { x: 0.518, y: 0.502 },
        { x: 0.478, y: 0.608 },
        { x: 0.445, y: 0.608 },
        { x: 0.443, y: 0.568 },
        { x: 0.405, y: 0.568 },
        { x: 0.402, y: 0.608 },
        { x: 0.228, y: 0.608 },
        { x: 0.228, y: 0.668 },
        { x: 0.122, y: 0.668 },
      ],
      defaultSecondaryPolygon: [
        { x: 0.122, y: 0.668 },
        { x: 0.999, y: 0.668 },
        { x: 0.999, y: 0.84 },
        { x: 0.122, y: 0.84 },
      ],
    },
  ];

  for (const room of roomsData) {
    await db
      .insert(presetRooms)
      .values({
        id: deterministicId(`preset:${room.slug}`),
        ...room,
      })
      .onConflictDoNothing({ target: presetRooms.slug });
  }

  // 5. Seed Sample Saved Projects for Demo User
  const proj1Id = deterministicId("project:demo-living-ocean-breeze");
  const proj2Id = deterministicId("project:demo-bedroom-sage-linen");
  const proj3Id = deterministicId("project:demo-office-dualtone");

  const existingProj1 = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.id, proj1Id))
    .limit(1);

  if (existingProj1.length === 0) {
    await db.insert(projects).values([
      {
        id: proj1Id,
        userId: demoId,
        title: "Living Room — Ocean Breeze Matte",
        roomType: "Living Room",
        sourceType: "preset",
        originalImageUrl: "/images/room-living.jpg",
        previewImageUrl: null,
        wallMode: "solid",
        selectionTool: "polygon",
        polygonsJson: {
          polygons: [roomsData[0].defaultPolygon],
          brushStrokes: [],
        },
        primaryColorId: colorIdByCode.get("HW-B402")!,
        secondaryColorId: colorIdByCode.get("HW-N101")!,
        patternId: null,
        dualSplitRatio: 0.55,
        dualSplitDirection: "horizontal",
        finish: "matte",
        opacity: 0.88,
        brightness: 1.0,
        patternScale: 1.0,
        notes: "Daylight side-wall test comparing matte slate blue behind the linen sofa.",
      },
      {
        id: proj2Id,
        userId: demoId,
        title: "Master Suite — Eucalyptus Dual-Tone",
        roomType: "Bedroom",
        sourceType: "preset",
        originalImageUrl: "/images/room-bedroom.jpg",
        previewImageUrl: null,
        wallMode: "dual-tone",
        selectionTool: "polygon",
        polygonsJson: {
          polygons: [roomsData[1].defaultPolygon],
          brushStrokes: [],
        },
        primaryColorId: colorIdByCode.get("HW-N101")!,
        secondaryColorId: colorIdByCode.get("HW-G210")!,
        patternId: null,
        dualSplitRatio: 0.52,
        dualSplitDirection: "horizontal",
        finish: "eggshell",
        opacity: 0.86,
        brightness: 1.02,
        patternScale: 1.0,
        notes: "Calm half-height wainscoting dual-tone split for morning sunlight.",
      },
      {
        id: proj3Id,
        userId: designerId,
        title: "Studio Office — Botanical Wallpaper Accent",
        roomType: "Home Office",
        sourceType: "preset",
        originalImageUrl: "/images/room-office.jpg",
        previewImageUrl: null,
        wallMode: "pattern",
        selectionTool: "polygon",
        polygonsJson: {
          polygons: [roomsData[3].defaultPolygon],
          brushStrokes: [],
        },
        primaryColorId: colorIdByCode.get("HW-G210")!,
        secondaryColorId: colorIdByCode.get("HW-N101")!,
        patternId: patternIdByCode.get("PAT-002")!,
        dualSplitRatio: 0.55,
        dualSplitDirection: "horizontal",
        finish: "matte",
        opacity: 0.9,
        brightness: 1.0,
        patternScale: 1.05,
        notes: "Client consultation board — Eucalyptus botanical line wallcovering above walnut desk.",
      },
    ]);

    // Seed Multiple Design Trials per project
    await db.insert(projectTrials).values([
      {
        id: deterministicId("trial:p1-t1"),
        projectId: proj1Id,
        label: "Ocean Breeze · Matte",
        wallMode: "solid",
        primaryColorId: colorIdByCode.get("HW-B402")!,
        finish: "matte",
        opacity: 0.88,
        brightness: 1.0,
      },
      {
        id: deterministicId("trial:p1-t2"),
        projectId: proj1Id,
        label: "Baked Terracotta · Eggshell",
        wallMode: "solid",
        primaryColorId: colorIdByCode.get("HW-T305")!,
        finish: "eggshell",
        opacity: 0.84,
        brightness: 1.0,
      },
      {
        id: deterministicId("trial:p1-t3"),
        projectId: proj1Id,
        label: "Eucalyptus Dual-Tone",
        wallMode: "dual-tone",
        primaryColorId: colorIdByCode.get("HW-N101")!,
        secondaryColorId: colorIdByCode.get("HW-G210")!,
        finish: "satin",
        opacity: 0.86,
        brightness: 1.0,
        dualSplitRatio: 0.56,
        dualSplitDirection: "horizontal",
      },
      {
        id: deterministicId("trial:p2-t1"),
        projectId: proj2Id,
        label: "Alabaster + Sage Split",
        wallMode: "dual-tone",
        primaryColorId: colorIdByCode.get("HW-N101")!,
        secondaryColorId: colorIdByCode.get("HW-G210")!,
        finish: "eggshell",
        opacity: 0.86,
        brightness: 1.02,
        dualSplitRatio: 0.52,
        dualSplitDirection: "horizontal",
      },
      {
        id: deterministicId("trial:p2-t2"),
        projectId: proj2Id,
        label: "Nordic Herringbone Plaster",
        wallMode: "pattern",
        patternId: patternIdByCode.get("PAT-001")!,
        finish: "matte",
        opacity: 0.85,
        brightness: 1.0,
        patternScale: 1.0,
      },
    ]);
  }

  // 6. Seed System Settings
  const settingsData = [
    {
      key: "app_name",
      value: "HueWall Studio",
      description: "Display brand name shown across header, exports, and admin reports.",
    },
    {
      key: "max_upload_mb",
      value: 8,
      description: "Maximum allowed room photograph upload size in megabytes (JPG/PNG/WEBP).",
    },
    {
      key: "disclaimer_text",
      value:
        "Preview colors are calibrated for natural daylight approximation. Actual painted finishes may vary due to room lighting, display calibration, primer, and wall texture.",
      description: "Calibration disclaimer displayed inside the visualizer canvas and exports.",
    },
    {
      key: "allow_public_registration",
      value: true,
      description: "Allow new homeowner and designer accounts to register publicly.",
    },
    {
      key: "default_opacity",
      value: 0.86,
      description: "Initial paint layer opacity applied to newly selected walls.",
    },
    {
      key: "supported_finishes",
      value: ["matte", "eggshell", "satin", "glossy"],
      description: "Available surface sheen options across the paint shade catalog.",
    },
  ];

  for (const s of settingsData) {
    await db
      .insert(systemSettings)
      .values(s)
      .onConflictDoNothing({ target: systemSettings.key });
  }

  // 7. Seed Activity Logs across last 7 days for rich KPI analytics
  const existingLogs = await db.select({ id: activityLogs.id }).from(activityLogs).limit(1);
  if (existingLogs.length === 0) {
    const now = Date.now();
    const dayMs = 86400_000;
    const sampleEvents = [
      { d: 6, userId: demoId, action: "user_registered", entityType: "user" },
      { d: 6, userId: demoId, action: "room_uploaded", entityType: "project" },
      { d: 5, userId: designerId, action: "user_registered", entityType: "user" },
      { d: 5, userId: designerId, action: "room_uploaded", entityType: "project" },
      { d: 5, userId: demoId, action: "design_saved", entityType: "project", entityId: proj1Id },
      { d: 4, userId: demoId, action: "design_downloaded", entityType: "project", entityId: proj1Id },
      { d: 4, userId: designerId, action: "design_saved", entityType: "project", entityId: proj3Id },
      { d: 3, userId: adminId, action: "color_created", entityType: "color" },
      { d: 3, userId: demoId, action: "room_uploaded", entityType: "project" },
      { d: 3, userId: designerId, action: "design_downloaded", entityType: "project", entityId: proj3Id },
      { d: 2, userId: demoId, action: "design_saved", entityType: "project", entityId: proj2Id },
      { d: 2, userId: demoId, action: "room_uploaded", entityType: "project" },
      { d: 1, userId: designerId, action: "room_uploaded", entityType: "project" },
      { d: 1, userId: designerId, action: "design_saved", entityType: "project" },
      { d: 0, userId: demoId, action: "design_downloaded", entityType: "project", entityId: proj2Id },
      { d: 0, userId: demoId, action: "feedback_submitted", entityType: "feedback" },
    ];

    for (let i = 0; i < sampleEvents.length; i++) {
      const ev = sampleEvents[i];
      await db.insert(activityLogs).values({
        id: deterministicId(`log:seed-${i}`),
        userId: ev.userId,
        action: ev.action,
        entityType: ev.entityType,
        entityId: ev.entityId ?? null,
        metadata: { source: "seed" },
        createdAt: new Date(now - ev.d * dayMs + i * 1000 * 600),
      });
    }
  }

  // 8. Seed Satisfaction Feedback rows
  const existingFb = await db.select({ id: feedback.id }).from(feedback).limit(1);
  if (existingFb.length === 0) {
    await db.insert(feedback).values([
      {
        id: deterministicId("fb:1"),
        userId: demoId,
        projectId: proj1Id,
        rating: 5,
        comment: "Seeing Ocean Breeze Blue against our sunlit living room shadows saved us from buying the wrong dark sample!",
      },
      {
        id: deterministicId("fb:2"),
        userId: designerId,
        projectId: proj3Id,
        rating: 5,
        comment: "Clients love comparing 3 design trials side-by-side before ordering paint cans.",
      },
      {
        id: deterministicId("fb:3"),
        userId: demoId,
        projectId: proj2Id,
        rating: 4,
        comment: "Dual-tone split tool is super intuitive. Would love automatic corner snapping later.",
      },
    ]);
  }

  console.log("HueWall seed complete!");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
