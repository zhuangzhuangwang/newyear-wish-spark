import { Link } from "react-router";
import { HomeCalendarPreview } from "../components/marketing/HomeCalendarPreview";
import { AppShell } from "../components/common/AppShell";

function StepIcon({ name }: { name: "calendar" | "invite" | "reveal" }) {
  if (name === "calendar") return <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="7" width="22" height="20" rx="3" /><path d="M10 4v6M22 4v6M5 13h22M11 18h3M18 18h3M11 22h3" /></svg>;
  if (name === "invite") return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 9.5A2.5 2.5 0 0 1 6.5 7h19A2.5 2.5 0 0 1 28 9.5v13a2.5 2.5 0 0 1-2.5 2.5h-19A2.5 2.5 0 0 1 4 22.5z" /><path d="m5 9 11 9 11-9M16 18v8" /></svg>;
  return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.5 18.8 12l8.7 1.7-6.4 6.1 1.4 8.7-7.5-4.2-7.5 4.2 1.4-8.7-6.4-6.1 8.7-1.7z" /><path d="M25 3v5M22.5 5.5h5M6 3v4M4 5h4" /></svg>;
}

const steps = [
  { number: "01", icon: "calendar" as const, title: "Create your calendar", body: "Choose a celebration and set the first day your doors can open." },
  { number: "02", icon: "invite" as const, title: "Invite your people", body: "Share one simple link so friends can leave a secret wish behind a door." },
  { number: "03", icon: "reveal" as const, title: "Open a little wonder", body: "Come back together and reveal each surprise when its day arrives." },
];

export function HomePage() {
  return <AppShell marketing><main className="marketing-home">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero__copy">
        <p className="mw-eyebrow"><span aria-hidden="true">✦</span> 12 DAYS OF WISHES</p>
        <h1 id="home-title">A Little Magic,<br /><em>Waiting Behind</em><br />Every Door.</h1>
        <p className="home-hero__description">Invite the people you love to leave secret wishes. Open one together each day.</p>
        <Link className="mw-button mw-button--gold home-hero__cta" to="/create">Create My Calendar <span aria-hidden="true">→</span></Link>
        <p className="home-hero__note"><span aria-hidden="true">✦</span> A shared celebration, made one wish at a time</p>
      </div>
      <div className="home-hero__visual"><span className="home-hero__halo" aria-hidden="true" /><span className="home-hero__spark home-hero__spark--one" aria-hidden="true">✦</span><span className="home-hero__spark home-hero__spark--two" aria-hidden="true">✧</span><HomeCalendarPreview /></div>
      <a className="home-hero__scroll" href="#how-it-works"><span aria-hidden="true">↓</span> Discover the little ritual</a>
    </section>

    <section className="how-it-works" id="how-it-works" aria-labelledby="how-title">
      <div className="how-it-works__intro"><p className="mw-eyebrow">A SMALL RITUAL, A BIG FEELING</p><h2 id="how-title">Three steps to a<br />{" "}<em>closer celebration.</em></h2><p>Turn a date on the calendar into something everyone gets to be part of.</p></div>
      <ol className="how-steps">
        {steps.map(step => <li className="how-step" key={step.number}>
          <div className="how-step__top"><span className="how-step__number">{step.number}</span><span className="how-step__icon"><StepIcon name={step.icon} /></span></div>
          <h3>{step.title}</h3><p>{step.body}</p>
        </li>)}
      </ol>
    </section>

    <section className="home-cta" aria-labelledby="home-cta-title">
      <span className="home-cta__ornament" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span></span>
      <p className="mw-eyebrow">THE BEST PART IS SHARING IT</p>
      <h2 id="home-cta-title">Make This Celebration<br /><em>Unforgettable.</em></h2>
      <p>Your twelve doors are waiting. Bring your favorite people along.</p>
      <Link className="mw-button mw-button--gold" to="/create">Create My Calendar <span aria-hidden="true">→</span></Link>
    </section>
  </main></AppShell>;
}
