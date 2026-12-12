# WishSpark community comment moderation

The Questions & Ideas section is public and does not have an administrator login. Review reports and comment text in the appropriate D1 environment using an authorized Cloudflare account. Do not paste comment bodies into logs or public issue trackers.

Inspect recent reports without exposing reporter hashes in copied output:

```sql
SELECT r.id AS report_id, r.comment_id, r.reason, r.created_at,
       c.display_name, c.body, c.status
FROM community_comment_reports AS r
JOIN community_comments AS c ON c.id = r.comment_id
ORDER BY r.created_at DESC
LIMIT 100;
```

Hide a comment after human review:

```sql
UPDATE community_comments
SET status = 'hidden'
WHERE id = 'COMMENT_ID';
```

Hidden comments are omitted from the public API. Replies under a hidden root comment are omitted with it. A hidden root comment cannot receive new replies or reports. Reports do not automatically hide content.

Run moderation queries only against the intended environment. Local review uses `wrangler d1 execute momentworld --local`; production requires the explicit `--remote --env production` flags and must follow the production runbook. No raw IP address is stored; reporter hashes are HMAC-derived using the Worker session secret.
