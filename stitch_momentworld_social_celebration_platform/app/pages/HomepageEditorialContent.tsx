import { CALENDAR_THEMES } from "../config/calendar-themes";
import { useEffect, useState, type CSSProperties } from "react";
import { QuestionsIdeasSection } from "../components/community/QuestionsIdeasSection";

export const HOME_FAQS = [
  { question: "Is WishSpark free to use?", answer: "Yes. Creating a WishSpark calendar and inviting people to participate are free. The current product has no paid plan or checkout." },
  { question: "Do I need to create an account?", answer: "No account or app download is required. The calendar owner uses a private browser credential, while friends can open the shared link and join through a browser." },
  { question: "How many doors does a WishSpark calendar have?", answer: "Every calendar has 12 doors. The owner chooses the first reveal date and a time zone, and the doors are scheduled over 12 consecutive calendar days." },
  { question: "Can friends send wishes without creating an account?", answer: "Yes. Friends open the shared calendar link, choose an available door, and submit a wish without registering. A browser identity remembers a visitor’s limit of up to three wishes per calendar; it is not a verified person-level limit." },
  { question: "When can I reveal the wishes?", answer: "A wish can be revealed when its scheduled date arrives in the calendar’s selected time zone. The server checks eligibility, so changing a device clock does not open a door early." },
] as const;

const howSteps = [
  { number: "01", title: "Create Your Calendar", body: "Choose a calendar name and celebration theme, then set the first reveal date and time zone. WishSpark creates 12 doors on consecutive calendar days, ready for your group.", image: "/assets/themes/midnight-gold-fireworks/stitch-refresh-v2/available.webp", imageWidth: 628, imageHeight: 887, alt: "A numbered midnight and gold WishSpark calendar door" },
  { number: "02", title: "Invite Friends and Family", body: "Copy the calendar’s private share link and send it to the people you want to celebrate with. They can open it in a browser and leave a wish without an account or app download.", image: "/assets/og/midnight-gold-fireworks.jpg", imageWidth: 1200, imageHeight: 630, alt: "WishSpark's midnight and gold calendar ready to share" },
  { number: "03", title: "Reveal the Wishes", body: "Return on the scheduled dates and open an eligible door one at a time. Friends can add a name or submit anonymously, and each wish stays private until the server allows its reveal.", image: "/assets/themes/midnight-gold-fireworks/wish-card-front.webp", imageWidth: 1264, imageHeight: 848, alt: "A gold-edged wish card from the midnight theme" },
] as const;

const HOME_SECTION_LINKS = [
  { id: "what-is-wishspark", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "online-calendar", label: "The calendar" },
  { id: "themes", label: "Themes" },
  { id: "faq", label: "FAQ" },
  { id: "questions-ideas", label: "Questions & Ideas" },
] as const;

