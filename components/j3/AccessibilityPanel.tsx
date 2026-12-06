'use client';
import { useEffect, useRef } from 'react';
import { mountReadingPanel, READING_CSS, READING_PANEL_HTML } from '../../lib/platform/accessibility';
export default function AccessibilityPanel(){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(root.current)return mountReadingPanel(root.current);},[]);
  return <><style>{READING_CSS}</style><div ref={root} dangerouslySetInnerHTML={{__html:READING_PANEL_HTML}}/></>;
}
