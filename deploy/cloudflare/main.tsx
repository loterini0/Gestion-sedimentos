import React from 'react';
import { createRoot } from 'react-dom/client';
import Platform from '../../app/plataforma/page';
import { APPEARANCE_CSS } from '../../lib/platform/appearance';
import { applyReadingPreferences, normalizeReadingPreferences, restoreReadingPreferences } from '../../lib/platform/accessibility';

// Tokens de tema y preferencias de lectura disponibles desde el primer render (incluida la
// pantalla «Validando su sesión»), no solo cuando se monta el control de apariencia.
if(!document.getElementById('sedimentos-appearance')){
 const style=document.createElement('style');style.id='sedimentos-appearance';style.textContent=APPEARANCE_CSS;document.head.insertBefore(style,document.head.firstChild);
}
try{const saved=localStorage.getItem('sedimentos-theme');document.documentElement.dataset.theme=saved==='dark'?'dark':'light';}catch{document.documentElement.dataset.theme='light';}
try{restoreReadingPreferences(applyReadingPreferences,normalizeReadingPreferences);}catch{/* preferencias por defecto */}

createRoot(document.getElementById('root')!).render(<React.StrictMode><Platform externalHost/></React.StrictMode>);
