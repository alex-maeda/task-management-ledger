import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 loopback explicitly. Vite's default host ("localhost") resolves to ::1
    // on some Windows setups and then listens on IPv6 only, so a browser pointed at
    // http://localhost:5173 (which resolves to 127.0.0.1) gets ECONNREFUSED.
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      // Forward API calls to the ASP.NET Core backend so the dev setup needs no CORS ceremony.
      '/api': 'http://127.0.0.1:5171',
    },
  },
})
