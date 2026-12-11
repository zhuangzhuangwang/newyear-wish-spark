export type ContentStatus = "empty" | "filled";
export type RevealStatus = "locked" | "opened";

export interface CalendarDoor {
  id: string;
  day_number: number;
  reveal_date: string;
  contentStatus: ContentStatus;
  revealStatus: RevealStatus;
  sender: string | null;
  opened_at: string | null;
  wish_id?: string | null;
}

export interface CalendarRecord {
  public_id: string;
  owner_name: string;
  title: string;
  theme_id: CalendarThemeId;
  timezone: string;
  start_date: string;
}

export interface PublicCalendar {
  calendar: CalendarRecord;
  doors: CalendarDoor[];
}

export interface OwnerCalendar extends PublicCalendar {
  today: string;
}

export interface RevealedWish {
  message: string;
  senderName: string;
  stickerId: string;
  openedAt: string;
  revealDate: string;
}

export interface PublicRevealedWish extends RevealedWish {
  doorNumber: number;
}
import type { CalendarThemeId } from "../config/calendar-themes";
