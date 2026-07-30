import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mediaUploadPlugin from './vite-plugins/media-upload.mjs'

export default defineConfig({
  base: '/Art-and-SWE-Portfolio/',
  plugins: [react(), mediaUploadPlugin()],
  server: {
    open: '/Art-and-SWE-Portfolio/',
  },
})
