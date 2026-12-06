import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  root:fileURLToPath(new URL('.',import.meta.url)),
  publicDir:false,
  plugins:[react()],
  resolve:{alias:{'next/link':fileURLToPath(new URL('./link.tsx',import.meta.url))}},
  build:{outDir:'dist',emptyOutDir:true},
});
