import { CALENDAR_THEMES } from "../config/calendar-themes";
import { useEffect, useState, type CSSProperties } from "react";
import { QuestionsIdeasSection } from "../components/community/QuestionsIdeasSection";

export const HOME_FAQS = [
  { question: "Is WishSpark free?", answer: "Yes. Creating a calendar and inviting people to participate are free. There is no paid plan or checkout in the current product. You can choose a visual theme, set the first reveal date, and share the calendar link without entering payment details." },
  { question: "Do I need to create an account?", answer: "No account or app download is required to open a shared WishSpark calendar and leave a wish. A browser identity is used to remember a visitor's participation limits for that calendar, so using another browser or device may be treated as a separate visitor rather than the same person." },
  { question: "How many doors does a New Year calendar have?", answer: "Each WishSpark calendar has 12 doors. The host chooses the first reveal date, and the doors are scheduled across 12 consecutive calendar days in the calendar's selected time zone. The preview shows this date range before the host creates the calendar." },
  { question: "How can I invite friends?", answer: "After creating a calendar, the host can copy its share link and send it through a messaging app, email, or another channel. Invitees use that link to open the friend calendar, choose an available door, and add a wish without creating an account or installing an app." },
  { question: "Can friends leave secret wishes?", answer: "Yes. Friends can write a message behind an available door and choose whether to include their name or submit anonymously. The wish text is kept out of public calendar responses until reveal. Each door accepts one wish, and the host can read it after the server allows that door to be opened." },
  { question: "How many wishes can each visitor submit?", answer: "A visitor can submit up to three wishes to one calendar from the same browser identity, and each door accepts one wish. Once a door has been filled it is no longer available for another submission. The remaining count is shown in the friend calendar. This is a browser identity limit, not a verified person-level limit." },
  { question: "When can I reveal the wishes?", answer: "The host selects a first reveal date and a calendar time zone during setup. The 12 doors then follow consecutive calendar days. The server enforces reveal eligibility using the calendar's saved time zone, so changing a device clock does not unlock a door early." },
  { question: "Can I create a calendar for my family?", answer: "Yes. WishSpark calendars can be shared with family as well as friends. Send the calendar link to relatives, let each visitor choose an available door and leave a wish, then reveal messages on the scheduled days. Invitees can join in a browser without creating an account." },
  { question: "Does WishSpark work on mobile devices?", answer: "Yes. The calendar and creation flow use responsive layouts for phones, tablets, and desktop browsers. Friends can open a shared link, choose a door, and submit a wish on a mobile device. The interface does not require an app installation, though an internet connection and a supported modern browser are needed." },
  { question: "Are my private wishes publicly visible?", answer: "An unrevealed wish is not returned in public calendar data, and its text is available only through the authorized reveal flow. After a door has been revealed, its wish can be read by visitors who open the shared calendar. Avoid using a wish to store information you would not want the invited group to see." },
] as const;

const howSteps = [
  { number: "01", title: "Create Your Calendar", body: "Choose a theme, name your calendar, and set the first reveal date and time zone. WishSpark prepares 12 doors for consecutive days, so the schedule is clear before you share it.", image: "/assets/themes/midnight-gold-fireworks/stitch-refresh-v2/available.webp", imageWidth: 628, imageHeight: 887, alt: "A numbered midnight and gold WishSpark calendar door" },
  { number: "02", title: "Invite Friends and Family", body: "Copy the calendar link and send it to the friends or family you want to celebrate with. They can open it in a browser, see which doors are available, and join without an account or app download.", image: "/assets/og/midnight-gold-fireworks.jpg", imageWidth: 1200, imageHeight: 630, alt: "WishSpark's midnight and gold calendar ready to share" },
  { number: "03", title: "Receive Secret Wishes", body: "Each visitor can leave up to three wishes from the same browser identity, with one wish accepted behind each door. They can add a name or submit anonymously, and the message stays hidden until its reveal is allowed.", image: "/assets/themes/midnight-gold-fireworks/envelope-closed.webp", imageWidth: 1200, imageHeight: 896, alt: "A closed envelope used for a private New Year wish" },
  { number: "04", title: "Reveal the Wishes", body: "On each scheduled day, open an eligible door to read the wish inside. The reveal date is checked by the server in the calendar's time zone, giving your group a new personal message to look forward to.", image: "/assets/themes/midnight-gold-fireworks/wish-card-front.webp", imageWidth: 1264, imageHeight: 848, alt: "A gold-edged wish card from the midnight theme" },
] as const;