export function HomepageEditorialContent() {
  const [activeSection, setActiveSection] = useState<string>(HOME_SECTION_LINKS[0].id);

  useEffect(() => {
    const sections = HOME_SECTION_LINKS.map(({ id }) => document.getElementById(id)).filter((section): section is HTMLElement => section !== null);
    const observer = new IntersectionObserver(entries => {
      const visibleSections = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visibleSections[0]) setActiveSection(visibleSections[0].target.id);
    }, { rootMargin: "-80px 0px -120px 0px", threshold: 0 });

    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return <div className="homepage-editorial" id="homepage-editorial">
    <div className="homepage-editorial__inner">
      <div className="homepage-editorial__layout">
        <nav className="homepage-editorial__jump" aria-label="Homepage sections">
          <p className="homepage-editorial__jump-title">Explore</p>
          <ul>{HOME_SECTION_LINKS.map(({ id, label }) => <li key={id}><a href={`#${id}`} aria-current={activeSection === id ? "location" : undefined} onClick={() => setActiveSection(id)}>{label}</a></li>)}</ul>
        </nav>

        <div className="homepage-editorial__content">
          <section className="homepage-section homepage-intro" id="what-is-wishspark" aria-labelledby="what-is-title">
            <p className="mw-eyebrow">A LITTLE MORE MEANING IN THE NEW YEAR</p>
            <h2 id="what-is-title">What Is WishSpark?</h2>
            <p>WishSpark is a free online New Year wishes calendar for friends and families. Create a personalized calendar with twelve doors, share its private link, and let people leave thoughtful wishes for the celebration. Each door represents a little surprise that can be revealed when its scheduled day arrives.</p>
          </section>

          <section className="homepage-section" id="how-it-works" aria-labelledby="how-title">
            <div className="homepage-section__heading"><p className="mw-eyebrow">CREATE · INVITE · REVEAL</p><h2 id="how-title">How Does WishSpark Work?</h2><p>Three simple steps turn a shared link into a small celebration ritual.</p></div>
            <ol className="homepage-steps">
              {howSteps.map(step => <li className="homepage-step" key={step.number}>
                <div className="homepage-step__art"><img src={step.image} alt={step.alt} loading="lazy" width={step.imageWidth} height={step.imageHeight} /><span>{step.number}</span></div>
                <div className="homepage-step__copy"><p className="mw-eyebrow">STEP {step.number}</p><h3>{step.title}</h3><p>{step.body}</p></div>
              </li>)}
            </ol>
          </section>

          <section className="homepage-section homepage-facts" id="online-calendar" aria-labelledby="online-calendar-title">
            <div><p className="mw-eyebrow">A DIGITAL CELEBRATION TO SHARE</p><h2 id="online-calendar-title">Create a Free Online New Year Wishes Calendar</h2><p>A digital New Year calendar gives friends and family a shared place to send thoughtful messages. WishSpark works in a web browser, needs no account, and is free to use. The owner names the calendar, selects one of the available celebration themes, and chooses a first reveal date and time zone before sharing its link.</p><p>Friends open the link, choose an available door, and leave a wish with their name or anonymously. Each calendar has 12 doors, and each door accepts one wish. The server protects unrevealed wish text and checks the scheduled date before the owner can reveal it.</p><p>Unlike a single group message, a 12-day calendar gives your celebration a reason to return to. It can bring together close friends and family even when they are celebrating in different places.</p></div>
            <ul><li><strong>12 doors</strong><span>A clear schedule across 12 consecutive calendar days.</span></li><li><strong>One share link</strong><span>Invite friends and family through the channels you already use.</span></li><li><strong>Scheduled reveals</strong><span>Read each wish when its date arrives in the selected time zone.</span></li></ul>
          </section>

          <section className="homepage-section" id="themes" aria-labelledby="themes-title">
            <div className="homepage-section__heading"><p className="mw-eyebrow">A SCENE FOR YOUR CELEBRATION</p><h2 id="themes-title">Explore New Year Calendar Themes</h2><p>Choose from {CALENDAR_THEMES.length} visual themes available in the calendar creator.</p></div>
            <ul className="homepage-themes">
              {CALENDAR_THEMES.map(theme => <li className="homepage-theme" key={theme.id} style={{ "--theme-accent": theme.accentColor, "--theme-background": theme.background } as CSSProperties}>
                <a className="homepage-theme__link" href="#create-form-title" aria-label={`Go to the calendar creator to choose ${theme.name}`}>
                  <div className="homepage-theme__art"><img className={theme.sceneImages?.[0] ? "homepage-theme__image homepage-theme__image--scene" : "homepage-theme__image"} src={theme.sceneImages?.[0] ?? theme.doorStates?.available ?? theme.doorImage} alt={`${theme.name} calendar artwork`} loading="lazy" /></div>
                  <div><h3>{theme.name}</h3><p>{theme.description}</p></div>
                </a>
              </li>)}
            </ul>
          </section>

          <section className="homepage-section homepage-faq" id="faq" aria-labelledby="faq-title">
            <div className="homepage-section__heading"><p className="mw-eyebrow">GOOD TO KNOW</p><h2 id="faq-title">Frequently Asked Questions</h2></div>
            <div className="homepage-faq__list">{HOME_FAQS.map(item => <details key={item.question}><summary><h3>{item.question}</h3></summary><p>{item.answer}</p></details>)}</div>
          </section>

          <QuestionsIdeasSection />

          <section className="homepage-final-cta" aria-labelledby="final-cta-title">
            <p className="mw-eyebrow">MAKE ROOM FOR A LITTLE MAGIC</p><h2 id="final-cta-title">Make This New Year More Meaningful</h2><p>Create a free calendar, share the link, and let the wishes arrive one door at a time.</p><a className="mw-button mw-button--gold" href="#create-form-title">Create Your Free Calendar <span aria-hidden="true">→</span></a>
          </section>

          <footer className="homepage-footer">
            <a className="brand-mark" href="#root"><span className="brand-mark__star" aria-hidden="true">✦</span><span>WishSpark</span></a>
            <p>Make Every Celebration a Little More Magical.</p>
            <div className="homepage-footer__groups">
              <div><h3>Product</h3><nav aria-label="Product"><a href="#create-form-title">Create Calendar</a><a href="#how-it-works">How It Works</a><a href="#themes">Themes</a></nav></div>
              <div><h3>Explore</h3><nav aria-label="Explore"><a href="#faq">FAQ</a><a href="#questions-ideas">Questions &amp; Ideas</a></nav></div>
            </div>
            <span>Free New Year wishes calendar for friends and family.</span>
          </footer>
        </div>
      </div>
    </div>
  </div>;
}

export const HOME_CONTENT_WORD_COUNTS = {
  introduction: "WishSpark is a free online New Year wishes calendar for friends and families. Create a personalized calendar with twelve doors, share its private link, and let people leave thoughtful wishes for the celebration. Each door represents a little surprise that can be revealed when its scheduled day arrives.".split(/\s+/).length,
  steps: howSteps.map(step => step.body.split(/\s+/).length),
  calendar: "A digital New Year calendar gives friends and family a shared place to send thoughtful messages. WishSpark works in a web browser, needs no account, and is free to use. The owner names the calendar, selects one of the available celebration themes, and chooses a first reveal date and time zone before sharing its link. Friends open the link, choose an available door, and leave a wish with their name or anonymously. Each calendar has 12 doors, and each door accepts one wish. The server protects unrevealed wish text and checks the scheduled date before the owner can reveal it. Unlike a single group message, a 12-day calendar gives your celebration a reason to return to. It can bring together close friends and family even when they are celebrating in different places.".split(/\s+/).length,
  faqs: HOME_FAQS.map(item => item.answer.split(/\s+/).length),
};
