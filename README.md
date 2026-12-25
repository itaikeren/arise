# Arise

A personal daily-quest tracker for iPhone, inspired by the "System" quests in Solo Leveling.
Add quests (count, time or check), set them daily or weekly, log progress through the day,
and look back at past days in History.

It's an installable web app (PWA). Data is stored only on the device, in IndexedDB.
Settings → Export/Import makes a JSON backup.

## Run it

```sh
pnpm install
pnpm dev          # local dev server
pnpm dev --host   # also reachable from your phone on the same Wi-Fi
pnpm build        # typecheck + production build into dist/
pnpm preview      # serve the production build
pnpm typecheck
pnpm lint
```

## Put it on an iPhone

Live at **https://arise.itai.sh** (Vercel, deployed on every push to `main`).
Open it in Safari → Share → Add to Home Screen. On a desktop browser the deployed site
shows a QR code instead; local and LAN hosts always open the app.

## How it works

- `src/lib/store.ts`: quests, log entries and the running timer, saved to IndexedDB.
  Every update is a timestamped entry; nothing is reset or deleted at midnight.
- `src/lib/progress.ts`: sums entries per day (or per Sunday-to-Saturday week), works out what's
  cleared, and calculates streaks. A day counts toward the streak when every daily quest is cleared.
- `src/screens/`: Today, quest detail (log), new/edit quest, History.
- Swipe in from the left edge to go back (`src/components/swipe-back.tsx`); it's off while the quest form has unsaved edits.
- The app updates itself in the background; Settings shows the running version (the commit) and a
  restart button once a newer one is ready (`src/lib/app-update.ts`).
- Animations use `motion`; toasts use Sonner; the big quest number uses NumberFlow; the toggles, number steppers and dialogs use Base UI.
