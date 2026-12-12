import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { CalendarLivePreview } from "../components/calendar/CalendarLivePreview";
import { AppShell } from "../components/common/AppShell";
import { Button } from "../components/common/Button";
import { CalendarCreatedSuccess, type CreatedCalendarResponse } from "./CalendarCreatedSuccess";
import { HomepageEditorialContent } from "./HomepageEditorialContent";
import { CALENDAR_THEMES, isCalendarThemeId, type CalendarThemeId } from "../config/calendar-themes";
import { automaticStartDate, getCalendarPreviewDates, isValidIanaTimeZone, todayInTimeZone } from "../lib/calendar-preview";
import { api } from "../lib/api";
import { referralPublicIdFromLocation } from "../lib/growth";

interface TurnstileWidgetApi {
  render: (element: HTMLElement, options: {
    sitekey: string;
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
  }) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileWidgetApi;
  }
}

function Turnstile({ onToken, onError, resetKey }: { onToken: (token: string | null) => void; onError: (message: string) => void; resetKey: number }) {
  const container = useRef<HTMLDivElement>(null);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!siteKey) return;
    let widgetId = "";
    let cancelled = false;
    let script: HTMLScriptElement | null = null;
    const render = () => {
      if (cancelled || !container.current || !window.turnstile) return;
      setLoadFailed(false);
      widgetId = window.turnstile.render(container.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => {
          onToken(null);
          onError("Security verification expired. Please complete the check again.");
          if (widgetId) window.turnstile?.reset(widgetId);
        },
        "error-callback": () => {
          onToken(null);
          onError("Security check failed. Please try again.");
          if (widgetId) window.turnstile?.reset(widgetId);
        },
      });
    };
    const onScriptError = () => {
      setLoadFailed(true);
      onToken(null);
      onError("Security verification could not load. Retry the check.");
    };

    if (window.turnstile) render();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile="true"]');
      script = existing ?? document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      script.addEventListener("load", render, { once: true });
      script.addEventListener("error", onScriptError, { once: true });
      if (!existing) document.head.appendChild(script);
    }
    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      script?.removeEventListener("error", onScriptError);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [attempt, onError, onToken, resetKey, siteKey]);

  return <div className="turnstile-control">
    <div className="turnstile-slot" ref={container} aria-label="Security verification" />
    {loadFailed && <Button type="button" variant="outline" className="turnstile-retry" onClick={() => { setLoadFailed(false); setAttempt(value => value + 1); }}>Retry security check</Button>}
  </div>;
}

type FormField = "ownerName" | "title" | "themeId" | "startDate" | "timezone";
type FieldErrors = Partial<Record<FormField, string>>;
type CreateStatus = "idle" | "validating" | "creating" | "success" | "error";

interface CalendarDraft {
  ownerName: string;
  title: string;
  themeId: CalendarThemeId;
  startDate: string;
  timezone: string;
}

function browserTimeZone(): string {
  try {
    const value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidIanaTimeZone(value) ? value : "UTC";
  } catch {
    return "UTC";
  }
}

function validateDraft(draft: CalendarDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.ownerName.trim()) errors.ownerName = "Enter your name to personalize the calendar.";
  else if (draft.ownerName.length > 40) errors.ownerName = "Your name must be 40 characters or fewer.";
  if (!draft.title.trim()) errors.title = "Give your calendar a name.";
  else if (draft.title.length > 80) errors.title = "Calendar names can be up to 80 characters.";
  if (!isCalendarThemeId(draft.themeId)) errors.themeId = "Choose one of the available celebration themes.";
  const timezoneValid = isValidIanaTimeZone(draft.timezone);
  if (!draft.startDate) errors.startDate = "Choose the first reveal date.";
  else if (timezoneValid && draft.startDate < todayInTimeZone(draft.timezone)) errors.startDate = "Choose today or a future date.";
  else if (getCalendarPreviewDates(draft.startDate).length !== 12) errors.startDate = "Enter a valid calendar date.";
  if (!timezoneValid) errors.timezone = "Enter a valid IANA time zone, such as America/Los_Angeles.";
  return errors;
}

