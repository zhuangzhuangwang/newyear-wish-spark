import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CalendarTheme } from "../../config/calendar-themes";
import { getThemeDoorArtStyle } from "../../config/calendar-themes";

interface ThemeCalendarFrameProps {
  theme: CalendarTheme;
}

function DebugOverlay({ theme }: { theme: CalendarTheme }) {
  const { contentArea } = theme.frame;
  const { safeArea } = theme.frame;

  return <div className="theme-calendar-frame__debug" aria-hidden="true">
    <span className="theme-calendar-frame__debug-canvas">Canvas · {theme.id}</span>
    <span className="theme-calendar-frame__debug-safe-label">Safe opening · {Math.round(safeArea.x * 100)}%, {Math.round(safeArea.y * 100)}% · {Math.round(safeArea.width * 100)}% × {Math.round(safeArea.height * 100)}%</span>
    <span className="theme-calendar-frame__debug-content-label">Content {Math.round(contentArea.x * 100)}%, {Math.round(contentArea.y * 100)}% · {Math.round(contentArea.width * 100)}% × {Math.round(contentArea.height * 100)}%</span>
    <span className="theme-calendar-frame__debug-safe-area" />
  </div>;
}

export function ThemeCalendarFrame({ theme }: ThemeCalendarFrameProps) {
  const [openingDoor, setOpeningDoor] = useState<number | null>(null);
  const openingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setOpeningDoor(null);
    if (openingTimer.current) clearTimeout(openingTimer.current);
    return () => { if (openingTimer.current) clearTimeout(openingTimer.current); };
  }, [theme.id]);

  const previewOpen = (doorNumber: number) => {
    if (openingTimer.current) clearTimeout(openingTimer.current);
    setOpeningDoor(doorNumber);
    openingTimer.current = setTimeout(() => setOpeningDoor(null), 950);
  };
  const { frame } = theme;
  const area = frame.contentArea;
  const safeArea = frame.safeArea;
  const stageStyle = {
    "--frame-aspect": frame.frameAspectRatio,
    "--frame-x": `${area.x * 100}%`,
    "--frame-y": `${area.y * 100}%`,
    "--frame-width": `${area.width * 100}%`,
    "--frame-height": `${area.height * 100}%`,
    "--safe-x": `${safeArea.x * 100}%`,
    "--safe-y": `${safeArea.y * 100}%`,
    "--safe-width": `${safeArea.width * 100}%`,
    "--safe-height": `${safeArea.height * 100}%`,
    "--frame-desktop-columns": frame.grid.desktopColumns,
    "--frame-mobile-columns": frame.grid.mobileColumns,
    "--frame-row-gap": frame.grid.rowGap,
    "--frame-column-gap": frame.grid.columnGap,
    "--frame-card-aspect": frame.grid.cardAspectRatio,
    "--frame-art": frame.frameAsset ? `url("${frame.frameAsset}")` : "none",
    "--frame-scene": theme.sceneImages?.[0] ? `url("${theme.sceneImages[0]}")` : "none",
    "--frame-paper": theme.background,
    "--frame-accent": theme.accentColor,
    "--frame-door-number-y": theme.numberPosition?.y ?? "48%",
  } as CSSProperties;
  const doorArtStyle = getThemeDoorArtStyle(theme) as CSSProperties;
  const debugMode = import.meta.env.DEV && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("frameDebug") === "1";

  return <div className={`theme-calendar-frame theme-calendar-frame--${theme.id}${frame.frameAsset ? " theme-calendar-frame--art" : " theme-calendar-frame--css"}${frame.frameLayer === "foreground-overlay" ? " theme-calendar-frame--foreground" : ""}`} data-testid="theme-frame" data-theme-id={theme.id} data-frame-asset={frame.frameAsset ?? "css"} data-frame-layer={frame.frameLayer} data-content-area={`${area.x},${area.y},${area.width},${area.height}`} data-safe-area={`${safeArea.x},${safeArea.y},${safeArea.width},${safeArea.height}`} data-card-aspect={frame.grid.cardAspectRatio} style={stageStyle}>
    <div className="theme-calendar-frame__stage" data-testid="theme-frame-stage" data-frame-debug={debugMode ? "true" : undefined}>
      <div className="theme-calendar-frame__scene" aria-hidden="true" />
      <div className="theme-calendar-frame__decoration" aria-hidden="true">
        {frame.frameAsset && <img src={frame.frameAsset} alt="" draggable="false" />}
      </div>
      {theme.mobileFrameOrnaments && <div className="theme-calendar-frame__mobile-ornaments" aria-hidden="true">
        <img className="theme-calendar-frame__mobile-crest" src={theme.mobileFrameOrnaments.crest} alt="" draggable="false" />
        <img className="theme-calendar-frame__mobile-corner theme-calendar-frame__mobile-corner--left" src={theme.mobileFrameOrnaments.corner} alt="" draggable="false" />
        <img className="theme-calendar-frame__mobile-corner theme-calendar-frame__mobile-corner--right" src={theme.mobileFrameOrnaments.corner} alt="" draggable="false" />
      </div>}
      <section className="theme-calendar-frame__content" data-testid="frame-content-area" aria-label={`${theme.name} calendar doors`}>
        <ol className="calendar-live-preview__doors theme-calendar-frame__grid" data-testid="frame-door-grid" aria-label="Twelve-door calendar preview">
          {Array.from({ length: 12 }, (_, index) => {
            const doorNumber = index + 1;
            const opening = openingDoor === doorNumber;
            return <li className="calendar-live-preview__door theme-calendar-frame__door" data-testid="theme-frame-door" data-door-number={index + 1} aria-label={`Door ${index + 1}, preview only`} key={index}>
              <button type="button" className="calendar-live-preview__door-face theme-calendar-frame__door-face" data-testid="theme-frame-door-face" data-preview-state={opening ? "opening" : "closed"} aria-label={`Preview door ${doorNumber} opening animation`} onClick={() => previewOpen(doorNumber)}>
                <img className="calendar-live-preview__door-image" data-visible-bounds={JSON.stringify(theme.doorVisibleArea ?? { x: 0, y: 0, width: 1, height: 1 })} src={opening ? (theme.doorStates?.opening ?? theme.doorImage) : (theme.doorStates?.available ?? theme.doorImage)} alt="" aria-hidden="true" loading={index < 4 ? "eager" : "lazy"} style={doorArtStyle} />
              </button>
            </li>;
          })}
        </ol>
      </section>
      {debugMode && <DebugOverlay theme={theme} />}
    </div>
  </div>;
}
