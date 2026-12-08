/** Runs only on the public login. Recovery tokens stay in memory, never storage or URLs. */
export const RECOVERY_HTML=`<details class="l-assistance" id="recovery-help"><summary>Olvidé mi contraseña</summary><form id="recovery-request" novalidate><label for="recovery-email">Correo de recuperación</label><input id="recovery-email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required maxlength="254"><button type="submit" class="l-submit">Enviar enlace de recuperación</button><p class="l-help">El correo debe corresponder a una cuenta existente. Si no recibe el enlace, contacte a la administración. El envío depende de la configuración del correo del proyecto. También puede pedir al administrador que use «Recuperar acceso» y le comparta un enlace personal.</p><p id="recovery-status" role="status" aria-live="polite" class="l-help"></p></form></details>
<form id="recovery-reset" hidden novalidate><p id="reset-help" class="l-help">Use entre 12 y 128 caracteres. Puede utilizar una frase larga.</p><label for="reset-password">Nueva contraseña</label><input id="reset-password" type="password" autocomplete="new-password" minlength="12" maxlength="128" aria-describedby="reset-help" required><label for="reset-confirm">Confirmar nueva contraseña</label><input id="reset-confirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><button type="button" id="reset-show" class="l-reset-show" aria-pressed="false" aria-controls="reset-password reset-confirm">Mostrar nueva contraseña</button><button type="submit" class="l-submit">Guardar nueva contraseña</button><p id="reset-status" class="l-help" role="status" aria-live="polite"></p></form>`;

export const RECOVERY_SCRIPT=`(()=>{
 const request=document.getElementById('recovery-request'),email=document.getElementById('recovery-email'),requestStatus=document.getElementById('recovery-status'),reset=document.getElementById('recovery-reset'),password=document.getElementById('reset-password'),confirm=document.getElementById('reset-confirm'),status=document.getElementById('reset-status'),login=document.getElementById('login'),help=document.getElementById('recovery-help'),title=document.getElementById('access-title'),description=document.querySelector('.l-description');
 let token=null,activation=false;
 function inspectRecoveryLink(){
 const params=new URLSearchParams(location.hash.slice(1));
 if(params.has('access_token')||params.has('refresh_token')||params.has('error'))history.replaceState(null,'',location.pathname+location.search);
 if(['recovery','invite'].includes(params.get('type'))&&/^[a-zA-Z0-9._-]{1,8192}$/.test(params.get('access_token')||'')){
  token=params.get('access_token');activation=params.get('type')==='invite';login.hidden=true;help.hidden=true;reset.hidden=false;title.textContent=activation?'Activar cuenta':'Restablecer contraseña';description.textContent=activation?'Defina su contraseña para activar la cuenta autorizada por el proyecto.':'Defina una nueva contraseña con el enlace autorizado.';password.focus();
 }else if(params.has('error')||['recovery','invite'].includes(params.get('type'))){
  help.open=true;requestStatus.textContent='El enlace no es válido o ha vencido. Solicite uno nuevo.';
 }
 }
 inspectRecoveryLink();window.addEventListener('hashchange',inspectRecoveryLink);
 async function post(path,body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{const response=await fetch(path,{method:'POST',credentials:'same-origin',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json().catch(()=>null);if(!response.ok)throw Error(data&&data.error||'No se pudo completar la solicitud.');return data;}
  finally{clearTimeout(timer);}
 }
 function message(error){return error.name==='AbortError'?'La solicitud tardó demasiado. Inténtelo de nuevo.':error instanceof TypeError?'No se pudo conectar. Revise su conexión.':error.message;}
 request.addEventListener('submit',async event=>{
  event.preventDefault();const button=request.querySelector('button[type=submit]');if(button.disabled)return;
  if(!email.validity.valid){email.setAttribute('aria-invalid','true');requestStatus.textContent='Ingrese un correo electrónico válido.';email.focus();return;}email.removeAttribute('aria-invalid');
  button.disabled=true;requestStatus.textContent='Solicitando enlace…';
  try{const data=await post('/api/v1/recuperacion',{email:email.value.trim()});requestStatus.textContent=data.message;}
  catch(error){requestStatus.textContent=message(error);}finally{button.disabled=false;}
 });
 document.getElementById('reset-show').addEventListener('click',event=>{const show=password.type==='password';password.type=confirm.type=show?'text':'password';event.currentTarget.setAttribute('aria-pressed',String(show));event.currentTarget.textContent=show?'Ocultar nueva contraseña':'Mostrar nueva contraseña';});
 reset.addEventListener('submit',async event=>{
  event.preventDefault();const button=reset.querySelector('button[type=submit]');if(button.disabled)return;
  password.removeAttribute('aria-invalid');confirm.removeAttribute('aria-invalid');
  const invalid=!password.validity.valid?password:password.value!==confirm.value?confirm:null;
  if(invalid){invalid.setAttribute('aria-invalid','true');status.textContent=invalid===password?'Use entre 12 y 128 caracteres.':'Las contraseñas no coinciden.';invalid.focus();return;}
  if(!token){status.textContent='Solicite un enlace de recuperación nuevo.';return;}
  button.disabled=true;status.textContent='Actualizando contraseña…';
  try{await post('/api/v1/restablecer',{token,password:password.value});token=null;reset.reset();reset.hidden=true;login.hidden=false;help.hidden=false;help.open=false;requestStatus.textContent='';title.textContent='Acceso del equipo';description.textContent=activation?'Cuenta activada. Inicie sesión con su correo y contraseña.':'Contraseña actualizada. Inicie sesión con su nueva contraseña.';document.getElementById('email').focus();}
  catch(error){status.textContent=message(error);}finally{button.disabled=false;}
 });
})();`;
