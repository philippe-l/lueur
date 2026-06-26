import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Servi sous /lueur/ sur GitHub Pages (project site).
// https://vite.dev/config/
export default defineConfig({
  base: '/lueur/',
  plugins: [react()],
})
