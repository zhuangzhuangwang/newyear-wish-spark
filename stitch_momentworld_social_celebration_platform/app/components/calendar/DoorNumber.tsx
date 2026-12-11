import type { CSSProperties } from "react";

export function DoorNumber({ value, className = "", style }: { value: number; className?: string; style?: CSSProperties }) {
  return <span className={`door-number ${className}`.trim()} style={style} aria-hidden="true">
    <span className="door-number__value">{String(value).padStart(2, "0")}</span>
  </span>;
}
