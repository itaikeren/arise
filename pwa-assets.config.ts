import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// The logo is a full-bleed dark square, so icons need no padding and a matching
// background instead of the default white.
const background = '#0d1119'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { sizes: [512], padding: 0, resizeOptions: { background } },
    apple: { sizes: [180], padding: 0, resizeOptions: { background } },
  },
  images: ['public/logo.svg'],
})
