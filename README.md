# Fast Thirteen

A focused fasting tracker built around one simple daily goal: fast for at
least 13 hours.

Fast Thirteen includes a dependency-free web app plus native SwiftUI clients
for iPhone, Mac, and Apple Watch. Every client can start and end a fast, keep an
offline copy, and securely share the same history through Cloudflare.

## Try The Live UI

Experience the current Fast Thirteen UI on GitHub Pages:
[Launch the live sample](https://disbitski.github.io/fast-thirteen/).

The live version uses sample fasting data so you can explore the tracker, the
analytics dashboard, the 7/30/90/1Y trend controls, and the theme picker
without running anything locally.

| Light | Black/Cyan | SpaceX |
| --- | --- | --- |
| ![Fast Thirteen light theme](docs/assets/fast-thirteen-light.png) | ![Fast Thirteen black and cyan theme](docs/assets/fast-thirteen-cyan.png) | ![Fast Thirteen SpaceX theme](docs/assets/fast-thirteen-spacex.png) |

## Native App Preview

The Apple apps use platform-native navigation, dashboards, Keychain-backed
sync setup, and device-specific theme preferences. Choose System, Cyan,
Purple, SpaceX, or Light from Settings on every device.

### macOS Dashboard

![Fast Thirteen native macOS dashboard in the SpaceX theme](docs/assets/fast-thirteen-mac.png)

| iPhone | Apple Watch |
| --- | --- |
| <img src="docs/assets/fast-thirteen-iphone.png" alt="Fast Thirteen native iPhone tracker in the Purple theme" width="360"> | <img src="docs/assets/fast-thirteen-watch.png" alt="Fast Thirteen standalone Apple Watch tracker in the Cyan theme" width="240"> |

The iPhone and Mac apps separate Tracker, Dashboard, History, and Settings into
native top-level destinations. The standalone Watch app uses watchOS vertical
pages for Fast, Dashboard, and Settings, and talks directly to Cloudflare.

## Why I Built This

I have been practicing daily fasting for more than 10 years. For me, fasting
is part of a larger philosophy around daily habits: strong body, strong mind,
disciplined soul.

Fast Thirteen started as a simple personal tool to help me stay consistent
with a 13-hour daily fasting rhythm. I wanted something clean, focused, and
motivating. No noise, no shame, no complicated setup. Just start the fast, end
the fast, and watch the habit compound over time.

I am building this in public because I want to give it to others for free and
help people make progress with their own fasting journey.

You can follow more of my training, discipline, and daily habit work on
Instagram: [@thedavedev](https://www.instagram.com/thedavedev/).

## Features

- Start and end a fast with one button
- Live elapsed-time display
- Clear active-state styling and a live running-fast history row
- 13-hour target progress
- Completed-fast count, total hours, and current streak
- Separate analytics dashboard with weekly charts and fasting insights
- Recent-session history
- Completed-session details with timestamp correction and confirmed deletion
- Browser-local persistence, with a focused Settings page for backups and data location
- Choose this device or private Cloudflare sync for history on every device
- Guest mode and local data sync status foundations
- Optional Google sign-in scaffold that stays disabled without Supabase config
- Persistent light, black/cyan, black/purple, SpaceX, and Ferrari themes
- Fasting goals from 1 to 48 hours in 30-minute steps, captured per session
- Versioned local data with migration from the original storage format
- JSON backup export and restore
- Native SwiftUI apps for iPhone, macOS, and standalone Apple Watch

## Web App Guide

- [Screen layout](#tracker-screen-layout)
- [Themes and keyboard controls](#choose-a-web-theme)
- [Fasting targets](#change-your-fasting-target)
- [Recent history](#recent-web-history)
- [Day streaks](#how-the-day-streak-works)
- [Correcting a fast](#forgot-to-end-a-fast)
- [Deleting an accidental fast](#delete-an-accidental-fast)

## Run Locally

Use Node.js 20 or newer and run these commands from the repository root.

```sh
npm start
```

Open [http://localhost:4173](http://localhost:4173).

The local server disables browser caching so the current app code is always
used after a reload.

Run all tests:

```sh
npm test
```

To check only the fasting logic while working on a small change:

```sh
node --test test/fasting.test.js
```

To check theme selection and preference storage:

```sh
node --test test/theme.test.js
```

## Vercel Web Access

The Vercel build publishes only the browser pages, CSS, configuration, and
client JavaScript as static files. It does not deploy the local file server or
fasting data.
Run `npm run build:vercel` to inspect the allowlisted `dist/` output.

Before deploying, configure these environment variables on the Vercel project:

- `FAST_THIRTEEN_ACCESS_PASSWORD`: the browser access password, set in Vercel
  settings rather than committed to Git.
- `FAST_THIRTEEN_ACCESS_SESSION_SECRET`: a random value of at least 32 characters
  used to sign seven-day, secure, HTTP-only access cookies.
- `FAST_THIRTEEN_ALLOWED_IPS`: optional comma-separated **public egress** IPv4
  addresses or IPv4 CIDR ranges. Exact IPv6 addresses are also accepted.

After saving or changing these Production variables, redeploy the Production
site so the new deployment receives their values.

The site returns a configuration error when either access secret is missing.
Requests from a listed public IP pass through; other browser visitors see a
password form. Vercel cannot see private LAN or VPN tunnel addresses. A VPN
matches only when its public exit IP is listed and the device routes web traffic
through that exit. A short access password is only a convenience gate; the
existing private Cloudflare sync key remains required to read or change data.

On `fast13.vercel.app` or `fast13.thedavedev.com`, the browser uses the
same-origin `/v1/data` relay. The relay passes the existing private sync key
to the fixed Cloudflare API endpoint and
returns its response without storing a copy. The Worker, its CORS allowlist,
and D1 data stay unchanged. The native apps currently sync directly with the
Cloudflare API and need no Vercel password.

Browser storage is scoped to each website origin. On first use of the Vercel
site, enter the existing private sync key in Settings to load the shared
Cloudflare history. If the old browser has local-only fasts that have never
synced, export a backup there and import it on the new site before relying on
the new browser copy.

## Tracker Screen Layout

The web Tracker adapts to the available browser width. On narrower screens,
the description sits above a centered timer card and start/end button. On
wider screens, the timer card sits beside the description. The layout adjusts
as you fold, unfold, or rotate your phone; your current fast keeps running.

## Choose A Web Theme

Use the circular color swatches at the top of the web app to choose Light,
Cyan, Purple, SpaceX, or the red-and-black Ferrari theme. The picker is
available on Tracker, Dashboard, and Settings.

With a keyboard, use **Tab** to focus a color swatch, then press **Enter** or
**Space** to select it.

Your choice applies across all three pages and saves automatically in this
browser. Each browser and site address keeps its own preference, so you can
use different themes on different devices.

If browser storage is blocked or full, the picker still changes the current
page. The selection may revert when you reload or open another page.

If you enable reduced motion in your device or browser, the Tracker disables
hover movement and the pulsing live indicator, and removes transitions on the
timer controls and main button.

## Change Your Fasting Target

In the web app, open **Settings** and change **Fasting target**. Choose from
1 to 48 hours in half-hour steps, such as `13.5` for 13 hours and 30 minutes.
The setting saves automatically.

Values between half-hour steps round to the nearest step. Halfway values
round up, so `14.25` becomes `14.5` hours.

The new target applies when you start your next fast. An active fast and past
sessions keep the target they started with, so changing this setting does not
change whether those sessions reached their goal.

Reaching the target does not automatically end your fast. The timer keeps
running until you choose **End current fast**. End it when you actually finish
fasting so the recorded duration reflects your session.

## Recent Web History

The Tracker shows up to 10 completed fasts from the past 7 days. A running
fast appears above them and does not count toward that limit.

Completed-fast durations use `hours:minutes`: `13:30` means 13 hours and
30 minutes. The running fast also includes seconds (`hours:minutes:seconds`).
Elapsed hours continue past 24 rather than resetting each day.

**Goal reached** and **Ended before goal** compare the duration with that fast's
saved target. Choose **Edit** beside a completed fast to see its target.

Older fasts stay saved when they leave this list; the history limit only
controls what appears on the Tracker.

## How The Day Streak Works

The Tracker counts consecutive local calendar days with at least one ended
fast that reached its own saved goal. A fast counts on the day it ended;
multiple qualifying fasts on the same day count as one streak day. A running
fast does not count until you end it, even if its goal is already reached.

A new month or year does not reset an uninterrupted streak.

Your streak stays visible if your latest qualifying day was yesterday, giving
you today to continue it. If neither today nor yesterday has a qualifying
fast, the streak is zero.

Corrections and deletions recalculate the streak. Shortening a fast below its
saved goal, moving its end date, or deleting the only qualifying fast on a day
can break the streak. Correcting a fast to reach its goal can restore a day.

## Forgot To End A Fast?

You can correct the recorded time in the web app:

1. If the timer is still running, choose **End current fast** first.
2. In **Fasts from the past 7 days**, choose **Edit** beside that fast.
3. Set **Ended** to when you actually finished. Check both the date and time,
   especially for an overnight fast. You can also correct **Started** here.
4. Choose **Save correction** to save the corrected session.

The **Saved duration** summary shows the fast before your edits. Save the
correction to update the duration and goal result in history.

Choose **Cancel** or press **Escape** to close the editor and discard unsaved
corrections.

The correction fields show times to the minute. A time you leave unchanged
keeps its saved seconds and milliseconds, so saving without edits does not
round the duration. A time you change is saved at the selected minute, with
seconds set to zero.

Changing **Ended** can move a fast within the recent-history list. If its new
end date is outside the past 7 days, it leaves that list but stays saved.

Both timestamps are required. **Ended** must be after **Started** and cannot
be in the future. If a correction is rejected, your saved fast stays unchanged.
Check the error message, fix the dates or times, and choose **Save correction** again.

The web app displays dates and times in your device's local time. Fasting
duration uses elapsed time: when clocks move forward or back by one hour,
a fast spanning that change can be an hour shorter or longer than the
difference between the displayed clock times.

### Delete An Accidental Fast

In recent history, choose **Edit** beside the completed fast, then
**Delete fast** and **Confirm delete**.
Before confirming deletion, choose **Cancel** or press **Escape** to keep the fast.

## Local Data

Fast Thirteen stores active and completed fasts on the current device and can
sync the same versioned history through a private Cloudflare Worker and D1
database. Closing the tab or restarting the app does not remove the offline
copy.

The local data format is sync-ready: sessions carry `updatedAt` and `deletedAt`
fields, backups include guest profile metadata, and sync status is tracked even
while the app remains local-only.

The Cloudflare data source works away from home and keeps the web, iPhone, Mac,
and Apple Watch clients on the same history. The previous Mac Tower file stays
available as a migration backup.

Use **Export data** periodically to create a JSON backup. Browser storage can
still be lost if site data is manually cleared or the browser profile is
removed.

Cloudflare architecture and deployment notes live in
[`docs/cloudflare-sync.md`](docs/cloudflare-sync.md). The private sync key is a
Worker secret and is never committed to Git.

## Apple Apps

The SwiftUI app project is in [`apple/`](apple/). It includes dedicated iPhone,
Mac, and standalone Apple Watch targets that default to private Cloudflare sync
through `https://fast-api.thedavedev.com`. Each app keeps an offline local
copy, stores the private sync key in Keychain, offers native tracker and
dashboard screens, and lets you switch data location and color theme in
Settings.

Generate and open the Xcode project with:

```sh
cd apple
xcodegen generate
open FastThirteen.xcodeproj
```

For the current Apple Health limitation and why Fast Thirteen does not write
fasts as unrelated health samples, see [`docs/apple-health.md`](docs/apple-health.md).

## Supabase Foundation

Schema and row-level-security planning lives in
[`docs/supabase-foundation.md`](docs/supabase-foundation.md). The committed
`.env.example` contains placeholders only; real OAuth secrets, service-role
keys, and Apple signing material must stay outside Git.

The local server exposes `/config.js` with browser-publishable Supabase values:
the project URL, publishable key, provider-readiness flag, and redirect-origin
allowlist. If the project URL or key is missing, authentication is disabled and
local-only tracking continues to work.

When both values exist, the app loads one exact-version Supabase browser SDK
for Google auth and read-only validation. Missing config or a failed SDK/network
request leaves Guest mode and Local data fully operational; no cloud write gate
is enabled by this bootstrap.

Google sign-in additionally requires a default-off public provider flag and an
exact redirect-origin allowlist. The profile area shows SDK, provider, redirect,
callback, and sign-in readiness independently before OAuth can start.

Google OAuth setup readiness lives in
[`docs/google-oauth-readiness.md`](docs/google-oauth-readiness.md). It documents
the Supabase and Google Cloud steps without committing credentials.

Guest migration dry-run planning lives in
[`docs/guest-migration-dry-run.md`](docs/guest-migration-dry-run.md). It
describes how local history will be validated, backed up, deduplicated, and
previewed before any future cloud writes happen.

Cross-device sync readiness lives in
[`docs/cross-device-sync-readiness.md`](docs/cross-device-sync-readiness.md).
It documents the current local-safe sync pipeline, the gated write/finalization
steps, and the manual checks to run before any real Supabase mutations are
enabled.

## Roadmap

- Reminders and target-reached notifications
- Personal analytics dashboard with weekly and monthly fasting trends
- Authentication and cloud synchronization
- Widgets, complications, and target-reached notifications

## Health Note

Fast Thirteen is a personal tracking tool, not medical advice. Fasting is not
appropriate for everyone; consult a qualified healthcare professional when
needed.
