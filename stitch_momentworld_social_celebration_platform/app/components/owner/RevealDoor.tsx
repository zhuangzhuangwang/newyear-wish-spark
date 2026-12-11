import { getCalendarTheme, type CalendarThemeId } from "../../config/calendar-themes";

export function RevealDoor({ doorNumber, themeId, phase }: { doorNumber: number; themeId: CalendarThemeId; phase?: string }) {
  const theme = getCalendarTheme(themeId);
  const isDrawer = themeId === "house";
  const hasThemeOpening = Boolean(theme.doorStates?.opening);
  const isOpen = ["door-opening", "golden-glow", "envelope-exiting", "wax-seal-opening", "card-unfolding", "sender-revealing", "message-revealing", "completed", "skipped"].includes(phase ?? "");
  const stageArt = phase === "completed" || phase === "skipped"
    ? theme.doorStates?.revealed ?? theme.revealImage
    : theme.doorStates?.opening ?? theme.doorImage;
  return <div className={`reveal-door reveal-door--${isDrawer ? "drawer" : "hinged"}`} data-theme={theme.id} data-door-number={doorNumber} data-testid="reveal-door">
    <div className="reveal-door__recess" aria-hidden="true">
      <img className="reveal-door__glow" src={theme.doorStates?.revealed ?? theme.revealImage} alt="" />
      <span className="reveal-door__velvet" />
    </div>
    {hasThemeOpening && <img className={`reveal-door__themed-opening${isOpen ? " is-visible" : ""}`} data-testid="reveal-themed-opening" src={stageArt} alt="" aria-hidden="true" />}
    <div className={`reveal-door__leaf${hasThemeOpening && isOpen ? " is-hidden" : ""}`}>
      <img className="reveal-door__art" src={theme.doorImage} alt="" />
      <span className="reveal-door__grain" />
      <span className="reveal-door__hardware" aria-hidden="true"><i /></span>
    </div>
    <span className="reveal-door__hinge reveal-door__hinge--top" aria-hidden="true" />
    <span className="reveal-door__hinge reveal-door__hinge--bottom" aria-hidden="true" />
    {isDrawer && <span className="reveal-door__drawer-base" aria-hidden="true" />}
  </div>;
}
