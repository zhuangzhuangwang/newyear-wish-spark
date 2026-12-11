export function WaxSeal({ className = "", mark = "✦" }: { className?: string; mark?: string }) {
  return <span className={`wax-seal ${className}`.trim()} aria-hidden="true">
    <svg viewBox="0 0 56 56" focusable="false">
      <defs><radialGradient id="wax-gold" cx="32%" cy="30%" r="72%"><stop offset="0%" stopColor="#fff0bf" /><stop offset="54%" stopColor="#e8bf73" /><stop offset="100%" stopColor="#a97839" /></radialGradient></defs>
      <path className="wax-seal__edge" d="M28 2.8 33.2 5l5.6-1.1 3.6 4.3 5.7 1.1 1.4 5.6 4.7 3.3-.7 5.8 3 4.9-3 4.9.7 5.8-4.7 3.3-1.4 5.6-5.7 1.1-3.6 4.3-5.6-1.1L28 53.2 22.8 51l-5.6 1.1-3.6-4.3-5.7-1.1-1.4-5.6-4.7-3.3.7-5.8-3-4.9 3-4.9-.7-5.8 4.7-3.3 1.4-5.6 5.7-1.1 3.6-4.3L22.8 5 28 2.8Z" />
      <circle className="wax-seal__ring" cx="28" cy="28" r="17.5" />
      <text className="wax-seal__mark" x="28" y="34" textAnchor="middle">{mark}</text>
    </svg>
  </span>;
}
