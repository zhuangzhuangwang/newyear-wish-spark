# WishSpark Growth Analytics

## Event model

`growth_events` stores six bounded event types: `calendar_created`, `share_clicked`, `friend_visited`, `wish_submitted`, `wish_revealed`, and `friend_create_clicked`. Business events are written by the Worker only after the corresponding calendar, guest, wish, or first reveal succeeds. Client-submitted events are limited to share clicks and the create-calendar CTA, require an authenticated owner or calendar-bound guest, and use a whitelist of `copy`, `whatsapp`, `email`, `native`, and `direct` channels.

`dedupe_key` makes retries safe. Guest visits deduplicate by Guest ID per source calendar; successful wishes deduplicate by wish ID; reveals deduplicate by door on the first successful reveal; calendar creation deduplicates by calendar ID. Client click IDs are random UUIDs and repeated request retries do not double count. Event recording is best-effort and never blocks creation, wish submission, or reveal.

Calendar attribution is stored on the newly created calendar in `referral_calendar_id`, a nullable self-reference. Attribution is accepted only when the public source ID resolves to a calendar and the request carries that source calendar's valid, unexpired Guest Cookie. Missing, malformed, nonexistent, forged, or cross-calendar referral identity is ignored; normal calendar creation still succeeds without attribution. Referrer information is not exposed by the friend calendar API.

## Metric definitions

- **Share Clicks:** accepted, deduplicated share-channel actions. This measures an action, not delivery or a message being opened.
- **Unique Friends:** distinct Guest IDs with a first verified friend visit; repeat visits by the same calendar-scoped Guest do not add another visit.
- **Wishes Received:** successful D1 wish inserts, each keyed by its unique wish ID.
- **Wishes Revealed:** first successful door reveals only, keyed by door; retries do not add another reveal.
- **Friend Create Clicks:** accepted, deduplicated CTA interactions.
- **Referred Calendars:** successfully created calendars with this source calendar's internal ID stored as referral.
- **Share → Visit:** unique friends divided by share clicks.
- **Visit → Wish:** distinct visitors who submitted a wish divided by unique friends.
- **Visit → Calendar:** referred calendars divided by unique friends.

Rates are percentages rounded to two decimal places; a zero denominator returns 0%, never `NaN` or infinity. A share-to-visit rate can exceed 100% because one invitation can be shared with several friends. Daily platform queries are in `scripts/analytics/platform-growth.sql` and deliberately return only aggregates.

## Privacy and access

The owner analytics endpoint requires the Owner Cookie and returns aggregate counters only. It never returns Guest IDs, visitor names, wish text, cookies, tokens, or IP addresses. `guest_id` is a pseudonymous internal link used for deduplication and is cleared if its guest row is deleted. The platform SQL file is for a controlled read-only operator connection; this phase does not create an admin API or dashboard.
