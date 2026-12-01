<p align="left">
  <img src="assets/images/logo.png" alt="Excellent Mind" width="112" />
</p>

# Excellent Mind: Neurofeedback Games for Children

An attention-training app for children, built with Expo / React Native for Android tablets. A child wears a BrainLink-Lite EEG headset, and the headset's attention score drives eight games: nothing moves unless the child pays attention. Every result syncs to a school web dashboard, so the lab in-charge can follow each student's brainwave progress.

| Part | Where |
| :--- | :--- |
| Tablet app (Expo SDK 58) | repository root |
| School dashboard (Node.js; on a school PC or online on Vercel) | `dashboard/` |
| Screen-by-screen map | [docs/FLOWS.md](docs/FLOWS.md) |

---

## Contents

- [Set up the school dashboard](#set-up-the-school-dashboard)
- [Add a tablet](#add-a-tablet)
- [Dashboard online (Vercel)](#dashboard-online-vercel)
- [Sync over the internet (Tailscale)](#sync-over-the-internet-tailscale)
- [The dashboard](#the-dashboard)
- [Games](#games)
- [Profile](#profile)
- [Is the data real?](#is-the-data-real)
- [Headset behaviour](#headset-behaviour)
- [For developers](#for-developers)

---

## Set up the school dashboard

Do this once, on the lab PC that stays on during sessions.

1. Install [Node.js](https://nodejs.org) 22.13 or newer.
2. Start the server:

   ```powershell
   cd dashboard
   npm start
   ```

3. The console prints the dashboard address, the **school key** and the **admin password**. They are generated on first run and kept in `dashboard/data/config.json` (not in Git). To choose your own, set the `SCHOOL_NAME`, `SCHOOL_KEY`, `ADMIN_PASSWORD` or `PORT` environment variables.
4. Let the tablets reach the PC. Run this once in an administrator PowerShell:

   ```powershell
   New-NetFirewallRule -DisplayName "Excellent Mind dashboard" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow
   ```

5. Give the PC a fixed IP address on the school Wi-Fi (a DHCP reservation in the router), so the address on the tablets never changes.
6. Optional: start it with Windows. Put a shortcut to a `.cmd` file containing `cd /d C:\path\to\excellent-mind\dashboard && npm start` in the Startup folder (`Win + R`, then `shell:startup`).

Back up `dashboard/data/` now and then: it holds every synced result.

## Add a tablet

The school starts with 4 tablets for 20 children. Each new tablet takes about 10 minutes.

1. **Install the app.** Open the latest Android build from the project's EAS Builds page on the tablet and tap **Install** (allow "Install unknown apps" for the browser when asked). From a PC with USB debugging on, `adb install -r excellent-mind.apk` also works.
2. **Pair the headset.** Switch on the BrainLink-Lite, open Android **Settings → Bluetooth** and pair **BrainLink_Lite**. Each tablet needs its own headset. Close any other headset app, because the headset talks to one app at a time.
3. **Connect to the dashboard.** In the app open **Settings → School dashboard** and enter:
   - the server address the dashboard console shows: **Tablets via Tailscale** (for example `http://100.101.5.9:4000`) if the school uses [Tailscale](#sync-over-the-internet-tailscale), otherwise **Tablets on the same Wi-Fi** (for example `http://192.168.1.82:4000`)
   - the school key
   - a tablet name that is unique and written on the tablet, for example `Lab tablet 5`

   Tap **Save & connect**.
4. **Add the children.** Tap **Sign in → Create a profile** for each child who uses this tablet: name, **Student ID**, **Class**, date of birth and a **4-digit PIN**. From then on the child taps their name on **Who is playing?** and types their PIN. A forgotten PIN is reset with **Forgot PIN?** and the child's date of birth, and **Profile → Edit details** can change it. When a child leaves, **Edit details → Remove this profile from the tablet** deletes them from that tablet (then remove them on the dashboard too).
5. **Check it.** Play one short activity. The child appears on the dashboard and the tablet shows under **Tablets**.

Tips for a growing lab:

- Give each child a home tablet, about 5 children per tablet. With 4 tablets that covers the current 20 children; add a tablet for every 5 new children.
- Always use the school's real Student ID. If a child has to use another tablet, create them there with the **same Student ID** and the dashboard merges both into one student.
- Results wait on the tablet when it is offline and sync on their own later.

## Dashboard online (Vercel)

The dashboard can also run online on [Vercel](https://vercel.com), with the results in a Postgres database (Neon). Tablets then sync over any internet connection, management opens it from anywhere, and no school PC has to stay on. It is the same dashboard: the school-PC version (SQLite) and the online version (Postgres) share the code in `dashboard/lib/`.

**Set up once**

1. In Vercel, import this GitHub repository and set **Root Directory** to `dashboard`. Every push to `main` then redeploys it.
2. In the project's **Storage** tab, create a **Neon** Postgres database and connect it to the project. This adds `DATABASE_URL`.
3. In **Settings → Environment Variables**, add:

   | Name | Value |
   | :--- | :--- |
   | `SCHOOL_NAME` | the school's name |
   | `SCHOOL_KEY` | a long random key the tablets use |
   | `ADMIN_PASSWORD` | a long password for the web dashboard |

4. Redeploy. The tables are created on the first request.
5. In **Firewall**, add a rule named `Tablet sync bypass`: if **Request Path** is any of `/api/ping`, `/api/sync` **and** header `x-school-key` exists, then **Bypass**. Publish it. Without it, Vercel's bot check can briefly block tablets after a burst of requests, because the app cannot answer a browser challenge. The dashboard still checks the school key on every request.

**On each tablet:** in **Settings → School dashboard**, set the server address to the project's address, for example `https://excellent-mind-achariya1.vercel.app`, and enter the school key.

Because the online dashboard is on the public internet, keep the school key and admin password long and private.

Because tablets only send results they have not sent before, copy the school PC's existing results across once when you switch. On the school PC:

```powershell
cd dashboard
node scripts/copy-to-online.mjs https://excellent-mind-achariya1.vercel.app <school key>
```

Then change the address on each tablet. Running the copy again is safe: results already online are skipped.

## Sync over the internet (Tailscale)

With [Tailscale](https://tailscale.com) the tablets reach the dashboard PC over any internet connection (school Wi-Fi, a SIM card or a phone hotspot), not only the school Wi-Fi. Each device gets a fixed private address, the traffic is encrypted, and the dashboard is still not on the public internet: only devices signed in to the school's Tailscale account can open it.

**Once, on the dashboard PC**

1. Create the school's Tailscale account at [tailscale.com](https://tailscale.com), signing in with a school Google or Microsoft account that the lab in-charge keeps. Use this one account on every device. Check Tailscale's pricing page for which plan fits school use.
2. Install Tailscale for Windows from [tailscale.com/download](https://tailscale.com/download) and sign in with that account.
3. Restart the dashboard (`npm start`). The console now shows a line like `Tablets via Tailscale: http://100.101.5.9:4000`. This is the address for every tablet, and it does not change.
4. In the [Tailscale admin console](https://login.tailscale.com/admin/machines), open the PC's **…** menu and choose **Disable key expiry**. Otherwise the PC is signed out after 180 days and syncing stops.
5. Set the PC to never sleep while plugged in (**Settings → System → Power**), so tablets can sync during the day.

**On each tablet**

1. Install **Tailscale** from the Play Store, sign in with the same school account and allow the VPN request.
2. Open Android **Settings → Network & internet → VPN** (the path differs a little by brand), tap the gear next to Tailscale and turn on **Always-on VPN**, so it reconnects after a restart. Leave "Block connections without VPN" off.
3. In Excellent Mind open **Settings → School dashboard**, set the server address to the Tailscale address from step 3 above and tap **Save & connect**.
4. In the admin console, choose **Disable key expiry** for this tablet too.

**Seeing the dashboard from home:** install Tailscale on a laptop or phone, sign in with the school account and open the same `http://100.x.x.x:4000` address.

If a tablet is offline, its results wait on the tablet and upload when it is back online. If Tailscale on the PC is ever switched off, tablets on the school Wi-Fi can still use the **Tablets on the same Wi-Fi** address.

## The dashboard

Open the dashboard address in a browser and sign in with the admin password. It shows only what is needed to follow each student:

- **Summary tiles:** students, active in the last 7 days, activities played, average attention change, students improving.
- **One card per student:** current attention and its change, the **time spent in each brainwave** (delta, theta, alpha, beta, gamma) across all activities, the theta/beta ratio, and an attention trend line.
- **Filters:** class, search by name or Student ID, sort by name, most improved, needs support or last active.
- **Student detail** (click a card): total time in each brainwave, the average time per activity in the first activities against the latest, time in each wave per activity, attention per activity, and the full activity history with each wave's time.

Time in a brainwave is the activity's length split by that wave's share of brain activity: a 2-minute game with 30% alpha counts as 36 seconds of alpha. The CSV export has the same values in seconds (`delta_sec` … `gamma_sec`).
- **Tablets:** each tablet that syncs and when it last did. A tablet with no students (for example a retired one) can be removed.
- **Export CSV** of every activity for the school management system.

Lower theta/beta usually goes with steadier attention, so a falling theta/beta and a rising attention line are good signs.

## Games

Training is attention based, like Excellent Brain. Every game is controlled by the headset's 0 to 100 attention score, and nothing moves on its own.

- Below the target the game stalls: the runner stops, the rocket sinks, the flowers wilt. At the target it moves, and higher attention drives it harder. Rewards only happen while attention is on target.
- During play a live **attention meter** shows the child's attention against the target line, with a short prompt telling them to pay attention or to keep going.
- Every 250 ms on target adds points times a streak multiplier. The target adapts up or down with the child.

| Game | How attention controls it |
| :--- | :--- |
| Rail Rush | Attention is the runner's speed; on target it collects coins and jumps hurdles, off target it slows and trips |
| Sky Glider | The glider's height follows attention; strong attention threads the high golden rings |
| Rocket Climb | Attention is thrust; without it the engine cuts out and the rocket sinks |
| Turbo Kart | Your speed is your attention; the rival keeps a steady pace, so overtake it |
| Hoop Shot | Attention charges the power meter (it drains without it); a full meter scores |
| Star Blaster | The laser fires only with attention; missed asteroids hit the shield |
| Reef Friends | The fish rises and swims with attention to reach bubbles and gather friends |
| Magic Garden | Attention grows the flowers; without it they wilt back |

There is also a guided 30-session journey and a video mode where the picture stays bright while attention is on target and dims as it drops.

## Profile

Name, age, class, Student ID and PIN (Edit details), sessions done, average attention, time on target, minutes played, an attention chart per activity, the child's brainwave profile (first vs latest), the progress questionnaire, and the dashboard sync status.

## Is the data real?

Settings → Headset → **Live sensor check** shows numbers measured from the Bluetooth stream every second: raw EEG samples per second (about 512 for BrainLink-Lite), attention and band-power updates per second, the poor-signal value (200 means the sensor is off the head) and the device address. There is no simulator or demo data in the app or the dashboard.

## Headset behaviour

- Sensor off the forehead: a "No signal" banner shows, and the activity clock and score pause until contact returns.
- Headset switched off: the status shows "Reconnecting…", and the app reconnects by itself when it is switched back on.

## For developers

```powershell
npm install
npx expo start --dev-client
```

- **Installable APK** (no PC needed on the tablet): `npx eas-cli build -p android --profile preview`.
- **Development build:** `npx eas-cli build -p android --profile development`, then `npx expo start --dev-client`.
- Expo Go opens the UI but has no Bluetooth, so there is no brain signal there.

| Area | Where |
| :--- | :--- |
| ThinkGear packet parser (attention, meditation, raw 512 Hz, 8 bands, signal) | `src/eeg/thinkgear.ts` |
| BrainLink-Lite over Bluetooth Classic SPP | `src/eeg/sources.ts` |
| Live signal, auto-connect, watchdog, auto-reconnect, sensor check | `src/eeg/EegProvider.tsx` |
| Scoring, streak multiplier, adaptive target, per-activity brainwave averages | `src/games/engine.ts` |
| Game scenes | `src/games/scenes/` |
| Accounts, settings, history, journey progress (stored on the tablet) | `src/store/AppStore.tsx` |
| Brainwave metrics (first vs latest) | `src/store/metrics.ts` |
| Sync to the school dashboard | `src/sync/SyncProvider.tsx` |
| Dashboard routes (shared), SQLite and Postgres storage | `dashboard/lib/` |
| Dashboard on a school PC / on Vercel | `dashboard/server.mjs`, `dashboard/api/index.js` |
| Dashboard web UI | `dashboard/public/` |
| English / Tamil / Hindi strings | `src/i18n/strings.ts` |
| Theme and brand name | `src/constants/theme.ts`, `src/constants/brand.ts` |
| Sounds and icons are generated, not downloaded | `scripts/gen-audio.js`, `scripts/gen-icons.js` |