const occasions = [
  { title: "Friends", body: "Turn a New Year group chat into a slower, more personal exchange. Invite the people who made the year brighter, let everyone leave a wish, then enjoy one message at a time as the new year begins." },
  { title: "Best friends", body: "Make room for the small details only close friends remember. Leave encouragement, a shared memory, or a hope for the next year, and let each reveal feel like a note written just for your friendship." },
  { title: "Family", body: "Bring relatives together across ages and busy schedules. Share one calendar link, invite each person to add a wish, and let the daily doors give your family a simple ritual to enjoy during the holiday season." },
  { title: "Couples", body: "Create a gentle countdown for two with notes about favorite moments, future plans, or everyday things you appreciate. Choose a theme that feels like you, then reveal each message on its own day." },
  { title: "Long-Distance Friends", body: "Stay close when the people you love are in another city or time zone. A shared calendar gives everyone a place to leave a thoughtful message and a reason to check in throughout the reveal dates." },
  { title: "Groups and teams", body: "Use a calendar for a small club, project group, or volunteer team that wants a personal year-end moment. Share one link, keep wishes short, and let the 12 doors make participation easy for the whole group." },
] as const;

const wishIdeas = [
  { title: "Heartfelt Wishes", examples: ["Thank you for showing up when it mattered.", "I hope the new year brings you more moments that feel like home."] },
  { title: "Funny Wishes", examples: ["May your resolutions last longer than the holiday leftovers.", "Here is to fewer weird group chat polls and more good snacks."] },
  { title: "Short Wishes", examples: ["More joy, more rest, more good surprises.", "Wishing you a bright start and a kind year."] },
  { title: "Wishes for Friends", examples: ["My favorite moment we shared was…", "One adventure I hope we take together next year…"] },
  { title: "Wishes for Family", examples: ["I am grateful for the way our family…", "Here is to more meals and stories around the same table."] },
  { title: "Romantic Wishes", examples: ["My favorite ordinary day with you was…", "One little thing I look forward to sharing with you…"] },
] as const;

