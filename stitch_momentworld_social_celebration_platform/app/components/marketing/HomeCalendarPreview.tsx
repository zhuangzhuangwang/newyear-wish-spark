const doors = Array.from({ length: 12 }, (_, index) => index + 1);

export function HomeCalendarPreview() {
  return <figure className="home-calendar-preview" aria-label="A preview of the twelve calendar doors">
    <div className="home-calendar-preview__frame">
      <div className="home-calendar-preview__heading">
        <span className="home-calendar-preview__star" aria-hidden="true">✦</span>
        <span>TWELVE DAYS OF WISHES</span>
        <span className="home-calendar-preview__star" aria-hidden="true">✦</span>
      </div>
      <ol className="home-calendar-preview__doors" aria-label="Twelve numbered doors">
        {doors.map(day => <li key={day} className="home-calendar-preview__door">
          <span className="home-calendar-preview__wood" aria-hidden="true" />
          <span className="home-calendar-preview__plank home-calendar-preview__plank--one" aria-hidden="true" />
          <span className="home-calendar-preview__plank home-calendar-preview__plank--two" aria-hidden="true" />
          <span className="home-calendar-preview__number">{String(day).padStart(2, "0")}</span>
          <span className="home-calendar-preview__handle" aria-hidden="true" />
        </li>)}
      </ol>
      <div className="home-calendar-preview__caption"><span aria-hidden="true">✧</span> A little surprise, one day at a time <span aria-hidden="true">✧</span></div>
    </div>
    <figcaption className="sr-only">A decorative preview of twelve burgundy wooden doors with gold number plates. No wishes are shown.</figcaption>
  </figure>;
}
