import { APPEARANCE_CSS, APPEARANCE_SCRIPT } from './appearance.ts';

const layers=`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5"/></svg>`;
const loginCss=`
.login-page{min-height:100svh;display:flex;flex-direction:column;background:var(--p-bg);color:var(--p-ink);font:400 14px/1.6 var(--p-sans);padding:0 24px}
.l-header{display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;max-width:1160px;min-height:74px;margin:0 auto;border-bottom:1px solid var(--p-line)}
.l-brand{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:600;line-height:1.4}
.l-logo{display:flex;color:var(--p-accent);flex-shrink:0}
.l-brand small{display:block;color:var(--p-muted);font-size:11px;font-weight:400;margin-top:3px}
.l-layout{width:100%;max-width:420px;margin:auto;flex-grow:1;display:flex;align-items:center;padding:40px 0}
.l-card{width:100%;padding:24px;border:1px solid var(--p-line);border-radius:4px;background:var(--p-surface);box-shadow:none}
.l-card h1{font-size:20px;font-weight:600;line-height:1.4;margin:0 0 8px}
.l-description{font-size:13px;color:var(--p-muted);margin:0 0 22px}
.login-page label{display:block;margin:16px 0 6px;font-size:12px;font-weight:600}
.login-page input{display:block;width:100%;min-width:0;min-height:44px;border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);font:400 16px var(--p-sans);padding:9px 10px}
.login-page input[aria-invalid=true]{border:2px solid var(--p-error-ink)}
.l-password{position:relative}
.l-password input{padding-right:78px;font-family:var(--p-mono)}
.l-password button{position:absolute;inset:0 0 0 auto;min-height:44px;width:72px;padding:6px;border:0;border-left:1px solid var(--p-line);border-radius:0 4px 4px 0;background:transparent;color:var(--p-secondary);font:400 11px var(--p-sans);cursor:pointer}
.l-help{color:var(--p-muted);font-size:11px;margin:7px 0 0}
.l-submit{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:44px;margin-top:22px;padding:10px;border:1px solid var(--p-accent);border-radius:4px;background:var(--p-accent);color:var(--p-accent-ink);font:600 13px var(--p-sans);cursor:pointer}
.l-submit:hover:not(:disabled){text-decoration:underline;text-underline-offset:3px}
.l-submit:disabled{cursor:not-allowed;opacity:.65}
.l-error:not(:empty),.l-unavailable{margin:12px 0 0;padding:10px 12px;border:1px solid currentColor;border-radius:4px;color:var(--p-error-ink);background:var(--p-error-bg);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.l-status{margin:8px 0 0;min-height:18px;font-size:11px;color:var(--p-muted)}
.l-assistance{margin-top:14px;padding-top:10px;border-top:1px solid var(--p-line);font-size:12px;color:var(--p-muted)}
.l-assistance summary{min-height:44px;cursor:pointer;align-content:center;color:var(--p-secondary)}
.l-assistance p{margin:6px 0 0}
.l-private{display:flex;gap:7px;align-items:flex-start;margin:14px 0 0;color:var(--p-muted);font-size:10px;line-height:1.7}
.l-private svg{flex-shrink:0;margin-top:2px}
.l-footer{width:100%;max-width:1160px;margin:0 auto;padding:12px 0 16px;border-top:1px solid var(--p-line);font-size:11px;color:var(--p-muted)}
.login-page noscript p{padding:10px;border:1px solid var(--p-control);border-radius:4px}
.login-page .a-theme{min-height:44px}
@media(max-width:500px){.login-page{padding:0 16px}.l-header{min-height:70px;gap:12px}.l-brand{font-size:12px}.l-brand small{font-size:10px}.l-brand svg{width:21px}.l-layout{padding:24px 0}.l-card{padding:20px 16px}.l-header .a-theme{font-size:0;gap:0;padding:9px;min-width:44px}.l-header .a-theme svg{width:18px}.l-footer{font-size:10px}}
`;

