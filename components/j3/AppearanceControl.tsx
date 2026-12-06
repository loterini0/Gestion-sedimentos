'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { APPEARANCE_CSS } from '../../lib/platform/appearance';

function subscribe(onChange:()=>void){
  const storage=(event:StorageEvent)=>{
    if(event.key==='sedimentos-theme'&&(event.newValue==='light'||event.newValue==='dark')){
      document.documentElement.dataset.theme=event.newValue;onChange();
    }
  };
  window.addEventListener('sedimentos-theme-change',onChange);
  window.addEventListener('storage',storage);
  return()=>{window.removeEventListener('sedimentos-theme-change',onChange);window.removeEventListener('storage',storage);};
}
export default function AppearanceControl() {
  const dark=useSyncExternalStore(subscribe,()=>document.documentElement.dataset.theme==='dark',()=>false);
  useEffect(()=>{
    let mode='light';
    try { const saved=localStorage.getItem('sedimentos-theme');if(saved==='light'||saved==='dark')mode=saved; } catch {}
    document.documentElement.dataset.theme=mode;
    window.dispatchEvent(new Event('sedimentos-theme-change'));
  },[]);
  function toggle(){
    const mode=dark?'light':'dark';
    document.documentElement.dataset.theme=mode;
    try { localStorage.setItem('sedimentos-theme',mode); } catch {}
    window.dispatchEvent(new Event('sedimentos-theme-change'));
  }
  return <><style>{APPEARANCE_CSS}</style><button type="button" className="a-theme" onClick={toggle} aria-label={dark?'Activar modo claro':'Activar modo oscuro'}>{dark?<Sun size={18} aria-hidden="true"/>:<Moon size={18} aria-hidden="true"/>}<span>{dark?'Modo claro':'Modo oscuro'}</span></button></>;
}
