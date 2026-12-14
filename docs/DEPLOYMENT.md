# Launching WayBeacon on a `.org` Domain ($0/month Hosting)

This guide walks step-by-step through publishing WayBeacon on **Cloudflare Pages** (free unlimited bandwidth, nonprofit/public-good friendly, zero forced tracking) with a `.org` domain and a free **`updates@waybeacon.org`** inbox.

> **Cost summary:** Hosting + HTTPS + weekly data updates + `.org` email forwarding = **$0.00/month**. The only optional cost is registering a `.org` domain (~$10/year at Cloudflare Registrar).

---

## 1. Create a GitHub repository and push `main`

1. Create a free account at `https://github.com` and create a new **public** repository (e.g., `waybeacon`).
   - Public repositories receive unlimited free GitHub Actions minutes for the weekly Sunday shard refresh (`.github/workflows/update_data.yml`).
2. From your local repository root (once you have reviewed and merged your feature branches into `main`):

   ```bash
   git remote add origin https://github.com/<your-username>/waybeacon.git
   git push -u origin main
   ```

3. In your GitHub repo, open **Settings → Actions → General → Workflow permissions** and make sure **Read and write permissions** is enabled so the weekly Sunday job can commit refreshed shards back to `main`.

---

## 2. Deploy the static site on Cloudflare ($0/month)

1. Sign up for a free account at `https://dash.cloudflare.com`.
2. In the left sidebar, go to **Workers & Pages → Create → From Git repository** and connect your `waybeacon` repository.
3. Enter these exact build settings (matching the root `wrangler.jsonc` static-assets config):
   - **Project name:** `waybeacon`
   - **Build command:** `npm --prefix waybeacon-client ci && npm --prefix waybeacon-client run build`
   - **Deploy command:** `npx wrangler deploy` *(default)*
   - *(Optional)* Under **Build variables**, add `NODE_VERSION` = `22`
4. Click **Deploy** (or **Save and Deploy**).
   - Cloudflare builds the offline PWA into `waybeacon-client/dist/`, serves it as 100% static assets with unlimited free static asset requests, automatically applies `waybeacon-client/public/_headers` (`Content-Security-Policy`, `Referrer-Policy: no-referrer`, `Permissions-Policy`), and re-deploys automatically whenever the weekly GitHub Action updates state shards.
   - Keep **Web Analytics / Observability** turned **OFF** so zero visitor tracking scripts are ever injected.

---

## 3. Connect your `.org` domain (~$10/year, no 501(c)(3) required first)

1. In Cloudflare Dashboard, go to **Domain Registration → Register Domains** and search for `waybeacon.org` (or your preferred `.org` name). Cloudflare sells `.org` domains at wholesale cost (~$10/year, zero renewal markup).
2. Open your Cloudflare Pages project → **Custom domains → Set up a custom domain** → enter `waybeacon.org` (and optionally `www.waybeacon.org`).
3. Cloudflare configures DNS and free HTTPS automatically within a few minutes.

---

## 4. Set up free `updates@waybeacon.org` email forwarding ($0/month)

WayBeacon's footer links to `updates@waybeacon.org` so caseworkers, nonprofits, and users can report broken phone numbers or closed clinics.

1. In Cloudflare Dashboard, select your `waybeacon.org` domain → **Email → Email Routing → Enable Email Routing**.
2. Add your personal inbox (e.g., Gmail or Proton Mail) as a **Destination address** and click the verification link Cloudflare emails you.
3. Create a **Custom address**:
   - **Custom address:** `updates@waybeacon.org`
   - **Action:** Send to an email → select your verified personal inbox.
4. *(Optional)* Add a second alias like `hello@waybeacon.org` for partner organizations.

---

## 5. Optional outreach & nonprofit governance notes

- **501(c)(3) / fiscal sponsorship:** You do **not** need 501(c)(3) status to buy a `.org` domain or run WayBeacon for free. If you later want to accept tax-deductible donations or apply for grants, consider fiscal sponsorship (e.g., Hack Club HCB or Open Collective) before filing standalone IRS Form 1023 paperwork.
- **Public social media (e.g., Facebook):** Keep any Facebook page strictly separate from the WayBeacon youth app (never embed Facebook widgets or link Facebook inside `waybeacon-client/`), disable public visitor posts so youth cannot accidentally post housing requests where scammers operate, and pin a notice directing anyone needing help to `waybeacon.org`, **211**, or **988**.
