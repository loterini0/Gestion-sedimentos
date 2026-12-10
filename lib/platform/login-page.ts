import { APPEARANCE_CSS, APPEARANCE_SCRIPT } from './appearance.ts';
import { READING_PANEL_HTML, READING_PANEL_SCRIPT } from './accessibility.ts';
import { RECOVERY_HTML, RECOVERY_SCRIPT } from './recovery-page.ts';

const layers=`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5"/></svg>`;
const loginCss=`
.login-page{min-height:100svh;display:flex;flex-direction:column;background:var(--p-bg);color:var(--p-ink);font:400 .875rem/1.6 var(--p-sans);padding:0 1.5rem 3.75rem}
.l-header .a-theme{margin-left:auto}.l-header .l-brand{min-width:0}.l-header{display:flex;align-items:center;justify-content:space-between;gap:1.25rem;width:100%;max-width:72.5rem;min-height:4.875rem;margin:0 auto;border-bottom:1px solid var(--p-line)}
.l-brand{text-decoration:none;color:var(--p-ink);display:flex;align-items:center;gap:0.625rem;font-size:.875rem;font-weight:600;line-height:1.4}
.l-logo{display:flex;color:var(--p-accent);flex-shrink:0}
.l-brand small{display:block;color:var(--p-muted);font-size:.75rem;font-weight:400;margin-top:0.1875rem}
.l-layout{width:100%;max-width:65rem;margin:auto;flex-grow:1;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(21.25rem,.9fr);align-items:center;gap:clamp(2rem,6vw,5.25rem);padding:2.5rem 0}
.l-project{min-width:0}
.l-project h1{max-width:32.5rem;font-size:1.875rem;font-weight:600;line-height:1.25;margin:0 0 1rem;letter-spacing:-.4px}
.l-location{display:flex;align-items:center;gap:0.5rem;color:var(--p-accent);font-size:.8125rem;font-weight:600;margin:0 0 1.125rem}
.l-project-lead{max-width:30.625rem;color:var(--p-muted);font-size:.9375rem;line-height:1.8;margin:0 0 1.5rem}
.l-feature-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--p-line)}
.l-feature-list li{display:flex;align-items:flex-start;gap:0.875rem;padding:1rem 0;border-bottom:1px solid var(--p-line)}
.l-feature-icon{display:grid;place-items:center;width:2.25rem;height:2.25rem;flex-shrink:0;border:1px solid var(--p-line);border-radius:4px;color:var(--p-accent);background:var(--p-surface)}
.l-feature-list h2{font-size:.875rem;font-weight:600;line-height:1.5;margin:0 0 0.1875rem}
.l-feature-list p{font-size:.8125rem;line-height:1.7;color:var(--p-muted);margin:0}
.l-data-notice{margin:1.25rem 0 0;padding-left:0.625rem;border-left:3px solid var(--p-warning-line);color:var(--p-muted);font-size:.75rem;line-height:1.7}
.l-card{width:100%;padding:1.625rem;border:1px solid var(--p-line);border-top:3px solid var(--p-accent);border-radius:4px;background:var(--p-surface);box-shadow:none;min-width:0}
.l-card-heading{display:flex;align-items:center;gap:0.625rem;margin-bottom:0.625rem}
.l-card-heading svg{color:var(--p-accent);flex-shrink:0}
.l-card h2{font-size:1.25rem;font-weight:600;line-height:1.4;margin:0}
.l-description{font-size:.8125rem;color:var(--p-muted);margin:0 0 1.375rem}
.login-page label{display:block;margin:1rem 0 0.375rem;font-size:.8125rem;font-weight:600}
.login-page input{display:block;width:100%;min-width:0;min-height:2.875rem;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);font:400 1rem var(--p-sans);padding:0.625rem}
.login-page input[aria-invalid=true]{border:2px solid var(--p-error-ink)}
.l-password{position:relative}
.l-password input{padding-right:5.125rem;font-family:var(--p-mono)}
.l-password button{position:absolute;inset:0 0 0 auto;min-height:2.875rem;width:4.875rem;padding:0.375rem;border:0;border-left:1px solid var(--p-line);border-radius:0 4px 4px 0;background:transparent;color:var(--p-secondary);font:400 .75rem var(--p-sans);cursor:pointer}
.l-help{color:var(--p-muted);font-size:.75rem;margin:0.4375rem 0 0}
.l-submit{display:flex;align-items:center;justify-content:center;gap:0.75rem;width:100%;min-height:2.875rem;margin-top:1.375rem;padding:0.6875rem;border:1px solid var(--p-accent);border-radius:4px;background:var(--p-accent);color:var(--p-accent-ink);font:600 .875rem var(--p-sans);cursor:pointer}
.l-submit:hover:not(:disabled){text-decoration:underline;text-underline-offset:3px}
.l-submit:disabled{cursor:not-allowed;opacity:.65}
.l-error:not(:empty),.l-unavailable{margin:0.75rem 0 0;padding:0.625rem 0.75rem;border:1px solid currentColor;border-radius:4px;color:var(--p-error-ink);background:var(--p-error-bg);font-size:.8125rem;line-height:1.6;overflow-wrap:anywhere}
.l-status{margin:0.5rem 0 0;min-height:1.25rem;font-size:.75rem;color:var(--p-muted)}
.l-caps,.l-offline{margin:0.625rem 0 0;padding:0.5rem 0.625rem;border-left:3px solid var(--p-warning-line);background:var(--p-warning-bg);color:var(--p-warning-ink);font-size:.75rem;line-height:1.6}
.l-offline{margin-bottom:0.75rem}
.l-assistance{margin-top:0.875rem;padding-top:0.625rem;border-top:1px solid var(--p-line);font-size:.8125rem;color:var(--p-muted)}
.l-assistance summary{min-height:2.75rem;cursor:pointer;align-content:center;color:var(--p-secondary)}
.l-assistance p{margin:0.5rem 0 0}
.l-assistance ol{margin:0.625rem 0;padding-left:1.25rem;line-height:1.8}
.l-reset-show{min-height:2.75rem;margin-top:0.625rem;padding:0.5rem;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-secondary);font:400 .8125rem var(--p-sans);cursor:pointer}
.l-private{display:flex;gap:0.4375rem;align-items:flex-start;margin:1rem 0 0;padding-top:0.875rem;border-top:1px solid var(--p-line);color:var(--p-muted);font-size:.75rem;line-height:1.7}
.l-private svg{flex-shrink:0;margin-top:0.1875rem}
.login-page .a-access-trigger{flex-shrink:0}@media(max-width:500px){.login-page .a-access-trigger{padding:0.5625rem}.login-page .a-access-trigger span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
.l-public-link{display:inline-flex;align-items:center;min-height:2.75rem;margin-left:1.25rem;color:var(--p-accent)}
.l-nav{display:flex;align-items:center;gap:0.25rem 1.25rem;margin-left:auto;font-size:.8125rem;flex-wrap:wrap}.l-nav a{min-height:2.75rem;display:inline-flex;align-items:center;color:var(--p-secondary);text-decoration:none}.l-nav a:hover{text-decoration:underline;text-underline-offset:4px}.l-nav a[aria-current]{color:var(--p-accent);font-weight:600}.l-data-notice a{color:var(--p-accent);font-weight:600}
@media(max-width:700px){.l-header{flex-wrap:wrap;padding:0.5rem 0}.l-nav{order:3;width:100%;margin-left:0;gap:1rem}}
.l-footer{width:100%;max-width:72.5rem;margin:0 auto;padding:0.875rem 0 1.25rem;border-top:1px solid var(--p-line);font-size:.75rem;color:var(--p-muted)}
.login-page noscript p{padding:0.625rem;border:1px solid var(--p-control);border-radius:4px}
.login-page .a-theme{min-height:2.75rem}
[hidden]{display:none!important}
@media(max-width:800px){.l-layout{grid-template-columns:1fr;max-width:32.5rem;gap:1.625rem;padding:1.75rem 0}.l-project h1{font-size:1.625rem}.l-project-lead{margin-bottom:1.125rem}.l-feature-list{display:none}.l-data-notice{margin-top:0.875rem}.l-card{padding:1.5rem}}
@media(max-width:500px){.login-page{padding:0 1rem 3.75rem}.l-header{min-height:4.375rem;gap:0.75rem}.l-brand{font-size:.8125rem}.l-brand small{font-size:.6875rem}.l-brand svg{width:1.3125rem}.l-layout{padding:1.5rem 0;gap:1.375rem}.l-card{padding:1.375rem 1.125rem}.l-header .a-theme{font-size:0;gap:0;padding:0.5625rem;min-width:2.75rem}.l-header .a-theme svg{width:1.125rem}.l-footer{font-size:.6875rem}}
:root[data-a-large=true] .l-header{flex-wrap:wrap;padding:0.75rem 0}
:root[data-a-large=true] .l-layout{grid-template-columns:1fr;max-width:42.5rem}
:root[data-a-large=true] .l-password input{padding-right:0.625rem}
:root[data-a-large=true] .l-password{display:flex;flex-direction:column;gap:0.5rem}
:root[data-a-large=true] .l-password button{position:static;width:100%;min-height:2.75rem;border:1px solid var(--p-control);border-radius:4px}
`;