const HOME_SECTION_LINKS = [
  { id: "what-is-wishspark", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "online-calendar", label: "Online calendar" },
  { id: "themes", label: "Themes" },
  { id: "who-its-for", label: "Who it’s for" },
  { id: "wish-ideas", label: "Wish ideas" },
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
          <ul>{HOME_SECTION_LINKS.map(({ id, label }) => <li key={id}><a href={`#${id}`} aria-current={activeSection === id ? "location" : undefined}>{label}</a></li>)}</ul>
        </nav>

        <div className="homepage-editorial__content">

      <section className="homepage-section homepage-intro" id="what-is-wishspark" aria-labelledby="what-is-title">
        <p className="mw-eyebrow">A LITTLE MORE MEANING IN THE NEW YEAR</p>
        <h2 id="what-is-title">What Is a New Year Wishes Calendar?</h2>
        <p>WishSpark is a free New Year wishes calendar for friends and family. Create a calendar with 12 doors, choose a celebration theme, and set the first reveal date. Then invite people with one link so they can leave a short wish behind an available door, with the option to include their name or stay anonymous. A simple link makes it easy for the group to join from wherever they celebrate.</p>
        <p>Unlike a greeting card that is read all at once, WishSpark reveals one message at a time on its scheduled day. No account or app download is needed to join, and creating a calendar is free. Use it for New Year’s Eve, the first days of January, or a festive get-together where everyone wants to send encouragement into the year ahead.</p>
      </section>

      <section className="homepage-section" id="how-it-works" aria-labelledby="how-title">
        <div className="homepage-section__heading"><p className="mw-eyebrow">FOUR SMALL STEPS</p><h2 id="how-title">How Does WishSpark Work?</h2><p>From a calendar link to a daily note, the whole experience stays simple.</p></div>
        <ol className="homepage-steps">
          {howSteps.map(step => <li className="homepage-step" key={step.number}>
            <div className="homepage-step__art"><img src={step.image} alt={step.alt} loading="lazy" width={step.imageWidth} height={step.imageHeight} /><span>{step.number}</span></div>
            <div className="homepage-step__copy"><p className="mw-eyebrow">STEP {step.number}</p><h3>{step.title}</h3><p>{step.body}</p></div>
          </li>)}
        </ol>
      </section>

      <section className="homepage-section homepage-facts" id="online-calendar" aria-labelledby="online-calendar-title">
        <div><p className="mw-eyebrow">MADE FOR SHARING</p><h2 id="online-calendar-title">Your Free Online New Year Wishes Calendar</h2><p>WishSpark is a digital advent calendar for New Year wishes and an online advent calendar for friends and family who want to share personal notes. Invite people with one link, then reveal wishes across 12 scheduled days. It works in a browser, requires no account, and is free to use.</p></div>
        <ul><li><strong>12 doors</strong><span>One calendar, with a clear daily reveal schedule.</span></li><li><strong>One share link</strong><span>Invite friends and family in the channels you already use.</span></li><li><strong>Secret until reveal</strong><span>Wish text stays protected until an eligible door is opened.</span></li></ul>
      </section>

      <section className="homepage-section" id="themes" aria-labelledby="themes-title">
        <div className="homepage-section__heading"><p className="mw-eyebrow">A SCENE FOR YOUR CELEBRATION</p><h2 id="themes-title">Choose Your New Year Calendar Theme</h2><p>Eight visual themes are available in the current calendar creator.</p></div>
        <ul className="homepage-themes">
          {CALENDAR_THEMES.map(theme => <li className="homepage-theme" key={theme.id} style={{ "--theme-accent": theme.accentColor, "--theme-background": theme.background } as CSSProperties}>
            <a className="homepage-theme__link" href="#create-form-title" aria-label={`Go to the calendar creator to choose ${theme.name}`}>
              <div className="homepage-theme__art"><img className={theme.sceneImages?.[0] ? "homepage-theme__image homepage-theme__image--scene" : "homepage-theme__image"} src={theme.sceneImages?.[0] ?? theme.doorStates?.available ?? theme.doorImage} alt={`${theme.name} calendar artwork`} loading="lazy" /></div>
              <div><h3>{theme.name}</h3><p>{theme.description}</p></div>
            </a>
          </li>)}
        </ul>
      </section>

      <section className="homepage-section" id="who-its-for" aria-labelledby="occasions-title">
        <div className="homepage-section__heading"><p className="mw-eyebrow">A SHARED RITUAL, YOUR WAY</p><h2 id="occasions-title">Who Is WishSpark For?</h2><p>Make New Year special for friends, family, and the people you want to celebrate with.</p></div>
        <ul className="homepage-occasions">
          {occasions.map((occasion, index) => <li key={occasion.title}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h3>{occasion.title}</h3><p>{occasion.body}</p></li>)}
        </ul>
      </section>

      <section className="homepage-section" id="wish-ideas" aria-labelledby="wish-ideas-title">
        <div className="homepage-section__heading"><p className="mw-eyebrow">NOT SURE WHAT TO WRITE?</p><h2 id="wish-ideas-title">New Year Wishes and Ideas to Share</h2><p>Use these prompts as a starting point and make the words your own.</p></div>
        <ul className="homepage-ideas">{wishIdeas.map(category => <li key={category.title}><h3>{category.title}</h3><ul>{category.examples.map(example => <li key={example}>{example}</li>)}</ul></li>)}</ul>
      </section>

      <section className="homepage-section homepage-faq" id="faq" aria-labelledby="faq-title">
        <div className="homepage-section__heading"><p className="mw-eyebrow">GOOD TO KNOW</p><h2 id="faq-title">Frequently Asked Questions</h2></div>
        <div className="homepage-faq__list">{HOME_FAQS.map(item => <details key={item.question}><summary><h3>{item.question}</h3></summary><p>{item.answer}</p></details>)}</div>
      </section>

      <section className="homepage-final-cta" aria-labelledby="final-cta-title">
        <p className="mw-eyebrow">MAKE ROOM FOR A LITTLE MAGIC</p><h2 id="final-cta-title">Make This New Year More Meaningful</h2><p>Create a free calendar, share the link, and let the wishes arrive one door at a time.</p><a className="mw-button mw-button--gold" href="#create-form-title">Create Your Free Calendar <span aria-hidden="true">→</span></a>
      </section>

      <QuestionsIdeasSection />

      <footer className="homepage-footer">
        <a className="brand-mark" href="#root"><span className="brand-mark__star" aria-hidden="true">✦</span><span>WishSpark</span></a>
        <p>Make Every Celebration a Little More Magical.</p>
        <div className="homepage-footer__groups">
          <div><h3>Product</h3><nav aria-label="Product"><a href="#create-form-title">Create Calendar</a><a href="#how-it-works">How It Works</a><a href="#themes">Themes</a></nav></div>
          <div><h3>Explore</h3><nav aria-label="Explore"><a href="#wish-ideas">New Year Wishes Ideas</a><a href="#faq">FAQ</a></nav></div>
        </div>
        <span>Free New Year wishes calendar for friends and family.</span>
      </footer>
        </div>
      </div>
    </div>
  </div>;
}

export const HOME_CONTENT_WORD_COUNTS = {
  introduction: "WishSpark is a free New Year wishes calendar for friends and family. Create a calendar with 12 doors, choose a celebration theme, and set the first reveal date. Then invite people with one link so they can leave a short wish behind an available door, with the option to include their name or stay anonymous. A simple link makes it easy for the group to join from wherever they celebrate. Unlike a greeting card that is read all at once, WishSpark reveals one message at a time on its scheduled day. No account or app download is needed to join, and creating a calendar is free. Use it for New Year’s Eve, the first days of January, or a festive get-together where everyone wants to send encouragement into the year ahead.".split(/\s+/).length,
  steps: howSteps.map(step => step.body.split(/\s+/).length),
  occasions: occasions.map(item => item.body.split(/\s+/).length),
  faqs: HOME_FAQS.map(item => item.answer.split(/\s+/).length),
};
