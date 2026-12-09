import type { PropsWithChildren } from "react";
import { Link } from "react-router";

export function AppShell({ children, compact = false, hideHeader = false }: PropsWithChildren<{ compact?: boolean; hideHeader?: boolean }>) {
  return <div className={`app-shell${compact ? " app-shell--compact" : ""}`}>
    <div className="night-sky" aria-hidden="true" />
    <div className="app-shell__content">
      {!hideHeader && <header className="site-header"><Link to="/" className="brand-mark"><span className="brand-mark__star" aria-hidden="true">✦</span><span>MomentWorld</span></Link><span className="site-header__note">Magical Midnight</span></header>}
      {children}
      <footer className="site-footer">A little magic, shared one day at a time.</footer>
    </div>
  </div>;
}
