export function DoorNumber({ value }: { value: number }) {
  return <span className="door-number" aria-hidden="true">{String(value).padStart(2, "0")}</span>;
}
