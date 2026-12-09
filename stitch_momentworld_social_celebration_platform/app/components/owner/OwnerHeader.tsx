import { Link } from "react-router";
import { Button } from "../common/Button";

export function OwnerHeader({ title, theme, onShare }: { title: string; theme: string; onShare: () => void }) {
  return <header className="owner-topbar">
    <Link to="/" className="brand-mark"><span className="brand-mark__star" aria-hidden="true">✦</span><span>MomentWorld</span></Link>
    <div className="owner-topbar__right"><span className="theme-label">{theme}</span><Button variant="outline" className="owner-share-button" onClick={onShare}><span aria-hidden="true">↗</span> Share calendar</Button><span className="sr-only">Calendar: {title}</span></div>
  </header>;
}
