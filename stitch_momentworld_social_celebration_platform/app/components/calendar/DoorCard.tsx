import type { CalendarDoor, ContentStatus, RevealStatus } from "../../types/calendar";
import { Button } from "../common/Button";
import { DoorNumber } from "./DoorNumber";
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
}

export function DoorCard({ doorNumber, revealDate, contentStatus, revealStatus, canReveal, sender, onSelect, onReveal, canSelect = true, mode = "owner" }: DoorCardProps) {
  const state = resolveDoorState(contentStatus, revealStatus, canReveal);
  const isActionable = state === "ready" ? !!onReveal : state === "revealed" ? mode === "owner" && !!onSelect : state === "empty" && mode === "friend" && canSelect ? !!onSelect : false;
  const action = state === "ready" ? "Reveal wish" : state === "revealed" ? mode === "owner" ? "Read wish" : "Already opened" : state === "empty" && mode === "friend" ? "Leave a wish" : state === "locked" ? `Opens ${revealDate}` : "Waiting for a wish";
  function activate() {
    if (state === "ready") onReveal?.();
    else onSelect?.();
  }
  return <article className={`door-card door-card--${state}`} data-door-number={doorNumber} data-state={state}>
    <button className="door-card__action" type="button" onClick={activate} disabled={!isActionable} aria-label={`Door ${doorNumber}, ${state}. ${action}. Reveal date ${revealDate}.`}>
      <span className="door-card__wood" aria-hidden="true"><span className="door-card__plank" /><span className="door-card__plank" /><span className="door-card__plank" /><span className="door-card__handle" /></span>
      <DoorNumber value={doorNumber} />
      <DoorState state={state} />
    </button>
    <div className="door-card__footer"><DoorStateDetail state={state} revealDate={revealDate} sender={sender} mode={mode} />{isActionable && <Button variant="outline" className="door-card__footer-action" type="button" onClick={activate}>{action}</Button>}</div>
  </article>;
}

export function DoorCardFromRecord({ door, today, onSelect, onReveal, canSelect, mode }: { door: CalendarDoor; today: string; onSelect?: (door: CalendarDoor) => void; onReveal?: (door: CalendarDoor) => void; canSelect?: boolean; mode?: "owner" | "friend" }) {
  return <DoorCard doorNumber={door.day_number} revealDate={door.reveal_date} contentStatus={door.contentStatus} revealStatus={door.revealStatus} canReveal={door.contentStatus === "filled" && door.reveal_date <= today} sender={door.sender ?? null} canSelect={canSelect} mode={mode} onSelect={onSelect ? () => onSelect(door) : undefined} onReveal={onReveal ? () => onReveal(door) : undefined} />;
}