export function CreateCalendarPage({ initialDate }: { initialDate?: string }) {
  // A stable UTC default keeps the prerendered HTML identical during hydration.
  // After hydration, switch the untouched automatic date to the visitor's zone.
  const initialZone = "UTC";
  const [automaticDate, setAutomaticDate] = useState(true);
  const [draft, setDraft] = useState<CalendarDraft>(() => ({ ownerName: "", title: "", themeId: "midnight-gold-fireworks", startDate: initialDate ?? todayInTimeZone(initialZone), timezone: initialZone }));
  const earliestDate = useMemo(() => isValidIanaTimeZone(draft.timezone) ? todayInTimeZone(draft.timezone) : "", [draft.timezone]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({});
  const [formMessage, setFormMessage] = useState("");
  const [status, setStatus] = useState<CreateStatus>("idle");
  const [token, setToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [createdCalendar, setCreatedCalendar] = useState<{ response: CreatedCalendarResponse; themeId: CalendarThemeId; startDate: string; timezone: string } | null>(null);
  const submitLock = useRef(false);
  const fieldRefs = useRef<Partial<Record<FormField, HTMLInputElement | null>>>({});
  const turnstileEnabled = import.meta.env.VITE_TURNSTILE_ENABLED !== "false";
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const turnstileRequired = turnstileEnabled && import.meta.env.PROD && import.meta.env.VITE_APP_ENV !== "development";
  const turnstileUnavailable = turnstileRequired && !turnstileSiteKey;
  const localTurnstileTest = import.meta.env.DEV || import.meta.env.VITE_APP_ENV === "development";
  const creationUnavailable = turnstileEnabled && !localTurnstileTest && !turnstileSiteKey;
  const busy = status === "validating" || status === "creating";

  useEffect(() => {
    const timezone = browserTimeZone();
    setDraft(current => ({ ...current, timezone, startDate: automaticStartDate(timezone) }));
  }, []);

  const updateDraft = useCallback(<K extends keyof CalendarDraft>(field: K, value: CalendarDraft[K]) => {
    setDraft(current => {
      if (field === "timezone" && typeof value === "string" && isValidIanaTimeZone(value) && automaticDate) {
        return { ...current, timezone: value, startDate: automaticStartDate(value, current.startDate) };
      }
      return { ...current, [field]: value };
    });
    if (field === "startDate") setAutomaticDate(false);
    setFormMessage("");
    if (status === "error") setStatus("idle");
    if (touched[field]) {
      const nextDraft = { ...draft, [field]: value };
      if (field === "timezone" && typeof value === "string" && isValidIanaTimeZone(value) && automaticDate) {
        nextDraft.startDate = automaticStartDate(value, nextDraft.startDate);
      }
      const nextErrors = validateDraft(nextDraft);
      setErrors(current => ({ ...current, [field]: nextErrors[field], ...(field === "timezone" && automaticDate ? { startDate: nextErrors.startDate } : {}) }));
    }
  }, [automaticDate, draft, status, touched]);

  const markTouched = useCallback((field: FormField) => {
    setTouched(current => ({ ...current, [field]: true }));
    setErrors(current => ({ ...current, [field]: validateDraft(draft)[field] }));
  }, [draft]);

  const onTurnstileToken = useCallback((value: string | null) => {
    setToken(value);
    if (value) setFormMessage("");
  }, []);
  const onTurnstileError = useCallback((message: string) => setFormMessage(message), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setStatus("validating");
    setFormMessage("");
    const nextErrors = validateDraft(draft);
    setTouched({ ownerName: true, title: true, themeId: true, startDate: true, timezone: true });
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0] as FormField | undefined;
    if (firstError) {
      setStatus("error");
      setFormMessage("A couple of details need attention before we create your calendar.");
      if (firstError === "themeId") document.querySelector<HTMLInputElement>('[name="themeId"]')?.focus();
      else fieldRefs.current[firstError]?.focus();
      submitLock.current = false;
      return;
    }

    setStatus("creating");
    try {
      const created = await api<CreatedCalendarResponse>("/api/calendars", {
        method: "POST",
        body: JSON.stringify({
          ownerName: draft.ownerName,
          title: draft.title,
          themeId: draft.themeId,
          timezone: draft.timezone,
          startDate: draft.startDate,
          turnstileToken: token,
          referralPublicId: referralPublicIdFromLocation(),
        }),
      });
      setStatus("success");
      setCreatedCalendar({ response: created, themeId: draft.themeId, startDate: draft.startDate, timezone: draft.timezone });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Calendar could not be created. Please try again.";
      setFormMessage(message);
      setStatus("error");
      if (turnstileSiteKey) {
        setToken(null);
        setTurnstileResetKey(value => value + 1);
      }
    } finally {
      submitLock.current = false;
    }
  }

  function onFieldBlur(field: FormField) {
    markTouched(field);
  }

  if (createdCalendar) return <CalendarCreatedSuccess created={createdCalendar.response} themeId={createdCalendar.themeId} startDate={createdCalendar.startDate} timezone={createdCalendar.timezone} />;

  const selectedTheme = CALENDAR_THEMES.find(theme => theme.id === draft.themeId) ?? CALENDAR_THEMES[0];
  const createStyle = {
    "--create-scene": selectedTheme.pageBackground ? `url("${selectedTheme.pageBackground}")` : "none",
    "--create-theme-bg": selectedTheme.background,
  } as CSSProperties;
  const decorationAnchors = [[5, 14], [94, 13], [3, 48], [96, 47], [8, 82], [90, 84], [43, 9], [62, 91]] as const;

  return <AppShell compact hideFooter><main className="homepage-main">
    <section className="create-experience" data-theme={draft.themeId} style={createStyle} aria-labelledby="homepage-title">
    <div className="create-experience__decorations" aria-hidden="true">{selectedTheme.ornaments?.map((ornament, index) => {
      const [x, y] = decorationAnchors[index % decorationAnchors.length]!;
      const size = 22 + (index % 3) * 10;
      return <img key={ornament} src={ornament} alt="" loading="lazy" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, opacity: index % 2 ? 0.14 : 0.2 } as CSSProperties} />;
    })}</div>
    <div className="create-experience__heading">
      <p className="mw-eyebrow">MAKE A LITTLE ROOM FOR MAGIC</p>
      <h1 id="homepage-title">A Free Online New Year Wishes Calendar</h1>
      <p>Create your own 12-door New Year calendar, invite the people you love, and reveal heartfelt wishes together.</p>
    </div>
    <div className="create-experience__layout">
      <section className="create-form-panel" aria-labelledby="create-form-title">
        <div className="create-form-panel__intro"><span className="create-form-panel__step">01</span><div><h2 id="create-form-title">Set the scene</h2><p>A few details make this celebration yours.</p></div></div>
        <form className="mw-form create-form" onSubmit={event => { void submit(event); }} noValidate aria-busy={busy} data-create-state={status}>
          <div className="create-field">
            <label htmlFor="calendar-name">Calendar Name</label>
            <input id="calendar-name" ref={node => { fieldRefs.current.title = node; }} name="title" value={draft.title} maxLength={80} placeholder="A year of little surprises" aria-invalid={!!errors.title} aria-describedby={errors.title ? "calendar-name-error calendar-name-count" : "calendar-name-count"} onChange={event => updateDraft("title", event.currentTarget.value)} onBlur={() => onFieldBlur("title")} />
            <div className="create-field__meta"><span id="calendar-name-count">Give your calendar a name to remember</span><span>{draft.title.length}/80</span></div>
            {errors.title && <p className="mw-error" id="calendar-name-error" role="alert">{errors.title}</p>}
          </div>

          <div className="create-field">
            <label htmlFor="owner-name">Your Name</label>
            <input id="owner-name" ref={node => { fieldRefs.current.ownerName = node; }} name="ownerName" value={draft.ownerName} maxLength={40} autoComplete="name" placeholder="What should we call you?" aria-invalid={!!errors.ownerName} aria-describedby={errors.ownerName ? "owner-name-error owner-name-count" : "owner-name-count"} onChange={event => updateDraft("ownerName", event.currentTarget.value)} onBlur={() => onFieldBlur("ownerName")} />
            <div className="create-field__meta"><span id="owner-name-count">A name your friends will recognize</span><span>{draft.ownerName.length}/40</span></div>
            {errors.ownerName && <p className="mw-error" id="owner-name-error" role="alert">{errors.ownerName}</p>}
          </div>

          <fieldset className="theme-picker" aria-describedby={errors.themeId ? "theme-error" : "theme-hint"}>
            <legend>Celebration Theme</legend>
            <p className="theme-picker__hint" id="theme-hint">Choose the look that feels like your celebration.</p>
            <div className="theme-picker__options" role="radiogroup" aria-label="Celebration theme">
              {CALENDAR_THEMES.map(theme => <label className={`theme-option${draft.themeId === theme.id ? " theme-option--selected" : ""}`} key={theme.id} htmlFor={`theme-${theme.id}`}>
                <input id={`theme-${theme.id}`} type="radio" name="themeId" value={theme.id} checked={draft.themeId === theme.id} aria-checked={draft.themeId === theme.id} onChange={() => updateDraft("themeId", theme.id)} onBlur={() => onFieldBlur("themeId")} />
                <span className={`theme-option__thumbnail theme-option__thumbnail--${theme.id}`} style={{ "--theme-thumb-door": theme.doorColor, "--theme-thumb-accent": theme.accentColor } as CSSProperties} aria-hidden="true"><img src={theme.sceneImages?.[0] ?? theme.doorImage} alt="" loading="lazy" /></span>
                <span className="theme-option__copy"><strong>{theme.name}</strong><span>{theme.description}</span></span>
                <span className="theme-option__check" aria-hidden="true">✓</span>
              </label>)}
            </div>
            {errors.themeId && <p className="mw-error" id="theme-error" role="alert">{errors.themeId}</p>}
          </fieldset>

          <div className="create-form__date-zone">
            <div className="create-field">
              <label htmlFor="first-reveal-date">First Reveal Date</label>
              <input id="first-reveal-date" ref={node => { fieldRefs.current.startDate = node; }} type="date" name="startDate" value={draft.startDate} min={earliestDate} aria-invalid={!!errors.startDate} aria-describedby={errors.startDate ? "reveal-date-error" : "reveal-date-hint"} onChange={event => updateDraft("startDate", event.currentTarget.value)} onBlur={() => onFieldBlur("startDate")} />
              <span className="create-field__hint" id="reveal-date-hint">Twelve doors follow on consecutive calendar days.</span>
              {errors.startDate && <p className="mw-error" id="reveal-date-error" role="alert">{errors.startDate}</p>}
            </div>
            <div className="create-field">
              <label htmlFor="calendar-timezone">Calendar Time Zone</label>
              <input id="calendar-timezone" ref={node => { fieldRefs.current.timezone = node; }} name="timezone" value={draft.timezone} maxLength={64} autoComplete="off" list="timezones" placeholder="America/Los_Angeles" aria-invalid={!!errors.timezone} aria-describedby={errors.timezone ? "timezone-error timezone-hint" : "timezone-hint"} onChange={event => updateDraft("timezone", event.currentTarget.value)} onBlur={() => onFieldBlur("timezone")} />
              <datalist id="timezones"><option value="UTC" /><option value="America/Los_Angeles" /><option value="America/New_York" /><option value="Europe/London" /><option value="Asia/Shanghai" /><option value="Asia/Tokyo" /></datalist>
              <span className="create-field__hint" id="timezone-hint">Must be a valid IANA time zone.</span>
              {errors.timezone && <p className="mw-error" id="timezone-error" role="alert">{errors.timezone}</p>}
            </div>
          </div>

          <div className="create-form__security"><span className="create-form__security-mark" aria-hidden="true">✦</span>{turnstileEnabled && turnstileSiteKey ? <Turnstile onToken={onTurnstileToken} onError={onTurnstileError} resetKey={turnstileResetKey} /> : localTurnstileTest && turnstileEnabled ? <p className="turnstile-note" role="note">Local development uses the Worker’s local Turnstile test path.</p> : null}</div>
          {creationUnavailable && <p className="mw-error" role="alert">Calendar creation is temporarily unavailable. Please try again later.</p>}
          {formMessage && <p className="mw-error create-form__message" role="alert">{formMessage}</p>}
          <Button type="submit" disabled={busy || turnstileUnavailable || creationUnavailable || (turnstileEnabled && !!turnstileSiteKey && !token)}>{status === "validating" ? "Checking your details…" : status === "creating" ? "Creating your calendar…" : status === "error" ? "Try again" : "Create My Calendar"}<span aria-hidden="true">→</span></Button>
          <p className="create-form__privacy"><span aria-hidden="true">♧</span> Your calendar is yours to manage. Owner access stays private to this browser.</p>
        </form>
      </section>

      <CalendarLivePreview title={draft.title} themeId={draft.themeId} startDate={draft.startDate} timezone={draft.timezone} />
    </div>
    </section>
    <HomepageEditorialContent />
  </main></AppShell>;
}
