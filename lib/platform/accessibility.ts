/** Local reading preferences; no identity, passwords or scientific records are stored. */
export interface ReadingPreferences { scale:number; contrast:boolean; spacing:boolean; links:boolean; motion:boolean }
export function normalizeReadingPreferences(value:unknown):ReadingPreferences {
  const v=value&&typeof value==='object'?value as Record<string,unknown>:{};
  const scale=typeof v.scale==='number'&&Number.isFinite(v.scale)?Math.round(Math.min(200,Math.max(100,v.scale))/10)*10:100;
  return {scale,contrast:v.contrast===true,spacing:v.spacing===true,links:v.links===true,motion:v.motion===true};
}
export function applyReadingPreferences(value:unknown,normalize:typeof normalizeReadingPreferences):ReadingPreferences {
  const p=normalize(value),root=document.documentElement;
  root.style.setProperty('--a-scale',String(p.scale/100));
  root.dataset.aLarge=String(p.scale>100);
  root.dataset.aContrast=String(p.contrast);
  root.dataset.aSpacing=String(p.spacing);
  root.dataset.aLinks=String(p.links);
  root.dataset.aMotion=String(p.motion);
  return p;
}
export function restoreReadingPreferences(apply:typeof applyReadingPreferences,normalize:typeof normalizeReadingPreferences):ReadingPreferences {
  let value:unknown=null;
  try{value=JSON.parse(localStorage.getItem('sedimentos-reading')||'null');}catch{}
  return apply(value,normalize);
}
/** Every serialized function is self-contained; helpers are passed explicitly. */
export function installReadingPanel(root:{querySelector(selector:string):unknown},apply:typeof applyReadingPreferences,normalize:typeof normalizeReadingPreferences,restore:typeof restoreReadingPreferences) {
  const trigger=root.querySelector('[data-a-open]') as HTMLButtonElement|null;
  const dialog=root.querySelector('[data-a-panel]') as HTMLDialogElement|null;
  if(!trigger||!dialog)return()=>{};
  const close=dialog.querySelector<HTMLButtonElement>('[data-a-close]')!;
  const scale=dialog.querySelector<HTMLInputElement>('[data-a-scale]')!;
  const output=dialog.querySelector<HTMLOutputElement>('[data-a-output]')!;
  const less=dialog.querySelector<HTMLButtonElement>('[data-a-less]')!;
  const more=dialog.querySelector<HTMLButtonElement>('[data-a-more]')!;
  const reset=dialog.querySelector<HTMLButtonElement>('[data-a-reset]')!;
  // The Worker and browser share compilation; CF's HTMLRewriter Element collides
  // with HTMLSelectElement.remove(). This selector is the native <select> above.
  const theme=dialog.querySelector('[data-a-theme]') as unknown as HTMLSelectElement;
  const status=dialog.querySelector<HTMLElement>('[data-a-status]')!;
  const boxes=Array.from(dialog.querySelectorAll<HTMLInputElement>('[data-a-option]'));
  let prefs=restore(apply,normalize);
  function sync(){
    scale.value=String(prefs.scale);scale.setAttribute('aria-valuetext',prefs.scale+' por ciento');output.value=prefs.scale+' %';
    less.disabled=prefs.scale===100;more.disabled=prefs.scale===200;
    for(const input of boxes)input.checked=prefs[input.dataset.aOption as keyof Omit<ReadingPreferences,'scale'>];
    theme.value=document.documentElement.dataset.theme==='dark'?'dark':'light';
  }
  function save(next:unknown,message:string){
    prefs=apply(next,normalize);
    try{localStorage.setItem('sedimentos-reading',JSON.stringify(prefs));status.textContent=message;}catch{status.textContent=message+' Se aplica en esta pestaña.';}
    sync();
  }
  function openPanel(){prefs=restore(apply,normalize);sync();dialog!.showModal();trigger!.setAttribute('aria-expanded','true');close.focus();}
  function closePanel(){dialog!.close();}
  function afterClose(){trigger!.setAttribute('aria-expanded','false');trigger!.focus({preventScroll:true});}
  function trapTab(event:KeyboardEvent){
    if(event.key!=='Tab')return;
    const controls=Array.from(dialog!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]')).filter(el=>el.getClientRects().length>0);
    const first=controls[0],last=controls[controls.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
  function resize(){save({...prefs,scale:Number(scale.value)},'Tamaño del texto: '+scale.value+' %.');}
  function decrease(){save({...prefs,scale:prefs.scale-10},'Tamaño del texto reducido.');}
  function increase(){save({...prefs,scale:prefs.scale+10},'Tamaño del texto aumentado.');}
  function changeOption(){const next={...prefs};for(const box of boxes)next[box.dataset.aOption as keyof Omit<ReadingPreferences,'scale'>]=box.checked;save(next,'Preferencias de lectura aplicadas.');}
  function resetPanel(){save(null,'Ajustes de lectura restablecidos. Se conserva el tema.');}
  function changeTheme(){
    const mode=theme.value==='dark'?'dark':'light';document.documentElement.dataset.theme=mode;
    try{localStorage.setItem('sedimentos-theme',mode);}catch{}
    window.dispatchEvent(new Event('sedimentos-theme-change'));status.textContent='Tema '+(mode==='dark'?'oscuro':'claro')+' aplicado.';
  }
  function syncTheme(){theme.value=document.documentElement.dataset.theme==='dark'?'dark':'light';}
  function storage(event:StorageEvent){if(event.key==='sedimentos-reading'){prefs=restore(apply,normalize);sync();}}
  trigger.addEventListener('click',openPanel);close.addEventListener('click',closePanel);dialog.addEventListener('close',afterClose);
  dialog.addEventListener('keydown',trapTab);
  scale.addEventListener('input',resize);less.addEventListener('click',decrease);more.addEventListener('click',increase);reset.addEventListener('click',resetPanel);theme.addEventListener('change',changeTheme);
  boxes.forEach(box=>box.addEventListener('change',changeOption));window.addEventListener('storage',storage);window.addEventListener('sedimentos-theme-change',syncTheme);sync();
  return()=>{
    trigger.removeEventListener('click',openPanel);close.removeEventListener('click',closePanel);dialog.removeEventListener('close',afterClose);
    dialog.removeEventListener('keydown',trapTab);
    scale.removeEventListener('input',resize);less.removeEventListener('click',decrease);more.removeEventListener('click',increase);reset.removeEventListener('click',resetPanel);theme.removeEventListener('change',changeTheme);
    boxes.forEach(box=>box.removeEventListener('change',changeOption));window.removeEventListener('storage',storage);window.removeEventListener('sedimentos-theme-change',syncTheme);
  };
}
export function mountReadingPanel(root:{querySelector(selector:string):unknown}=document){return installReadingPanel(root,applyReadingPreferences,normalizeReadingPreferences,restoreReadingPreferences);}
export const READING_INIT_SCRIPT=`(${restoreReadingPreferences.toString()})(${applyReadingPreferences.toString()},${normalizeReadingPreferences.toString()});`;
export const READING_PANEL_SCRIPT=`(${installReadingPanel.toString()})(document,${applyReadingPreferences.toString()},${normalizeReadingPreferences.toString()},${restoreReadingPreferences.toString()});`;

export const READING_PANEL_HTML=`<button type="button" class="a-access-trigger" data-a-open aria-label="Abrir opciones de accesibilidad" aria-haspopup="dialog" aria-controls="reading-panel" aria-expanded="false"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="m4 8 8 2 8-2M12 10v5m0 0-4 7m4-7 4 7"/></svg><span>Accesibilidad</span></button>
<dialog class="a-panel" id="reading-panel" data-a-panel aria-labelledby="reading-title"><div class="a-panel-header"><h2 id="reading-title">Opciones de accesibilidad</h2><button type="button" data-a-close class="a-panel-close" aria-label="Cerrar opciones de accesibilidad">×</button></div><div class="a-panel-body"><p class="a-panel-intro">Ajuste la lectura a su comodidad. Las imágenes y los colores de las capas científicas se conservan.</p>
<section class="a-setting" aria-labelledby="reading-size-title"><h3 id="reading-size-title">Tamaño del texto <output data-a-output for="reading-size">100 %</output></h3><div class="a-scale-controls"><button type="button" data-a-less aria-label="Reducir tamaño del texto">A−</button><input id="reading-size" data-a-scale type="range" aria-label="Tamaño del texto" min="100" max="200" step="10" value="100" aria-valuetext="100 por ciento"><button type="button" data-a-more aria-label="Aumentar tamaño del texto">A+</button></div><p class="a-panel-help">De 100 % a 200 %. También puede usar el zoom del navegador.</p></section>
<section class="a-setting" aria-labelledby="reading-appearance-title"><h3 id="reading-appearance-title">Lectura y apariencia</h3><label class="a-theme-label" for="reading-theme">Tema de la interfaz<select id="reading-theme" data-a-theme><option value="light">Claro</option><option value="dark">Oscuro</option></select></label><label class="a-check"><input type="checkbox" data-a-option="contrast"><span>Mayor contraste en la interfaz</span></label><label class="a-check"><input type="checkbox" data-a-option="spacing"><span>Espaciado cómodo</span></label><label class="a-check"><input type="checkbox" data-a-option="links"><span>Subrayar enlaces</span></label><label class="a-check"><input type="checkbox" data-a-option="motion"><span>Reducir movimiento</span></label></section>
<details class="a-keyboard-help"><summary>Ayuda de teclado</summary><p>Use Tab para avanzar, Mayús + Tab para volver y Esc para cerrar este panel. En el visor, las flechas desplazan el mapa; los botones permiten acercar, alejar y centrar. Las series también tienen una tabla de datos.</p></details><button type="button" data-a-reset class="a-reset">Restablecer ajustes de lectura</button><p class="a-save-status" data-a-status role="status" aria-live="polite">Sus preferencias se conservan en este navegador.</p></div></dialog>`;

export const READING_CSS=`
html{font-size:calc(100% * var(--a-scale,1));scroll-padding-bottom:76px}
.a-reading-root{display:contents}
.a-access-trigger{position:static;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;min-width:44px;padding:10px 14px;border:1px solid var(--p-accent);border-radius:4px;background:var(--p-accent);color:var(--p-accent-ink);font:600 .8125rem var(--p-sans);cursor:pointer;box-shadow:none}
.a-panel{position:fixed;inset:0 0 0 auto;width:min(420px,100vw);max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;border:0;border-left:1px solid var(--p-control);border-radius:0;background:var(--p-surface);color:var(--p-ink);font:400 .875rem/1.6 var(--p-sans);overflow-y:auto;overscroll-behavior:contain;box-shadow:none}
.a-panel[open]{animation:a-panel-enter .16s ease-out}
.a-panel::backdrop{background:#0f172a66}
.a-panel-header{display:flex;align-items:center;justify-content:space-between;gap:12px;position:sticky;top:0;z-index:1;padding:14px 18px;background:var(--p-surface);border-bottom:1px solid var(--p-line)}
:is(.platform,.login-page,.public-site) .a-panel h2{font:600 1.0625rem/1.5 var(--p-sans);margin:0}
.a-panel-close{display:grid;place-items:center;width:44px;min-width:44px;min-height:44px;padding:0;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);font:400 1.5rem var(--p-sans);cursor:pointer}
.a-panel-body{padding:18px}
.a-panel-intro{margin:0 0 18px;font-size:.8125rem;line-height:1.7;color:var(--p-muted)}
.a-setting{padding:16px 0;border-top:1px solid var(--p-line)}
.a-panel h3{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:0 0 12px;font-size:.875rem;font-weight:600}
.a-panel output{font:400 .8125rem var(--p-mono);font-variant-numeric:tabular-nums;color:var(--p-muted)}
.a-scale-controls{display:flex;align-items:center;gap:10px}
.a-scale-controls button{min-height:44px;min-width:2.75rem;flex-shrink:0;padding:6px;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);font:600 1rem var(--p-sans);cursor:pointer}
.a-scale-controls button:disabled{opacity:.5;cursor:not-allowed}
.a-scale-controls input[type=range]{width:100%;min-width:0;min-height:44px;accent-color:var(--p-accent);padding:0;border:0;background:transparent}
.a-panel-help{font-size:.75rem;line-height:1.7;color:var(--p-muted);margin:8px 0 0}
:is(.platform,.login-page,.public-site) .a-panel .a-theme-label{display:flex;flex-direction:column;gap:6px;margin:0 0 12px;font-size:.8125rem;font-weight:400;color:var(--p-ink)}
.a-theme-label select{width:100%;min-height:44px;padding:8px;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);font:400 .875rem var(--p-sans)}
:is(.platform,.login-page,.public-site) .a-panel .a-check{display:flex;align-items:center;gap:12px;min-height:48px;margin:0;padding:8px 0;font-size:.8125rem;font-weight:400;color:var(--p-ink)}
:is(.platform,.login-page,.public-site) .a-check input[type=checkbox]{display:block;width:20px;height:20px;min-width:20px;min-height:20px;padding:0;margin:0;accent-color:var(--p-accent);flex-shrink:0}
.a-keyboard-help{border-top:1px solid var(--p-line);padding-top:10px;font-size:.8125rem;color:var(--p-muted)}
.a-keyboard-help summary{min-height:44px;align-content:center;cursor:pointer;color:var(--p-ink)}
.a-keyboard-help p{margin:8px 0 16px;line-height:1.7}
.a-reset{width:100%;min-height:44px;padding:10px;margin-top:18px;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-secondary);font:400 .8125rem var(--p-sans);cursor:pointer}
.a-save-status{min-height:36px;margin:12px 0 0;color:var(--p-muted);font-size:.75rem;line-height:1.6}
:root[data-a-contrast=true]{--p-bg:#FFFFFF;--p-surface:#FFFFFF;--p-raised:#F3F4F6;--p-ink:#000000;--p-muted:#1F2937;--p-control:#000000;--p-line:#4B5563;--p-secondary:#000000;--p-accent:#103320;--p-accent-ink:#FFFFFF;--p-focus:#000000}
:root[data-theme=dark][data-a-contrast=true]{--p-bg:#000000;--p-surface:#080808;--p-raised:#171717;--p-ink:#FFFFFF;--p-muted:#EEEEEE;--p-control:#FFFFFF;--p-line:#9CA3AF;--p-secondary:#FFFFFF;--p-accent:#BEE9CC;--p-accent-ink:#071A0D;--p-focus:#FFDF89}
:root[data-a-links=true] :is(.platform,.login-page,.public-site) a{text-decoration:underline!important;text-underline-offset:3px}
:root[data-a-spacing=true] :is(.platform,.login-page,.public-site) :is(p,li,dt,dd,label,summary,td,th){line-height:1.8;letter-spacing:.06em;word-spacing:.1em}
:root[data-a-motion=true] :is(.platform,.login-page,.public-site) *{animation:none!important;transition:none!important;scroll-behavior:auto!important}
:root[data-a-large=true] .p-toolbar{display:flex;flex-wrap:wrap;align-items:flex-start}
:root[data-a-large=true] .p-toolbar label{flex:1 1 200px;min-width:0;flex-direction:column;align-items:stretch;white-space:normal}
:root[data-a-large=true] .p-toolbar select{min-width:0;width:100%}
:root[data-a-large=true] .p-location{flex-basis:100%;white-space:normal;flex-wrap:wrap}
:root[data-a-large=true] .p-source{margin-left:0;white-space:normal;overflow-wrap:anywhere}
:root[data-a-large=true] .p-metrics{grid-template-columns:repeat(5,minmax(calc(150px * var(--a-scale)),1fr));min-width:calc(750px * var(--a-scale))}
:root[data-a-large=true] .p-chart{width:calc(100% * var(--a-scale))}
:root[data-a-large=true] .p-sidebar .p-brand span{min-width:0}
:root[data-a-large=true] .p-map-tools{width:min(calc(216px * var(--a-scale)),calc(100% - 62px));max-height:60%;overflow:auto}
:root[data-a-large=true] .p-layer-controls label{flex-wrap:wrap;min-height:32px}
:root[data-a-large=true] .p-opacity input{flex:1;min-width:48px}
:root[data-a-large=true] .p-map-panel .leaflet-bottom{bottom:calc(25px * var(--a-scale))}
:root[data-a-large=true] .p-map-panel .j2-map-coordinates{min-height:calc(25px * var(--a-scale))}
:root[data-a-large=true] .p-map-caption{flex-wrap:wrap}
@keyframes a-panel-enter{from{transform:translateX(100%)}to{transform:translateX(0)}}
@media(prefers-reduced-motion:reduce){.a-panel[open]{animation:none}}
@media(max-width:960px){:root[data-a-large=true] .p-navigation{flex-wrap:wrap}:root[data-a-large=true] .p-navigation>button{flex:1 1 180px;width:auto;min-height:44px}}
`;
