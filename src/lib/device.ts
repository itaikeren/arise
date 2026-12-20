const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|.+\.local)$/

const OVERRIDE_KEY = 'arise-allow-desktop'

/**
 * On the deployed site, desktop visitors get a "open this on your phone" page.
 * Local and LAN hosts always open the app, so development is unaffected.
 */
export function shouldShowDesktopGate(): boolean {
  if (LOCAL_HOST.test(window.location.hostname)) return false
  if (sessionStorage.getItem(OVERRIDE_KEY)) return false
  const touch = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.screen.width, window.screen.height) <= 600
  return !(touch && small)
}

export function allowDesktopForSession() {
  sessionStorage.setItem(OVERRIDE_KEY, '1')
}
