export type CalendarThemeId =
  | "house"
  | "graduation"
  | "midnight-gold-fireworks"
  | "snow-crystal-wishes"
  | "red-envelope-festival"
  | "wish-lantern-garden"
  | "golden-celebration"
  | "cozy-cabin-winter";

export type ThemeDecoration = "stars" | "evergreen" | "hearts" | "confetti" | "snow" | "festival" | "lanterns" | "celebration";
export type DoorVisualState = "available" | "locked" | "hover" | "opening" | "revealed";

export interface ThemeFrameConfig {
  /** Independent decorative frame PNG; null means the frame is rendered with theme CSS. */
  frameAsset: string | null;
  frameAspectRatio: number;
  /** Normalized inside edge of the cabinet opening; doors must stay within this area. */
  safeArea: { x: number; y: number; width: number; height: number };
  /** Normalized grid layout area. CSS padding keeps doors inset from the safe edge. */
  contentArea: { x: number; y: number; width: number; height: number };
  grid: { desktopColumns: 4; mobileColumns: 3; rowGap: number; columnGap: number; cardAspectRatio: number };
  frameLayer: "behind-content" | "foreground-overlay";
}

/** Transparent margins in the supplied door image, normalized to the full image canvas. */
export interface ThemeDoorVisibleArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CalendarTheme {
  id: CalendarThemeId;
  name: string;
  description: string;
  background: string;
  doorColor: string;
  accentColor: string;
  decorativeStyle: ThemeDecoration;
  doorImage: string;
  revealImage: string;
  envelopeImage: string;
  homeImage?: string;
  sceneImages?: readonly string[];
  pageBackground?: string;
  doorStates?: Partial<Record<DoorVisualState, string>>;
  frame: ThemeFrameConfig;
  /** Alpha bounds of the door artwork. Used to fill a grid cell without cutting visible art. */
  doorVisibleArea?: ThemeDoorVisibleArea;
  ornaments?: readonly string[];
  mobileFrameOrnaments?: { crest: string; corner: string };
  envelopeImages?: readonly string[];
  wishCardFront?: string;
  wishCardBack?: string;
  numberPosition?: { x: string; y: string; width: string };
}

const asset = (theme: string, filename: string) => `/assets/themes/${theme}/${filename}`;
const stateDoors = (id: string, folder?: string) => {
  const stateAsset = (state: DoorVisualState) => asset(id, `${folder ? `${folder}/` : ""}${state}.webp`);
  return {
  available: stateAsset("available"),
  locked: stateAsset("locked"),
  hover: stateAsset("hover"),
  opening: stateAsset("opening"),
  revealed: stateAsset("revealed"),
  };
};
const ornaments = (id: string, count: number, usedElsewhere: readonly number[] = []) => Array.from({ length: count }, (_, i) => i + 1).filter(number => !usedElsewhere.includes(number)).map(number => asset(id, `ornament-${String(number).padStart(2, "0")}.webp`));

