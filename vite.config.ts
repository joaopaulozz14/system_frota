import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Em desenvolvimento, as chamadas para /api vão para a API (pasta api/, porta 3333).
    // Assim o front-end não precisa saber o endereço da API nem lidar com CORS.
    proxy: {
      '/api': 'http://localhost:3333',
    },
  },
})
