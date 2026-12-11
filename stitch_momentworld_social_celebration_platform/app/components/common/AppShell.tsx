import type { PropsWithChildren } from "react";
import { Link } from "react-router";

export function AppShell({ children, compact = false, hideHeader = false, hideFooter = false, marketing = false }: PropsWithChildren<{ compact?: boolean; hideHeader?: boolean; hideFooter?: boolean; marketing?: boolean }>) {
  return <div className={`app-shell${compact ? " app-shell--compact" : ""}`}>
    <div className="night-sky" aria-hidden="true" />
    <div className="app-shell__content">
      {!hideHeader && <header className={`site-header${marketing ? " site-header--marketing" : ""}`}>
        <Link to="/" className="brand-mark"><span className="brand-mark__star" aria-hidden="true">✦</span><span>WishSpark</span></Link>
        {marketing ? <>
          <nav className="site-header__nav" aria-label="Main navigation"><a href="#how-it-works">How It Works</a></nav>
          <Link to="/" className="mw-button mw-button--outline site-header__cta">Create My Calendar <span aria-hidden="true">→</span></Link>
        </> : <span className="site-header__note">Free New Year Wishes</span>}
      </header>}
      {children}
      {!hideFooter && (marketing ? <footer className="marketing-footer">
        <Link to="/" className="brand-mark"><span className="brand-mark__star" aria-hidden="true">✦</span><span>WishSpark</span></Link>
        <p>Make Every Celebration a Little More Magical.</p>
        <nav aria-label="Footer navigation"><Link to="/">Create a calendar</Link><a href="#how-it-works">How It Works</a></nav>
        <span className="marketing-footer__copyright">Twelve doors. A little more wonder.</span>
      </footer> : <footer className="site-footer">Make Every Celebration a Little More Magical.</footer>)}
    </div>
  </div>;
}