export function loginHtml(configured:boolean) { return `<!doctype html>
<html lang="es" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Acceso · Gestión de sedimentos</title><script>${APPEARANCE_SCRIPT}</script><style>${APPEARANCE_CSS}${loginCss}</style></head>
<body class="login-page"><a class="a-skip" href="#acceso">Saltar al inicio de sesión</a>
<header class="l-header"><div class="l-brand"><span class="l-logo">${layers}</span><span>Gestión de sedimentos<small>UNAL Sede Manizales</small></span></div><button id="theme" class="a-theme" type="button" aria-label="Activar modo oscuro"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg><span>Modo oscuro</span></button></header>
<main class="l-layout"><section class="l-card" id="acceso" tabindex="-1" aria-labelledby="project-title"><h1 id="project-title">Acceso del equipo</h1><p class="l-description">Ingrese con su cuenta autorizada para consultar los resultados del embalse.</p>
${configured?'':'<p class="l-unavailable" role="status">El acceso del equipo está en preparación. Contacte a la administración del proyecto.</p>'}
<noscript><p>Active JavaScript para iniciar sesión en esta plataforma.</p></noscript>
<form id="login" novalidate aria-describedby="account-help"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required aria-describedby="account-help"><p id="account-help" class="l-help">Use el correo autorizado por la administración del proyecto.</p><label for="password">Contraseña</label><div class="l-password"><input id="password" name="password" type="password" autocomplete="current-password" required><button id="password-toggle" type="button" aria-label="Mostrar contraseña" aria-controls="password" aria-pressed="false">Mostrar</button></div><button id="submit" class="l-submit" type="submit" ${configured?'':'disabled'}><span>Iniciar sesión</span><span aria-hidden="true">→</span></button><p id="auth-status" class="l-status" role="status" aria-live="polite"></p><p id="error" class="l-error" role="alert" tabindex="-1"></p></form>
<details class="l-assistance"><summary>¿Necesita acceso o ayuda para ingresar?</summary><p>Las cuentas son administradas por el proyecto. Solicite el alta o la recuperación de su cuenta a la persona responsable de la plataforma.</p></details><p class="l-private"><svg width="14" height="16" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="10" width="14" height="10" rx="2"/><path d="M6 10V6a4 4 0 0 1 8 0v4"/></svg>Consulta privada. Los datos de demostración se identifican dentro de la plataforma.</p></section></main>
<footer class="l-footer">Universidad Nacional de Colombia · Sede Manizales</footer>
<script>
(function(){
 const theme=document.getElementById('theme');
 function themeLabel(){const dark=document.documentElement.dataset.theme==='dark';theme.setAttribute('aria-label',dark?'Activar modo claro':'Activar modo oscuro');theme.querySelector('span').textContent=dark?'Modo claro':'Modo oscuro';}
 themeLabel();theme.addEventListener('click',()=>{const mode=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=mode;try{localStorage.setItem('sedimentos-theme',mode);}catch(e){}themeLabel();});
 const form=document.getElementById('login'),email=document.getElementById('email'),password=document.getElementById('password'),submit=document.getElementById('submit'),error=document.getElementById('error'),status=document.getElementById('auth-status'),toggle=document.getElementById('password-toggle');
 toggle.addEventListener('click',()=>{const show=password.type==='password';password.type=show?'text':'password';toggle.textContent=show?'Ocultar':'Mostrar';toggle.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');toggle.setAttribute('aria-pressed',String(show));});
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
   password.value='';status.textContent='Acceso verificado. Abriendo la plataforma…';location.replace('/plataforma');
  }catch(e){error.textContent=e.name==='AbortError'?'La conexión tardó demasiado. Vuelva a intentarlo.':e instanceof TypeError?'No se pudo conectar. Revise su conexión a internet e inténtelo de nuevo.':e.message;status.textContent='';error.focus();}
  finally{clearTimeout(timer);submit.disabled=false;submit.querySelector('span').textContent='Iniciar sesión';form.removeAttribute('aria-busy');}
 });
})();
</script></body></html>`; }
