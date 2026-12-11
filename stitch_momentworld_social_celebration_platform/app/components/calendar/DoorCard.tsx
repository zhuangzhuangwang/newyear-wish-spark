import type { CSSProperties } from "react";
import type { CalendarDoor, ContentStatus, RevealStatus } from "../../types/calendar";
import { getCalendarTheme, getThemeDoorArtStyle, type CalendarThemeId } from "../../config/calendar-themes";
import { Button } from "../common/Button";
import { DoorState, DoorStateDetail, resolveDoorState } from "./DoorState";

export interface DoorCardProps {
  doorNumber: number;
  revealDate: string;
  contentStatus: ContentStatus;
  revealStatus: RevealStatus;
  canReveal: boolean;
  sender: string | null;
  onSelect?: () => void;
  onReveal?: () => void;
  canSelect?: boolean;
  mode?: "owner" | "friend";
  themeId?: CalendarThemeId;
  today?: string;
}

export function DoorCard({ doorNumber, revealDate, contentStatus, revealStatus, canReveal, sender, onSelect, onReveal, canSelect = true, mode = "owner", themeId = "midnight-gold-fireworks", today }: DoorCardProps) {
  const theme = getCalendarTheme(themeId);
  const state = resolveDoorState(contentStatus, revealStatus, canReveal);
  const isActionable = state === "ready" ? !!onReveal : state === "revealed" ? !!onSelect : state === "empty" && mode === "friend" && canSelect ? !!onSelect : false;
  const action = state === "ready" ? "Reveal wish" : state === "revealed" ? mode === "owner" ? "Read wish" : "Read surprise" : state === "empty" && mode === "friend" ? "Leave a wish" : state === "locked" ? `Opens ${revealDate}` : "Waiting for a wish";
  function activate() {
    if (state === "ready") onReveal?.();
    else onSelect?.();
  }
  const stateImage = theme.doorStates?.[state === "empty" ? "available" : state === "ready" ? "hover" : state === "revealed" ? "revealed" : "locked"] ?? theme.doorImage;
  const artStyle = getThemeDoorArtStyle(theme) as CSSProperties;
  return <article className={`door-card door-card--${state}`} data-theme={theme.id} data-door-number={doorNumber} data-state={state}>
    <button className="door-card__action" type="button" onClick={activate} disabled={!isActionable} aria-label={`Door ${doorNumber}, ${state}. ${action}. Reveal date ${revealDate}.`}>
      <img className="door-card__image" src={stateImage} alt="" aria-hidden="true" style={artStyle} />
      {theme.doorStates?.hover && <img className="door-card__hover-image" src={theme.doorStates.hover} alt="" aria-hidden="true" />}
      <DoorState state={state} />
    </button>
    <div className="door-card__footer"><DoorStateDetail state={state} sender={sender} mode={mode} revealDate={revealDate} today={today} />{isActionable && <Button variant="outline" className="door-card__footer-action" type="button" onClick={activate}>{action}</Button>}</div>
  </article>;
}

export function DoorCardFromRecord({ door, today, onSelect, onReveal, canSelect, mode, themeId }: { door: CalendarDoor; today: string; onSelect?: (door: CalendarDoor) => void; onReveal?: (door: CalendarDoor) => void; canSelect?: boolean; mode?: "owner" | "friend"; themeId?: CalendarThemeId }) {
  return <DoorCard doorNumber={door.day_number} revealDate={door.reveal_date} contentStatus={door.contentStatus} revealStatus={door.revealStatus} canReveal={door.contentStatus === "filled" && door.reveal_date <= today} sender={door.sender ?? null} canSelect={canSelect} mode={mode} themeId={themeId} today={today} onSelect={onSelect ? () => onSelect(door) : undefined} onReveal={onReveal ? () => onReveal(door) : undefined} />;
}
