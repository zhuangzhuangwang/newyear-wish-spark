import { useEffect, useState } from "react";

export function Toast({ children, tone = "success" }: { children: string; tone?: "success" | "error" }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 4000);
    return () => window.clearTimeout(timer);
  }, [children, tone]);
  if (!visible) return null;
  return <div className={`mw-toast mw-toast--${tone}`} role={tone === "error" ? "alert" : "status"} aria-live={tone === "error" ? "assertive" : "polite"}>{children}</div>;
}
