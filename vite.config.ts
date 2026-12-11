import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Port 3000 is on the ALMohit backend's CORS allow-list, so the live API
    // adapter (VITE_API_MODE=live) can call it from the dev server without a
    // proxy. The default mock mode does not need this.
    port: 3000,
  },
})
