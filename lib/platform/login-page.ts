import { APPEARANCE_CSS, APPEARANCE_SCRIPT } from './appearance.ts';

const layers=`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5"/></svg>`;
const loginCss=`
.login-page{min-height:100svh;background:radial-gradient(ellipse at 10% 100%,#247a6d17,transparent 55%),var(--p-bg);color:var(--p-ink);font:16px/1.6 'Segoe UI',Arial,sans-serif;padding:0 clamp(20px,5vw,80px)}
.l-header{max-width:1440px;margin:auto;min-height:108px;display:flex;align-items:center;justify-content:space-between;gap:24px;border-bottom:1px solid var(--p-line)}
.l-brand{display:flex;align-items:center;gap:13px;font-weight:650;line-height:1.4;letter-spacing:.1px}
.l-logo{display:grid;place-items:center;flex-shrink:0;width:48px;height:48px;border:1px solid var(--p-accent);border-radius:12px;color:var(--p-accent);background:var(--p-soft)}
.l-brand small{display:block;font-weight:400;color:var(--p-muted);font-size:13px;margin-top:4px}
.l-layout{max-width:1280px;margin:auto;min-height:calc(100svh - 182px);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(360px,.85fr);gap:clamp(40px,7vw,110px);align-items:center;padding:52px 0}
.l-intro{position:relative;padding:15px 0;min-width:0}
.l-eyebrow{color:var(--p-accent);letter-spacing:2px;text-transform:uppercase;font-size:12px;font-weight:700;margin:0 0 22px;display:flex;align-items:center;gap:10px}
.l-eyebrow::before{content:'';width:28px;height:1px;background:currentColor}
.l-intro h1{font-size:clamp(35px,4.2vw,58px);font-weight:580;line-height:1.13;letter-spacing:-1.7px;margin:0 0 24px;max-width:650px;text-wrap:balance}
.l-intro h1 span{color:var(--p-accent)}
.l-lead{font-size:17px;line-height:1.8;color:var(--p-muted);max-width:520px;margin:0 0 30px}
.l-features{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 34px;padding:0;list-style:none}
.l-features li{font-size:13px;color:var(--p-ink);border:1px solid var(--p-line);border-radius:30px;padding:7px 13px;background:var(--p-surface)}
.l-terrain{max-width:500px;border:1px solid var(--p-line);border-radius:14px;position:relative;overflow:hidden;background:linear-gradient(140deg,var(--p-surface),var(--p-bg));margin:0}
.l-terrain svg{display:block;width:100%;height:145px;color:var(--p-accent)}
.l-terrain figcaption{padding:11px 16px;border-top:1px solid var(--p-line);color:var(--p-muted);font-size:12px}
.l-card{background:var(--p-surface);border:1px solid var(--p-line);border-radius:18px;padding:clamp(24px,3vw,44px);box-shadow:var(--p-shadow);min-width:0}
.l-card-tag{font-size:11px;letter-spacing:1.8px;color:var(--p-muted);font-weight:700;margin:0 0 18px}
.l-card h2{font-size:28px;line-height:1.25;font-weight:600;letter-spacing:-.6px;margin:0 0 12px}
.l-description{color:var(--p-muted);font-size:15px;margin:0 0 26px}
.login-page label{display:block;font-weight:600;font-size:14px;margin:20px 0 9px}
.login-page input{width:100%;min-width:0;min-height:50px;border:1px solid var(--p-control);border-radius:8px;padding:12px 14px;background:var(--p-bg);color:var(--p-ink);font:inherit;font-size:16px}
.login-page input[aria-invalid=true]{border:2px solid var(--p-error-ink)}
.l-password{position:relative;display:flex;gap:8px;align-items:center}
.l-password input{padding-right:86px}
.l-password button{position:absolute;right:5px;min-width:75px;min-height:44px;padding:8px;border:0;border-radius:5px;background:transparent;color:var(--p-accent);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.l-help{color:var(--p-muted);font-size:12px;line-height:1.6;margin:9px 0 0}
.l-submit{width:100%;min-height:52px;display:flex;align-items:center;justify-content:center;gap:14px;margin-top:26px;border:1px solid transparent;border-radius:8px;padding:13px 18px;background:var(--p-accent);color:var(--p-accent-ink);font:inherit;font-weight:700;cursor:pointer}
.l-submit:hover:not(:disabled){filter:brightness(1.08)}
.l-submit:disabled{cursor:not-allowed;opacity:.65}
.l-error:not(:empty),.l-unavailable{background:var(--p-error-bg);color:var(--p-error-ink);padding:12px 14px;border:1px solid currentColor;border-radius:7px;font-size:14px;line-height:1.6;margin:18px 0 0;overflow-wrap:anywhere}
.l-status{color:var(--p-muted);font-size:13px;margin:10px 0 0;min-height:20px}
.l-assistance{border-top:1px solid var(--p-line);margin-top:22px;padding-top:20px;font-size:13px;color:var(--p-muted)}
.l-assistance summary{color:var(--p-ink);font-weight:600;cursor:pointer;min-height:44px;display:list-item;align-content:center}
.l-assistance p{margin:8px 0 4px}
.l-private{display:flex;align-items:flex-start;gap:9px;margin:20px 0 0;color:var(--p-muted);font-size:12px}
.l-private svg{flex-shrink:0;margin-top:2px}
.l-footer{max-width:1440px;margin:auto;border-top:1px solid var(--p-line);padding:20px 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:var(--p-muted);font-size:12px}
.login-page noscript p{border:1px solid var(--p-control);border-radius:6px;padding:12px}
@media(max-width:900px){.l-layout{gap:36px;grid-template-columns:minmax(0,1fr) minmax(330px,1fr)}.l-intro h1{font-size:40px}.l-features{gap:8px}.l-terrain svg{height:110px}}
@media(max-width:700px){.login-page{padding:0 20px}.l-header{min-height:92px;gap:12px}.l-brand{font-size:14px}.l-brand small{font-size:11px}.l-logo{width:40px;height:40px;border-radius:9px}.l-layout{grid-template-columns:1fr;gap:28px;padding:32px 0 40px;min-height:0}.l-intro{padding:0}.l-intro h1{font-size:36px;letter-spacing:-1px;margin-bottom:16px}.l-eyebrow{margin-bottom:16px;font-size:11px}.l-lead{font-size:15px;margin-bottom:20px}.l-features{margin-bottom:0}.l-terrain{display:none}.l-card{padding:26px 22px;border-radius:14px}.l-card h2{font-size:25px}.l-description{margin-bottom:20px}.l-footer{font-size:11px}.l-header .a-theme{font-size:0;gap:0;padding:10px;min-width:44px}.l-header .a-theme svg{width:20px;height:20px}}
@media(max-width:359px){.login-page{padding:0 16px}.l-brand small{max-width:150px}.l-card{padding:24px 18px}.l-intro h1{font-size:32px}}
`;

