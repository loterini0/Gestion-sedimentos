import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { hermesDashboardHtml } from '../../lib/platform/hermes-pages.ts';

export default defineConfig({
  root:fileURLToPath(new URL('.',import.meta.url)),
  publicDir:false,
  plugins:[
    react(),
    {
      name:'hermes-dashboard-preview-route',
      configurePreviewServer(server){
        server.middlewares.use((request,response,next)=>{
          const pathname=new URL(request.url??'/', 'http://localhost').pathname;
          if(pathname!=='/hermes')return next();
          response.statusCode=200;
          response.setHeader('Content-Type','text/html; charset=utf-8');
          response.setHeader('Cache-Control','no-store');
          response.end(hermesDashboardHtml());
        });
      },
    },
  ],
  resolve:{alias:{'next/link':fileURLToPath(new URL('./link.tsx',import.meta.url))}},
  build:{outDir:'dist',emptyOutDir:true},
});
