import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/acoustic-levitation-crystallizer/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