export function loginHtml(configured:boolean) { return `<!doctype html>
<html lang="es" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>Acceso · Gestión de sedimentos</title><script>${APPEARANCE_SCRIPT}</script><style>${APPEARANCE_CSS}${loginCss}</style></head>
<body class="login-page"><a class="a-skip" href="#acceso">Saltar al inicio de sesión</a>
<header class="l-header"><div class="l-brand"><span class="l-logo">${layers}</span><span>Gestión de sedimentos<small>Observación de embalses · UNAL Manizales</small></span></div><button id="theme" class="a-theme" type="button" aria-label="Activar modo claro"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><span>Modo claro</span></button></header>
<main class="l-layout"><section class="l-intro" aria-labelledby="project-title"><p class="l-eyebrow">Plataforma de investigación</p><h1 id="project-title">Una mirada más clara a <span>nuestros embalses.</span></h1><p class="l-lead">Imágenes satelitales, indicadores relativos y evolución temporal en un espacio de consulta para el equipo investigador.</p><ul class="l-features" aria-label="Áreas de consulta"><li>Visor geográfico</li><li>Series temporales</li><li>Procedencia de datos</li></ul>
<figure class="l-terrain"><svg viewBox="0 0 500 145" fill="none" aria-hidden="true"><g stroke="currentColor" opacity=".13"><path d="M-20 110C70-80 160 200 260 10S430 180 530-20M-20 130C70-60 160 220 260 30S430 200 530 0M-20 150C70-40 160 240 260 50S430 220 530 20M-20 170C70-20 160 260 260 70S430 240 530 40M-20 90C70-100 160 180 260-10S430 160 530-40"/></g><path d="M260-10l-17 26 19 16-38 20 20 18-29 13 13 15-35 24 20 14-22 26" stroke="currentColor" stroke-width="12" opacity=".15"/><path d="M260-10l-17 26 19 16-38 20 20 18-29 13 13 15-35 24 20 14-22 26" stroke="currentColor" stroke-width="2"/><circle cx="242" cy="70" r="5" fill="currentColor"/><path d="M253 70h55" stroke="currentColor" opacity=".5"/><text x="316" y="74" fill="currentColor" font-family="Arial,sans-serif" font-size="11">Observación del territorio</text></svg><figcaption>Esquema ilustrativo · no representa resultados científicos</figcaption></figure></section>
<section class="l-card" id="acceso" tabindex="-1" aria-labelledby="access-title"><p class="l-card-tag">ACCESO DEL EQUIPO</p><h2 id="access-title">Bienvenido al proyecto</h2><p class="l-description">Ingrese con su cuenta autorizada para consultar los resultados del embalse.</p>
${configured?'':'<p class="l-unavailable" role="status">El acceso del equipo está en preparación. Contacte a la administración del proyecto.</p>'}
<noscript><p>Active JavaScript para iniciar sesión en esta plataforma.</p></noscript>
<form id="login" novalidate aria-describedby="account-help"><label for="email">Correo electrónico</label><input id="email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required aria-describedby="account-help"><p id="account-help" class="l-help">Use el correo autorizado por la administración del proyecto.</p><label for="password">Contraseña</label><div class="l-password"><input id="password" name="password" type="password" autocomplete="current-password" required><button id="password-toggle" type="button" aria-label="Mostrar contraseña" aria-controls="password" aria-pressed="false">Mostrar</button></div><button id="submit" class="l-submit" type="submit" ${configured?'':'disabled'}><span>Iniciar sesión</span><span aria-hidden="true">→</span></button><p id="auth-status" class="l-status" role="status" aria-live="polite"></p><p id="error" class="l-error" role="alert" tabindex="-1"></p></form>
<details class="l-assistance"><summary>¿Necesita acceso o ayuda para ingresar?</summary><p>Las cuentas son administradas por el proyecto. Solicite el alta o la recuperación de su cuenta a la persona responsable de la plataforma.</p></details><p class="l-private"><svg width="15" height="16" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="10" width="14" height="10" rx="2"/><path d="M6 10V6a4 4 0 0 1 8 0v4"/></svg>Consulta privada. Los datos de demostración se identifican dentro de la plataforma.</p></section></main>
<footer class="l-footer"><span>Universidad Nacional de Colombia · Sede Manizales</span><span>Gestión de sedimentos en embalses</span></footer>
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