export const CALENDAR_THEMES: readonly CalendarTheme[] = [
  {
    id: "house", name: "Cozy House", description: "Warm wood, candlelight, and evergreen.", background: "#242b36", doorColor: "#684735", accentColor: "#bdc89a", decorativeStyle: "evergreen",
    doorImage: "/assets/momentworld/cozy-house-drawer.jpg", revealImage: "/assets/momentworld/cozy-house-drawer.jpg", envelopeImage: "/assets/momentworld/new-year-envelope.jpg", homeImage: "/assets/momentworld/cozy-house-roof.jpg", sceneImages: ["/assets/momentworld/cozy-house-roof.jpg"],
    frame: { frameAsset: null, frameAspectRatio: 1.34, safeArea: { x: 0.045, y: 0.045, width: 0.91, height: 0.91 }, contentArea: { x: 0.075, y: 0.075, width: 0.85, height: 0.85 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.01, columnGap: 0.012, cardAspectRatio: 1 }, frameLayer: "behind-content" },
  },
  {
    id: "graduation", name: "Graduation", description: "A plum-and-gold toast to what comes next.", background: "#211d3d", doorColor: "#51416c", accentColor: "#edcf88", decorativeStyle: "confetti",
    doorImage: "/assets/momentworld/graduation-door.jpg", revealImage: "/assets/momentworld/graduation-door.jpg", envelopeImage: "/assets/momentworld/graduation-envelope.jpg",
    frame: { frameAsset: null, frameAspectRatio: 1.42, safeArea: { x: 0.055, y: 0.06, width: 0.89, height: 0.87 }, contentArea: { x: 0.085, y: 0.09, width: 0.83, height: 0.82 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.012, columnGap: 0.014, cardAspectRatio: 896 / 1200 }, frameLayer: "behind-content" },
  },
  {
    id: "midnight-gold-fireworks", name: "Midnight Gold Fireworks", description: "A midnight sky lit by golden wishes.", background: "#17152f", doorColor: "#632c41", accentColor: "#f0c96d", decorativeStyle: "stars",
    sceneImages: [1, 2, 3].map(n => asset("midnight-gold-fireworks", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("midnight-gold-fireworks", "scene-01.webp"),
    doorImage: asset("midnight-gold-fireworks", "stitch-refresh-v2/available.webp"), revealImage: asset("midnight-gold-fireworks", "stitch-refresh-v2/revealed.webp"), envelopeImage: asset("midnight-gold-fireworks", "envelope-closed.webp"),
      doorStates: stateDoors("midnight-gold-fireworks", "stitch-refresh-v2"), frame: { frameAsset: asset("midnight-gold-fireworks", "ornament-01.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.13, y: 0.15, width: 0.74, height: 0.76 }, contentArea: { x: 0.14, y: 0.17, width: 0.72, height: 0.7 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.008, columnGap: 0.012, cardAspectRatio: 628 / 887 }, frameLayer: "behind-content" }, ornaments: ornaments("midnight-gold-fireworks", 7, [1]),
    mobileFrameOrnaments: { crest: asset("midnight-gold-fireworks", "ornament-04.webp"), corner: asset("midnight-gold-fireworks", "ornament-02.webp") },
    envelopeImages: [asset("midnight-gold-fireworks", "envelope-closed.webp"), asset("midnight-gold-fireworks", "envelope-open.webp")], wishCardFront: asset("midnight-gold-fireworks", "wish-card-front.webp"), wishCardBack: asset("midnight-gold-fireworks", "wish-card-back.webp"), numberPosition: { x: "50%", y: "56%", width: "28%" },
  },
  {
    id: "snow-crystal-wishes", name: "Snow Crystal Wishes", description: "Snowy evenings, icy keepsakes, and soft light.", background: "#182744", doorColor: "#436795", accentColor: "#c6e5ff", decorativeStyle: "snow",
    sceneImages: [1, 2, 3].map(n => asset("snow-crystal-wishes", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("snow-crystal-wishes", "scene-01.webp"),
    doorImage: asset("snow-crystal-wishes", "stitch-refresh-v2/available.webp"), revealImage: asset("snow-crystal-wishes", "stitch-refresh-v2/revealed.webp"), envelopeImage: asset("snow-crystal-wishes", "blue.webp"),
      doorStates: stateDoors("snow-crystal-wishes", "stitch-refresh-v2"), frame: { frameAsset: asset("snow-crystal-wishes", "ornament-02.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.15, y: 0.22, width: 0.7, height: 0.59 }, contentArea: { x: 0.16, y: 0.24, width: 0.68, height: 0.54 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.008, columnGap: 0.012, cardAspectRatio: 692 / 914 }, frameLayer: "behind-content" }, ornaments: ornaments("snow-crystal-wishes", 13, [1, 2, 8]),
    mobileFrameOrnaments: { crest: asset("snow-crystal-wishes", "ornament-03.webp"), corner: asset("snow-crystal-wishes", "ornament-04.webp") },
    envelopeImages: [asset("snow-crystal-wishes", "blue.webp"), asset("snow-crystal-wishes", "pearl.webp")], wishCardFront: asset("snow-crystal-wishes", "ornament-08.webp"), wishCardBack: asset("snow-crystal-wishes", "ornament-02.webp"), numberPosition: { x: "50%", y: "52%", width: "25%" },
  },
  {
    id: "red-envelope-festival", name: "Red Envelope Festival", description: "A festive red-and-gold garden of good fortune.", background: "#321b2a", doorColor: "#a62231", accentColor: "#f2c86e", decorativeStyle: "festival",
    sceneImages: [1, 2, 3].map(n => asset("red-envelope-festival", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("red-envelope-festival", "scene-01.webp"),
    doorImage: asset("red-envelope-festival", "stitch-refresh-v2/available.webp"), revealImage: asset("red-envelope-festival", "stitch-refresh-v2/revealed.webp"), envelopeImage: asset("red-envelope-festival", "crimson.webp"),
      doorStates: stateDoors("red-envelope-festival", "stitch-refresh-v2"), frame: { frameAsset: asset("red-envelope-festival", "ornament-01.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.16, y: 0.26, width: 0.68, height: 0.57 }, contentArea: { x: 0.17, y: 0.275, width: 0.66, height: 0.52 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.01, columnGap: 0.012, cardAspectRatio: 616 / 780 }, frameLayer: "behind-content" }, ornaments: ornaments("red-envelope-festival", 12, [1, 2, 3]),
    mobileFrameOrnaments: { crest: asset("red-envelope-festival", "ornament-05.webp"), corner: asset("red-envelope-festival", "ornament-11.webp") },
    envelopeImages: [asset("red-envelope-festival", "crimson.webp"), asset("red-envelope-festival", "ivory.webp")], wishCardFront: asset("red-envelope-festival", "ornament-02.webp"), wishCardBack: asset("red-envelope-festival", "ornament-03.webp"), numberPosition: { x: "50%", y: "53%", width: "28%" },
  },
  {
    id: "wish-lantern-garden", name: "Wish Lantern Garden", description: "A quiet garden warmed by lanterns and wishes.", background: "#282039", doorColor: "#7b3548", accentColor: "#f0c77a", decorativeStyle: "lanterns",
    sceneImages: [1, 2, 3].map(n => asset("wish-lantern-garden", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("wish-lantern-garden", "scene-01.webp"),
    doorImage: asset("wish-lantern-garden", "stitch-refresh/available.webp"), revealImage: asset("wish-lantern-garden", "stitch-refresh/revealed.webp"), envelopeImage: asset("wish-lantern-garden", "crimson.webp"),
      doorStates: stateDoors("wish-lantern-garden", "stitch-refresh"), frame: { frameAsset: asset("wish-lantern-garden", "ornament-01.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.15, y: 0.25, width: 0.7, height: 0.59 }, contentArea: { x: 0.16, y: 0.27, width: 0.68, height: 0.54 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.01, columnGap: 0.012, cardAspectRatio: 717 / 860 }, frameLayer: "behind-content" }, ornaments: ornaments("wish-lantern-garden", 12, [1, 2, 3]),
    mobileFrameOrnaments: { crest: asset("wish-lantern-garden", "ornament-05.webp"), corner: asset("wish-lantern-garden", "ornament-09.webp") },
    envelopeImages: [asset("wish-lantern-garden", "crimson.webp"), asset("wish-lantern-garden", "ivory.webp")], wishCardFront: asset("wish-lantern-garden", "ornament-02.webp"), wishCardBack: asset("wish-lantern-garden", "ornament-03.webp"), numberPosition: { x: "50%", y: "53%", width: "28%" },
  },
  {
    id: "golden-celebration", name: "Golden Celebration", description: "Champagne light, keepsake cards, and a little sparkle.", background: "#322719", doorColor: "#96702d", accentColor: "#f5d984", decorativeStyle: "celebration",
    sceneImages: [1, 2, 3].map(n => asset("golden-celebration", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("golden-celebration", "scene-01.webp"),
    doorImage: asset("golden-celebration", "stitch-refresh/available.webp"), revealImage: asset("golden-celebration", "stitch-refresh/revealed.webp"), envelopeImage: asset("golden-celebration", "ivory.webp"),
      doorStates: stateDoors("golden-celebration", "stitch-refresh"), frame: { frameAsset: asset("golden-celebration", "ornament-01.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.18, y: 0.21, width: 0.65, height: 0.64 }, contentArea: { x: 0.19, y: 0.23, width: 0.63, height: 0.57 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.01, columnGap: 0.012, cardAspectRatio: 684 / 755 }, frameLayer: "behind-content" }, ornaments: ornaments("golden-celebration", 10, [1, 2, 8]),
    mobileFrameOrnaments: { crest: asset("golden-celebration", "ornament-03.webp"), corner: asset("golden-celebration", "ornament-04.webp") },
    envelopeImages: [asset("golden-celebration", "ivory.webp"), asset("golden-celebration", "navy.webp")], wishCardFront: asset("golden-celebration", "ornament-02.webp"), wishCardBack: asset("golden-celebration", "ornament-08.webp"), numberPosition: { x: "50%", y: "53%", width: "28%" },
  },
  {
    id: "cozy-cabin-winter", name: "Cozy Cabin Winter", description: "A snowy cabin, evergreen wreaths, and fireside notes.", background: "#26332c", doorColor: "#604a39", accentColor: "#d8bd83", decorativeStyle: "evergreen",
    sceneImages: [1, 2, 3].map(n => asset("cozy-cabin-winter", `scene-${String(n).padStart(2, "0")}.webp`)),
    pageBackground: asset("cozy-cabin-winter", "scene-01.webp"),
    doorImage: asset("cozy-cabin-winter", "stitch-refresh/available.webp"), revealImage: asset("cozy-cabin-winter", "stitch-refresh/revealed.webp"), envelopeImage: asset("cozy-cabin-winter", "ivory.webp"),
      doorStates: stateDoors("cozy-cabin-winter", "stitch-refresh"), frame: { frameAsset: asset("cozy-cabin-winter", "ornament-01.webp"), frameAspectRatio: 1200 / 896, safeArea: { x: 0.17, y: 0.23, width: 0.66, height: 0.64 }, contentArea: { x: 0.18, y: 0.25, width: 0.64, height: 0.6 }, grid: { desktopColumns: 4, mobileColumns: 3, rowGap: 0.01, columnGap: 0.012, cardAspectRatio: 902 / 825 }, frameLayer: "behind-content" }, ornaments: ornaments("cozy-cabin-winter", 10, [1, 2, 3, 8]),
    mobileFrameOrnaments: { crest: asset("cozy-cabin-winter", "ornament-04.webp"), corner: asset("cozy-cabin-winter", "ornament-05.webp") },
    envelopeImages: [asset("cozy-cabin-winter", "ivory.webp"), asset("cozy-cabin-winter", "red.webp")], wishCardFront: asset("cozy-cabin-winter", "ornament-02.webp"), wishCardBack: asset("cozy-cabin-winter", "ornament-08.webp"), numberPosition: { x: "50%", y: "52%", width: "25%" },
  },
] as const;

export function isCalendarThemeId(value: string): value is CalendarThemeId {
  return CALENDAR_THEMES.some(theme => theme.id === value);
}

export function getCalendarTheme(themeId: CalendarThemeId): CalendarTheme {
  return CALENDAR_THEMES.find(theme => theme.id === themeId) ?? CALENDAR_THEMES[0];
}

function percentage(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed / 100 : fallback;
}

/** Maps the complete source canvas into its non-transparent art box without cropping visible pixels. */
export function getThemeDoorArtStyle(theme: CalendarTheme) {
  const visible = theme.doorVisibleArea ?? { x: 0, y: 0, width: 1, height: 1 };
  const sourceNumberX = percentage(theme.numberPosition?.x, 0.5);
  const sourceNumberY = percentage(theme.numberPosition?.y, 0.48);
  const sourceNumberWidth = percentage(theme.numberPosition?.width, 0.28);
  return {
    "--door-art-left": `${(-visible.x / visible.width) * 100}%`,
    "--door-art-top": `${(-visible.y / visible.height) * 100}%`,
    "--door-art-width": `${(1 / visible.width) * 100}%`,
    "--door-art-height": `${(1 / visible.height) * 100}%`,
    "--door-card-aspect": theme.frame.grid.cardAspectRatio,
    "--number-x": `${((sourceNumberX - visible.x) / visible.width) * 100}%`,
    "--number-y": `${((sourceNumberY - visible.y) / visible.height) * 100}%`,
    "--number-width": `${(sourceNumberWidth / visible.width) * 100}%`,
  };
}
