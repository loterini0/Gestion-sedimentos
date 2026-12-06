import React from 'react';
import { createRoot } from 'react-dom/client';
import Platform from '../../app/plataforma/page';
import '../../app/j2.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><Platform externalHost/></React.StrictMode>);
