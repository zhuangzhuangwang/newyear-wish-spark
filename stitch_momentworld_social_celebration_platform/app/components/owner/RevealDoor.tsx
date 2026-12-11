import { getCalendarTheme, type CalendarThemeId } from "../../config/calendar-themes";

export function RevealDoor({ doorNumber, themeId, phase }: { doorNumber: number; themeId: CalendarThemeId; phase?: string }) {
  const theme = getCalendarTheme(themeId);
  const isDrawer = themeId === "house";
  return <div className={`reveal-door reveal-door--${isDrawer ? "drawer" : "hinged"}`} data-theme={theme.id} data-door-number={doorNumber} data-testid="reveal-door">
    <div className="reveal-door__recess">
      <img className="reveal-door__glow" src={theme.revealImage} alt="" />
      <span className="reveal-door__velvet" />
    </div>
    <div className="reveal-door__leaf">
      <img className="reveal-door__art" src={phase === "completed" || phase === "skipped" ? theme.doorStates?.revealed ?? theme.revealImage : phase === "door-opening" || phase === "golden-glow" ? theme.doorStates?.opening ?? theme.doorImage : theme.doorImage} alt="" />
      <span className="reveal-door__grain" />
      <span className="reveal-door__hardware" aria-hidden="true"><i /></span>
    </div>
    <span className="reveal-door__hinge reveal-door__hinge--top" aria-hidden="true" />
    <span className="reveal-door__hinge reveal-door__hinge--bottom" aria-hidden="true" />
    {isDrawer && <span className="reveal-door__drawer-base" aria-hidden="true" />}
  </div>;
}
