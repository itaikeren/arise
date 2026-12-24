import { create } from 'zustand'

/** True once a newer version has been downloaded and only needs a restart. */
export const useAppUpdate = create<{ ready: boolean }>()(() => ({ ready: false }))

/**
 * The service worker installs new versions by itself and then takes over the page,
 * while the page keeps running the old code until it reloads.
 */
export function watchForUpdates() {
  if (!('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  // On the very first visit a worker also takes over, but that isn't an update.
  let hadController = sw.controller !== null
  sw.addEventListener('controllerchange', () => {
    if (hadController) useAppUpdate.setState({ ready: true })
    hadController = true
  })
  // An installed app is often resumed rather than reopened, so check again then.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    void sw.getRegistration().then((r) => r?.update()).catch(() => {
      // Offline; the next resume tries again.
    })
  })
}
