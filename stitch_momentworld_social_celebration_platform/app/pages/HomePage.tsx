import { Link } from "react-router";
import { AppShell } from "../components/common/AppShell";

export function HomePage() {
  return <AppShell><main className="home-page">
    <p className="mw-eyebrow">12 DAYS OF WISHES</p>
    <h1>A little magic,<br />waiting behind every door.</h1>
    <p className="home-page__description">Invite the people you love to leave secret wishes. Open one together each day.</p>
    <Link className="mw-button mw-button--gold home-page__create" to="/create">Create your calendar <span aria-hidden="true">→</span></Link>
    <div className="home-page__ornament" aria-hidden="true"><span>✦</span><span>·</span><span>✧</span><span>·</span><span>✦</span></div>
  </main></AppShell>;
}
