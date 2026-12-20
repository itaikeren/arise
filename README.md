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

Offline support needs the app to be served over HTTPS, so deploy `dist/` to any static host.
Then open the URL in Safari → Share → Add to Home Screen.

## How it works

- `src/lib/store.ts`: quests, log entries, the running timer and the theme, saved to IndexedDB.
  Every update is a timestamped entry; nothing is reset or deleted at midnight.
- `src/lib/progress.ts`: sums entries per day (or per Sunday-to-Saturday week), works out what's
  cleared, and calculates streaks. A day counts toward the streak when every daily quest is cleared.
- `src/screens/`: Today, quest detail (log), new/edit quest, History.
- Animations use `motion`; the toggles, number steppers and dialogs use Base UI.
