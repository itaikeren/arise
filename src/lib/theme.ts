import type { ThemeName } from './types'

export const themes: { id: ThemeName; label: string; hue: number }[] = [
  { id: 'system-blue', label: 'System blue', hue: 245 },
  { id: 'shadow-purple', label: 'Shadow purple', hue: 292 },
  { id: 'crimson', label: 'Crimson', hue: 22 },
  { id: 'ember-gold', label: 'Ember gold', hue: 78 },
]

/** Every theme shares lightness and chroma; only the hue changes. */
export function applyTheme(name: ThemeName): void {
  const hue = themes.find((t) => t.id === name)?.hue ?? 245
  const root = document.documentElement.style
  root.setProperty('--acc', `oklch(0.78 0.13 ${hue})`)
  root.setProperty('--acc-line', `oklch(0.78 0.13 ${hue} / 0.3)`)
  root.setProperty('--acc-soft', `oklch(0.23 0.035 ${hue})`)
  root.setProperty('--acc-ink', `oklch(0.18 0.03 ${hue})`)
  root.setProperty('--win-bg', `oklch(0.2 0.045 ${hue} / 0.94)`)
}

export const swatch = (hue: number) => `oklch(0.78 0.13 ${hue})`
