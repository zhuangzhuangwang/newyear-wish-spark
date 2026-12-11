-- Run against a read-only SQLite/D1 connection. These queries return aggregate counts only.

-- Daily event totals.
SELECT date(created_at) AS day,
       SUM(event_type = 'calendar_created') AS calendars_created,
       SUM(event_type = 'share_clicked') AS share_clicks,
       COUNT(DISTINCT CASE WHEN event_type = 'friend_visited' THEN guest_id END) AS unique_friends,
       SUM(event_type = 'wish_submitted') AS wishes_submitted,
       SUM(event_type = 'wish_revealed') AS wishes_revealed,
       SUM(event_type = 'friend_create_clicked') AS friend_create_clicks
FROM growth_events
GROUP BY date(created_at)
ORDER BY day DESC;

-- Referral calendars per day, attributed to the calendar that invited the creator.
SELECT date(created_at) AS day, referral_calendar_id AS source_calendar_id, COUNT(*) AS referred_calendars
FROM calendars
WHERE referral_calendar_id IS NOT NULL
GROUP BY date(created_at), referral_calendar_id
ORDER BY day DESC;

-- Share channel contribution: observed clicks and unique guest visits. A click does not prove delivery.
SELECT channel,
       SUM(event_type = 'share_clicked') AS share_clicks,
       COUNT(DISTINCT CASE WHEN event_type = 'friend_visited' THEN guest_id END) AS unique_friends
FROM growth_events
GROUP BY channel
ORDER BY share_clicks DESC;

-- Daily funnel rates using the prior step as denominator; zero denominators return zero.
WITH daily AS (
  SELECT date(created_at) AS day,
         SUM(event_type = 'share_clicked') AS share_clicks,
         COUNT(DISTINCT CASE WHEN event_type = 'friend_visited' THEN guest_id END) AS unique_friends,
         COUNT(DISTINCT CASE WHEN event_type = 'wish_submitted' THEN guest_id END) AS wish_guests
  FROM growth_events
  GROUP BY date(created_at)
)
SELECT day, share_clicks, unique_friends, wish_guests,
       CASE WHEN share_clicks = 0 THEN 0.0 ELSE ROUND(unique_friends * 100.0 / share_clicks, 2) END AS share_to_visit_pct,
       CASE WHEN unique_friends = 0 THEN 0.0 ELSE ROUND(wish_guests * 100.0 / unique_friends, 2) END AS visit_to_wish_pct
FROM daily
ORDER BY day DESC;
