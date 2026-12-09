import type { CalendarDoor } from "../../types/calendar";
import { DoorCardFromRecord } from "./DoorCard";

export function DoorGrid({ doors, today, mode = "owner", onSelect, onReveal, canSubmit = true }: { doors: CalendarDoor[]; today: string; mode?: "owner" | "friend"; onSelect?: (door: CalendarDoor) => void; onReveal?: (door: CalendarDoor) => void; canSubmit?: boolean }) {
  return <section className="calendar-grid-wrap" aria-label="Calendar doors">
    <div className="calendar-grid" role="list" aria-label="12 day calendar">
      {doors.map(door => <div role="listitem" key={door.id}><DoorCardFromRecord door={door} today={today} mode={mode} canSelect={mode !== "friend" || canSubmit} onSelect={onSelect} onReveal={onReveal} /></div>)}
    </div>
  </section>;
}
