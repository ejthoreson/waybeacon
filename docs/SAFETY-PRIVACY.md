# Safety, privacy and crisis rules

Read this before designing or changing any frontend state, network request, resource schema, or crisis flow. These mandates protect youth whose devices may be monitored, shared, or seized.

## Zero-knowledge architecture

- **No accounts, auth, or user DB:** Never add user registration, logins, OAuth, email/phone capture fields, remote databases (PostgreSQL, MongoDB, DynamoDB), or BaaS/auth SDKs (Supabase, Firebase, Auth0, Cognito). Enforced by `tools/check_repo.py`.
- **No surveillance or telemetry:** Never add analytics, ad scripts, tracking pixels, session replay, or cloud error trackers (Google Analytics, GTM, PostHog, Mixpanel, Sentry, Hotjar, Segment). Enforced by `tools/check_repo.py`.
- **Client-only state:** Saved triage choices, Transition Packet checkboxes, accessibility preferences, and notes live exclusively in browser `localStorage`.
- **Zero-cost static runtime:** The app is a static single-page PWA reading pre-compiled state JSON shards from an edge CDN (Cloudflare Pages / Vercel free tier, $0/month). No runtime backend API calls or geolocation uploads.

## Clear My Info & Quick Exit

A 1-click **Quick Exit / Clear My Info** control stays mounted in the persistent top Accessibility Bar on every viewport:

1. Clears `localStorage` and `sessionStorage`.
2. Clears user-state caches from the Cache Storage / service worker where applicable without hanging offline.
3. Redirects immediately to `https://weather.gov` using `window.location.replace("https://weather.gov")` (replacing the current history entry).
4. Keyboard escape shortcut (e.g., triple-tap `Escape` or dedicated accessible button) may trigger the same flow without interfering with screen readers or form inputs.

> **Honest safety disclosure (required in UI/help copy):** Quick Exit wipes app data on this device and replaces the current browser entry, **not** prior browser history tabs, device-level spyware, or Wi-Fi/router/carrier logs. Never imply total invisibility.

## Verified resources only (no unvetted host boards)

To prevent human trafficking and predatory targeting, WayBeacon **never** builds, embeds, or links community forums, couch-surfing boards, informal host lists, or roommate finders. Every resource node must belong to one of four verified organization types:

1. Federal Open Data Registries (`federal`: HRSA, HUD, SAMHSA, ACL).
2. State and County Child Welfare, Independent Living, and Public Health Agencies (`state_agency`).
3. Federally Qualified Health Centers and Certified Community Behavioral Health Clinics (`fqhc`).
4. Registered 501(c)(3) nonprofits with verified physical or official hotline infrastructure (`nonprofit`).

## Confidential shelter address protection

Many youth and domestic-violence shelters intentionally withhold street addresses for resident safety.

- Never scrape, infer, or publish a confidential shelter's street address.
- `ResourceNode` must support confidential-location records (e.g., `address_confidential: true`, displaying city/ZIP and official intake hotline rather than a street address, using a ZIP/city centroid only for coarse regional proximity).

## Crisis & trafficking routing

Client-side triage passively checks for indicators of immediate physical danger, coercion, confiscated documents, or confinement and surfaces immediate crisis routing first.

Dockable crisis banner (always reachable, every number using a `tel:` URI for 1-tap mobile dialing):
- **National Human Trafficking Hotline:** Call `tel:18883737888` (`1-888-373-7888`) | Text `HELP` or `INFO` to `233733`
- **Suicide & Crisis Lifeline:** Call or Text `tel:988` (`988`)
- **National Runaway Safeline:** Call `tel:18007862929` (`1-800-786-2929`)
- **Emergency:** Call `tel:911` (`911`) if in immediate physical danger.

## Offline freshness & fallback safety

Because static weekly shards cannot reflect live shelter bed availability or sudden pantry closures:
- Every resource card must display `tel:` dialing prominently and note that hours/availability should be confirmed by phone when possible.
- Rural or sparse results always include pre-filtered deep-link fallbacks (`211.org`, `findhelp.org`, `feedingamerica.org`) plus a reminder that dialing `211` or `988` works on cellular phones without a data plan.
