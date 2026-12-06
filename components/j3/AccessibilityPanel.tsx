'use client';
import { memo, useEffect, useRef } from 'react';
import { mountReadingPanel, READING_CSS, READING_PANEL_HTML } from '../../lib/platform/accessibility';
// Keep the native dialog DOM stable while filters/session update the parent.
export default memo(function AccessibilityPanel(){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(root.current)return mountReadingPanel(root.current);},[]);
  return <><style>{READING_CSS}</style><div className="a-reading-root" ref={root} dangerouslySetInnerHTML={{__html:READING_PANEL_HTML}}/></>;
});
