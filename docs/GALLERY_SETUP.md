# Private event galleries — rollout guide

This change replaces the **temporary admin gallery** with a persistent, password-protected event workflow. It does not alter the CRM, payment, staff administration or quotation data, including the prior PDF fix.

## Rollout (staging first)

1. Back up the Supabase project. On a staging Supabase project with the existing CRM schema and owner/admin profile, run `supabase/migrations/20261226_private_galleries.sql` in the SQL editor. It creates only new gallery tables, one private storage bucket, and a restrictive storage policy scoped to that bucket. Review previously installed Storage policies, existing role permissions, and confirm the bucket is private. Verify anonymous/authenticated clients cannot list, read, insert or update gallery tables or objects directly.
2. Set server-only `SUPABASE_SERVICE_ROLE_KEY` and a random 32+ character `GALLERY_SESSION_SECRET` in Vercel. Existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` must point to the same database. Do not share/commit either server secret or prefix it with NEXT_PUBLIC. Keep the gallery session secret stable between deployments.
3. Deploy the branch to a preview environment. Confirm the CRM/admin login still works. In Galleries create a draft, save the generated password securely, upload only synthetic test images first, add albums, move a photo, verify refresh persistence and check pending upload cleanup. Publish only after the gallery is ready. Share the event link/QR separately from the password.
4. Test another browser without a cookie: draft inaccessible, password required, wrong password denied, correct password unlocks. Try a separate gallery and confirm each gallery/selection/media ID is scoped. Submit selections, reload, export shortlists with original filenames. Check that disabling downloads prevents original signed URLs and video playback; photo previews are reduced resolution and watermarked. A browser can still save or screenshot a preview. Changing the password or publish status invalidates sessions; preissued signed URLs may survive up to ten minutes (original download links up to one minute).
5. Verify mobile camera capture (iOS Safari and Android Chrome, HTTPS, permission granted/denied), multi-file upload, direct signed upload, video MIME/size checks, real storage quota, QR scan from a second device, and desktop folder sync. Run a real end-to-end test with a small consented event after synthetic tests. Approve production migration and deployment separately.

## Desktop camera sync

Use tethering software appropriate for your camera to export finished JPEGs into a dedicated folder. The included uploader watches that folder and sends settled images to the selected event. It does not control the camera directly, and it does not delete originals. Node 24 recommended. Install dependencies with `npm ci`.

In Admin > Galleries > Manage media, create a 24-hour upload key for the event (issuing a replacement revokes the previous one; the Revoke button disables new upload requests). Set these variables **locally**, not in the repository, using your preferred shell/secret store:

- `GALLERY_SITE_URL`: the HTTPS studio deployment
- `GALLERY_ID`: the event ID displayed with the upload key
- `GALLERY_UPLOAD_KEY`: the temporary upload key
- `GALLERY_WATCH_DIR`: the camera tether/export directory
- `GALLERY_ALBUM`: existing album name, defaults to Highlights
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: public project credentials (not the service role)

Run `node scripts/gallery-watch.mjs`. It waits for two identical size/mtime observations, processes JPG/PNG/WebP, generates a watermarked preview and uploads directly to the private bucket. A local per-event hash log prevents re-uploading completed files. Interrupted/incomplete files are left as pending records; remove them through the admin screen and restart the uploader to retry failed files. Pre-issued signed upload tokens may remain valid until their provider expiry. This initial uploader does not guarantee zero duplicates across multiple computers or an interrupted upload. Verify tethering and actual camera workflow on site.

## Face search — not yet activated

The camera mount race and local photo handling were repaired. Actual matching remains **off by default**, both globally and per event. No paid provider, external processing or biometric database has been activated. Independent work is complete up to a configurable adapter; it is not itself an AI model.

Before enabling, select and test an approved matching implementation, obtain appropriate consent for people in the event photos and selfies, review retention, privacy, data location, costs, and guest notice. It must support TLS and a documented no-retention/deletion process. Set server-only:

- `GALLERY_MATCHER_URL`: HTTPS service endpoint
- `GALLERY_MATCHER_TOKEN`: bearer secret
- `GALLERY_MATCHER_PRIVACY_URL`: HTTPS guest-facing privacy notice explaining data processing

The adapter sends JSON `{gallery_id, selfie, photos:[{id,url}]}` with a JPEG selfie data URI and short-lived signed watermarked previews, **only** after event enablement and guest consent. The service must return `{photo_ids: ["..."]}`. The server filters returned IDs to the event's candidates. The app does not persist the selfie or log match payloads. Matches are suggestions, not proof of identity. This simple adapter is limited to 1,000 candidate images; larger events need an indexed search backend. Test using explicitly consented images and verify provider deletion before production.

## Storage and scaling decisions

The current implementation uses an isolated private Supabase Storage bucket and signed direct upload URLs. It has no active paid service changes. The 50 MiB per-file cap is intentional for staged photo delivery; browser and desktop upload supported JPG/PNG/WebP plus browser MP4/WebM/MOV. Cloud quotas, bandwidth, retention and cost need review before uploading real events at the expected 20–50 events/month. For 10 TB+ originals, use the existing NAS for archival masters with a separate backup; this pilot does not connect to a NAS or expose its network. A secure NAS-to-gallery proxy or archive sync is separate follow-up. Avoid placing private originals in public buckets or portfolio directories.

Guest access uses a shared event password, not SMS OTP. Shortlists are named and associated with a signed browser session, not a verified customer identity. Saved shortlists are available in the same browser while the session remains valid (seven days); separate devices or expired sessions create separate submissions. Admin can export selected/favourite IDs and filenames. Admin lists currently cap at 500 galleries and 1,000 submissions per event; extend pagination/archiving and load-test before large-scale production. Media is paginated. The QR encoder supports production URLs ≤106 UTF-8 bytes. The demo remains an explicitly labelled prototype.

## Tests

- `node --test tests/gallery.test.mjs` (Node 24, built-in TypeScript stripping)
- `npm run typecheck`
- `npm run build` with staging environment variables
- Staging acceptance checklist above. Do not consider this production-ready until the full Supabase and device tests pass.
