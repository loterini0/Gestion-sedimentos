import { READING_INIT_SCRIPT, READING_CSS } from './accessibility.ts';
/** Shared display preference. Only the theme is persisted; credentials stay server-side. */
export const APPEARANCE_SCRIPT = `(function(){var mode='light';try{var saved=localStorage.getItem('sedimentos-theme');if(saved==='light'||saved==='dark')mode=saved;}catch(e){}document.documentElement.dataset.theme=mode;})();${READING_INIT_SCRIPT}`;

export const PUBLIC_FONT_PATHS = [
  '/fonts/IBMPlexSans-Regular.woff2',
  '/fonts/IBMPlexSans-SemiBold.woff2',
  '/fonts/IBMPlexMono-Regular.woff2',
  '/fonts/LICENSE.txt',
];
export const APPEARANCE_CSS = `
@font-face{font-family:'IBM Plex Sans';font-style:normal;font-weight:400;src:url('/fonts/IBMPlexSans-Regular.woff2') format('woff2');font-display:swap}
@font-face{font-family:'IBM Plex Sans';font-style:normal;font-weight:600;src:url('/fonts/IBMPlexSans-SemiBold.woff2') format('woff2');font-display:swap}
@font-face{font-family:'IBM Plex Mono';font-style:normal;font-weight:400;src:url('/fonts/IBMPlexMono-Regular.woff2') format('woff2');font-display:swap}
/* Tokens semánticos únicos. Todos los fondos, textos, bordes y sombras de la web
   (portada, explorador, acceso y espacio del equipo) leen estas variables; los temas
   y el alto contraste solo redefinen los valores en :root, nunca en componentes. */
:root{--p-sans:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--p-mono:"SFMono-Regular",Consolas,"Liberation Mono",monospace;color-scheme:light;
--bg-primary:#ffffff;--bg-secondary:#f4f8fa;--bg-tertiary:#e9f1f4;--bg-surface:#ffffff;--bg-elevated:#ffffff;--bg-sunken:#f1f6f8;
--bg-sidebar:#f2f7f6;--bg-header:rgba(255,255,255,.88);--bg-hover:#eaf3f2;--bg-active:#ddefeb;--bg-overlay:rgba(9,30,40,.45);
--text-primary:#0e2430;--text-secondary:#30495a;--text-muted:#526977;--text-inverse:#ffffff;--text-heading:#0b3a44;
--border:#d8e3e8;--border-strong:#768c97;--border-subtle:#e7eef1;
--accent:#0b6b66;--accent-strong:#08504d;--accent-soft:#e0f1ee;--accent-ink:#ffffff;
--water:#1d6fa5;--water-soft:#e3eff8;--focus:#1565a6;
--ok:#1a7a49;--ok-bg:#e5f4eb;--ok-ink:#145c38;--ok-border:#b9dec8;
--warn:#b26b00;--warn-bg:#fff5de;--warn-ink:#7a4600;--warn-border:#f0d49a;
--bad:#b42318;--bad-bg:#fdecea;--bad-ink:#8f1d14;--bad-border:#f3c1bb;
--info-bg:#e8f1f8;--info-ink:#1d4f78;
--demo:#6941c6;--demo-bg:#f2edfd;--demo-ink:#4b2c9a;--demo-border:#d8ccf7;
--shadow-sm:0 1px 2px rgba(14,36,48,.06),0 1px 3px rgba(14,36,48,.06);
--shadow-md:0 4px 12px rgba(14,36,48,.08),0 1px 3px rgba(14,36,48,.06);
--shadow-lg:0 14px 32px rgba(14,36,48,.14),0 3px 8px rgba(14,36,48,.08);
--radius-sm:.375rem;--radius:.625rem;--radius-lg:.875rem;--radius-pill:999px;
--space-1:.25rem;--space-2:.5rem;--space-3:.75rem;--space-4:1rem;--space-5:1.5rem;--space-6:2rem;
--ease:cubic-bezier(.2,.7,.2,1);--speed:.18s;
--skeleton-a:#eef3f5;--skeleton-b:#f8fafb}
:root[data-theme=dark]{color-scheme:dark;
--bg-primary:#0d161c;--bg-secondary:#121e25;--bg-tertiary:#1a2932;--bg-surface:#15222a;--bg-elevated:#1b2a33;--bg-sunken:#101b21;
--bg-sidebar:#111d23;--bg-header:rgba(13,22,28,.9);--bg-hover:#1e3039;--bg-active:#173a3a;--bg-overlay:rgba(0,0,0,.6);
--text-primary:#e6eef2;--text-secondary:#c3d2da;--text-muted:#9db0bb;--text-inverse:#0d161c;--text-heading:#f2f8fa;
--border:#2c3e49;--border-strong:#6b8796;--border-subtle:#22333c;
--accent:#5cc8b8;--accent-strong:#86dccf;--accent-soft:#16363a;--accent-ink:#062421;
--water:#6bb3e6;--water-soft:#14303f;--focus:#8cc8f2;
--ok:#6fd39c;--ok-bg:#163527;--ok-ink:#a7e6c2;--ok-border:#2b5a41;
--warn:#f0b95a;--warn-bg:#352a14;--warn-ink:#f3d193;--warn-border:#5f4a1f;
--bad:#f08b80;--bad-bg:#3a1f1d;--bad-ink:#f6b9b1;--bad-border:#64302c;
--info-bg:#152b3a;--info-ink:#b5d8f2;
--demo:#b9a2f5;--demo-bg:#2a2142;--demo-ink:#d8ccfb;--demo-border:#4a3a7a;
--shadow-sm:0 1px 2px rgba(0,0,0,.35);--shadow-md:0 4px 14px rgba(0,0,0,.4);--shadow-lg:0 16px 36px rgba(0,0,0,.5);
--skeleton-a:#1a2932;--skeleton-b:#22343e}
/* Alias heredados: los estilos existentes que usan --p-* siguen los mismos temas. */
:root{--p-bg:var(--bg-primary);--p-surface:var(--bg-surface);--p-raised:var(--bg-secondary);--p-ink:var(--text-primary);--p-muted:var(--text-muted);--p-accent:var(--accent);--p-accent-ink:var(--accent-ink);--p-secondary:var(--text-secondary);--p-line:var(--border);--p-control:var(--border-strong);--p-soft:var(--accent-soft);--p-focus:var(--focus);--p-warning-bg:var(--warn-bg);--p-warning-ink:var(--warn-ink);--p-warning-line:var(--warn);--p-info-bg:var(--info-bg);--p-info-ink:var(--info-ink);--p-error-bg:var(--bad-bg);--p-error-ink:var(--bad-ink)}

html{background:var(--bg-primary);color:var(--text-primary);scroll-padding-top:.75rem;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg-primary);color:var(--text-primary);transition:background-color var(--speed) var(--ease),color var(--speed) var(--ease)}
*,*::before,*::after{box-sizing:border-box}
:is(.platform,.login-page,.public-site){font-family:var(--p-sans);font-weight:400}
.a-theme{display:inline-flex;align-items:center;justify-content:flex-start;gap:0.5rem;min-height:2rem;padding:0.3125rem 0.5rem;border:1px solid var(--p-line);border-radius:4px;background:var(--p-surface);color:var(--p-secondary);font:inherit;font-size:.75rem;cursor:pointer;white-space:nowrap;box-shadow:none}
.a-theme:hover{background:var(--p-raised)}
:is(.login-page,.platform,.public-site) :is(button,a,input,select,summary,[tabindex]):focus-visible{outline:2px solid var(--p-focus);outline-offset:3px}
.a-skip{position:absolute;left:12px;top:0.5rem;z-index:3000;padding:0.625rem 0.875rem;background:var(--p-accent);color:var(--p-accent-ink);border-radius:4px;transform:translateY(-200%);font-weight:600}
.a-skip:focus{transform:none}
@media(prefers-reduced-motion:reduce){:is(.login-page,.platform,.public-site) *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(forced-colors:active){:is(.login-page,.platform,.public-site) :is(button,input,select){border:1px solid ButtonText}:is(.login-page,.platform,.public-site) :focus-visible{outline:2px solid Highlight}}
${READING_CSS}
`;
