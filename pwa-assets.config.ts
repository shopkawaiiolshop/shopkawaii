import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Sumber ikon: public/icon-source.png (sudah persegi dengan latar), jadi tanpa padding tambahan.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#FDE4DD' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#FDE4DD' } },
  },
  images: ['public/icon-source.png'],
})
