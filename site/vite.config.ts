import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/Art-and-SWE-Portfolio/',
  plugins: [react()],
  server: {
    open: '/Art-and-SWE-Portfolio/',
  },
})