export function loginHtml(configured:boolean,returnSearch='') { return `<!doctype html>
<html lang="es" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Acceso · Gestión de sedimentos</title><script>${APPEARANCE_SCRIPT}</script><style>${APPEARANCE_CSS}${loginCss}</style></head>
<body class="login-page"><a class="a-skip" href="#acceso">Saltar al inicio de sesión</a>
<header class="l-header"><a href="/" class="l-brand"><span class="l-logo">${layers}</span><span>Gestión de sedimentos<small>UNAL Sede Manizales</small></span></a><nav class="l-nav" aria-label="Navegación principal"><a href="/">Inicio</a><a href="/explorar">Visor de datos</a><a href="/login" aria-current="page">Acceso del equipo</a></nav><button id="theme" class="a-theme" type="button" aria-label="Activar modo oscuro"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg><span>Modo oscuro</span></button>${READING_PANEL_HTML}</header>
<main class="l-layout"><section class="l-project" aria-labelledby="project-title"><h1 id="project-title">Gestión de sedimentos en embalses</h1><p class="l-location"><svg width="17" height="20" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M10 22S2 14 2 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="10" cy="9" r="2.5"/></svg>Observación satelital · Consulta de embalses</p><p class="l-project-lead">Espacio privado del proyecto. Al ingresar encontrará los datos de sus embalses autorizados organizados por secciones.</p>
<ul class="l-feature-list"><li><span class="l-feature-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16M15 5v16"/></svg></span><div><h2>Datos publicados por secciones</h2><p>Panorama, indicadores, series, mapa, alertas y pronóstico de HERMES.</p></div></li><li><span class="l-feature-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 3v17h17M7 14l4-5 4 3 5-7"/></svg></span><div><h2>Entregas privadas</h2><p>Productos recibidos por embalse, mes y versión, con su procedencia.</p></div></li><li><span class="l-feature-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/></svg></span><div><h2>Descargas y permisos</h2><p>CSV y archivos originales según los permisos de su cuenta.</p></div></li></ul><p class="l-data-notice">¿No tiene cuenta? Los datos publicados del embalse Amaní se consultan libremente en el <a href="/explorar">visor de datos</a>.</p></section>
<section class="l-card" id="acceso" tabindex="-1" aria-labelledby="access-title"><div class="l-card-heading"><svg width="22" height="24" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="10" width="14" height="10" rx="2"/><path d="M6 10V6a4 4 0 0 1 8 0v4"/></svg><h2 id="access-title">Acceso del equipo</h2></div><p class="l-description">Ingrese con su cuenta autorizada para consultar los resultados de sus embalses autorizados.</p>
${configured?'':'<p class="l-unavailable" role="status">El acceso del equipo está en preparación. Contacte a la administración del proyecto.</p>'}
<noscript><p>Active JavaScript para iniciar sesión en esta plataforma.</p></noscript><p id="network-status" class="l-offline" role="status" hidden>Sin conexión a internet. Restablézcala para iniciar sesión.</p>
<form id="login" novalidate aria-describedby="account-help"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required aria-describedby="account-help"><p id="account-help" class="l-help">Use el correo autorizado por la administración del proyecto.</p><label for="password">Contraseña</label><div class="l-password"><input id="password" name="password" type="password" autocomplete="current-password" required aria-describedby="caps-lock"><button id="password-toggle" type="button" aria-label="Mostrar contraseña" aria-controls="password" aria-pressed="false">Mostrar</button></div><p id="caps-lock" class="l-caps" role="status" hidden>Bloq Mayús está activado.</p><button id="submit" class="l-submit" type="submit" ${configured?'':'disabled'}><span>Iniciar sesión</span><span aria-hidden="true">→</span></button><p id="auth-status" class="l-status" role="status" aria-live="polite"></p><p id="error" class="l-error" role="alert" tabindex="-1"></p></form>
${configured?RECOVERY_HTML:''}<details class="l-assistance"><summary>Ayuda para ingresar</summary><ol><li>Use el correo con el que fue autorizado en el proyecto.</li><li>Revise Bloq Mayús y utilice «Mostrar» para comprobar la escritura.</li><li>Si no recuerda la contraseña o su cuenta no está autorizada, contacte a la administración del proyecto.</li></ol><p>No hay registro abierto. No comparta su contraseña para solicitar ayuda.</p></details><p class="l-private"><svg width="14" height="16" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="10" width="14" height="10" rx="2"/><path d="M6 10V6a4 4 0 0 1 8 0v4"/></svg>Acceso privado. La consulta y la descarga dependen de los permisos de su cuenta.</p></section></main>
<footer class="l-footer">Universidad Nacional de Colombia · Sede Manizales <a href="/" class="l-public-link">Inicio</a><a href="/explorar" class="l-public-link">Visor de datos sin cuenta →</a></footer>
<script>
(function(){
 const theme=document.getElementById('theme');
 function themeLabel(){const dark=document.documentElement.dataset.theme==='dark';theme.setAttribute('aria-label',dark?'Activar modo claro':'Activar modo oscuro');theme.querySelector('span').textContent=dark?'Modo claro':'Modo oscuro';}
 window.addEventListener('sedimentos-theme-change',themeLabel);
 themeLabel();theme.addEventListener('click',()=>{const mode=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=mode;try{localStorage.setItem('sedimentos-theme',mode);}catch(e){}themeLabel();});
 const form=document.getElementById('login'),email=document.getElementById('email'),password=document.getElementById('password'),submit=document.getElementById('submit'),error=document.getElementById('error'),status=document.getElementById('auth-status'),toggle=document.getElementById('password-toggle');
 toggle.addEventListener('click',()=>{const show=password.type==='password';password.type=show?'text':'password';toggle.textContent=show?'Ocultar':'Mostrar';toggle.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');toggle.setAttribute('aria-pressed',String(show));});
 const caps=document.getElementById('caps-lock'),network=document.getElementById('network-status');
 function capsState(event){caps.hidden=!event.getModifierState('CapsLock');}
 password.addEventListener('keydown',capsState);password.addEventListener('keyup',capsState);password.addEventListener('blur',()=>{caps.hidden=true;});
 function connection(){network.hidden=navigator.onLine;}
 window.addEventListener('online',connection);window.addEventListener('offline',connection);connection();
 [email,password].forEach(input=>input.addEventListener('input',()=>input.removeAttribute('aria-invalid')));
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(submit.disabled)return;error.textContent='';status.textContent='';
  const invalid=!email.validity.valid?email:!password.value?password:null;
  if(invalid){invalid.setAttribute('aria-invalid','true');error.textContent=invalid===email?'Ingrese un correo electrónico válido.':'Ingrese su contraseña.';invalid.focus();return;}
  submit.disabled=true;submit.querySelector('span').textContent='Ingresando…';form.setAttribute('aria-busy','true');status.textContent='Verificando su cuenta…';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch('/api/v1/login',{method:'POST',credentials:'same-origin',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.value.trim(),password:password.value})});
   const data=await response.json().catch(()=>null);if(!response.ok)throw Error(data&&data.error||'No se pudo iniciar sesión. Inténtelo de nuevo.');
   password.value='';status.textContent='Acceso verificado. Abriendo la plataforma…';location.replace(${JSON.stringify('/plataforma'+returnSearch).replaceAll('<','\\u003c')});
  }catch(e){error.textContent=e.name==='AbortError'?'La conexión tardó demasiado. Vuelva a intentarlo.':e instanceof TypeError?'No se pudo conectar. Revise su conexión a internet e inténtelo de nuevo.':e.message;status.textContent='';error.focus();}
  finally{clearTimeout(timer);submit.disabled=false;submit.querySelector('span').textContent='Iniciar sesión';form.removeAttribute('aria-busy');}
 });
})();
</script>${configured?`<script>${RECOVERY_SCRIPT}</script>`:''}<script>${READING_PANEL_SCRIPT}</script></body></html>`; }
