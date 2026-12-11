import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Button } from "../common/Button";

type Channel = "copy" | "whatsapp" | "email" | "native" | "direct";
interface CalendarAnalytics {
  metrics: { shareClicks: number; uniqueFriends: number; wishesReceived: number; wishesRevealed: number; friendCreateClicks: number; referredCalendars: number };
  channels: Record<Channel, { shareClicks: number; uniqueFriends: number }>;
  conversions: { shareToVisit: number; visitToWish: number; visitToCalendar: number };
}

const labels: Record<Channel, string> = { whatsapp: "WhatsApp", copy: "Copy link", email: "Email", native: "Native share", direct: "Direct" };

export function CalendarAnalyticsPanel({ publicId }: { publicId: string }) {
  const [data, setData] = useState<CalendarAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setData(await api<CalendarAnalytics>(`/api/calendars/${publicId}/analytics`)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Growth insights could not be loaded."); }
    finally { setLoading(false); }
  }, [publicId]);

  useEffect(() => { void refresh(); }, [refresh]);
  const metrics = data?.metrics;
  const empty = metrics && Object.values(metrics).every(value => value === 0);
  const cards: Array<[string, number]> = metrics ? [
    ["Share clicks", metrics.shareClicks], ["Unique friends", metrics.uniqueFriends],
    ["Wishes received", metrics.wishesReceived], ["Wishes revealed", metrics.wishesRevealed],
    ["Create clicks", metrics.friendCreateClicks], ["Referred calendars", metrics.referredCalendars],
  ] : [];

  return <section className="calendar-analytics" aria-labelledby="calendar-analytics-title" aria-busy={loading}>
    <div className="calendar-analytics__heading"><div><p className="mw-eyebrow">THE MAGIC IN MOTION</p><h2 id="calendar-analytics-title">Growth insights</h2><p>Aggregated activity only. No guest names or wish text.</p></div><Button type="button" variant="outline" onClick={() => { void refresh(); }} disabled={loading} aria-label="Refresh growth insights">{loading ? "Loading…" : "↻ Refresh"}</Button></div>
    {error && <div className="calendar-analytics__state" role="alert"><p>{error}</p><Button type="button" variant="outline" onClick={() => { void refresh(); }} disabled={loading}>Try again</Button></div>}
    {loading && !data && <p className="calendar-analytics__state" role="status">Gathering your calendar insights…</p>}
    {!loading && !error && empty && <p className="calendar-analytics__state">Your first invitation and visits will appear here once friends start interacting.</p>}
    {data && <>
      <dl className="calendar-analytics__metrics">{cards.map(([label, value]) => <div className="calendar-analytics__metric" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="calendar-analytics__details">
        <section aria-labelledby="calendar-channel-title"><h3 id="calendar-channel-title">Share channels</h3><ul>{(Object.keys(labels) as Channel[]).map(channel => <li key={channel}><span>{labels[channel]}</span><span>{data.channels[channel].shareClicks} clicks · {data.channels[channel].uniqueFriends} friends</span></li>)}</ul></section>
        <section aria-labelledby="calendar-conversion-title"><h3 id="calendar-conversion-title">Conversion</h3><ul><li><span>Share → visit</span><strong>{data.conversions.shareToVisit}%</strong></li><li><span>Visit → wish</span><strong>{data.conversions.visitToWish}%</strong></li><li><span>Visit → calendar</span><strong>{data.conversions.visitToCalendar}%</strong></li></ul><p>Each rate uses the prior step as its denominator; zero denominators show 0%.</p></section>
      </div>
    </>}
  </section>;
}
