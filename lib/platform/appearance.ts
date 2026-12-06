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
:root{color-scheme:light;--p-bg:#FAFAFA;--p-surface:#FFFFFF;--p-raised:#F1F5F9;--p-ink:#0F172A;--p-muted:#475569;--p-accent:#1B4332;--p-accent-ink:#FFFFFF;--p-secondary:#334155;--p-line:#E2E8F0;--p-control:#7C8796;--p-soft:#F0F4F1;--p-focus:#1B4332;--p-warning-bg:#FFFBEB;--p-warning-ink:#92400E;--p-warning-line:#B45309;--p-info-bg:#F1F5F9;--p-info-ink:#334155;--p-error-bg:#FEF2F2;--p-error-ink:#991B1B;--p-sans:'IBM Plex Sans',Arial,sans-serif;--p-mono:'IBM Plex Mono',monospace}
:root[data-theme=dark]{color-scheme:dark;--p-bg:#10171D;--p-surface:#172127;--p-raised:#202C34;--p-ink:#E7EDF2;--p-muted:#B5C1CA;--p-accent:#A6C4AF;--p-accent-ink:#10291C;--p-secondary:#C6D1DA;--p-line:#33424D;--p-control:#8194A2;--p-soft:#202E27;--p-focus:#B6D4BD;--p-warning-bg:#30281B;--p-warning-ink:#EAC38C;--p-warning-line:#D49A49;--p-info-bg:#202C34;--p-info-ink:#C6D1DA;--p-error-bg:#352323;--p-error-ink:#F2B8B0}
html{background:var(--p-bg);scroll-padding-top:12px}
body{margin:0}
*,*::before,*::after{box-sizing:border-box}
:is(.platform,.login-page,.public-site){font-family:var(--p-sans);font-weight:400}
.a-theme{display:inline-flex;align-items:center;justify-content:flex-start;gap:8px;min-height:32px;padding:5px 8px;border:1px solid var(--p-line);border-radius:4px;background:var(--p-surface);color:var(--p-secondary);font:inherit;font-size:.75rem;cursor:pointer;white-space:nowrap;box-shadow:none}
.a-theme:hover{background:var(--p-raised)}
:is(.login-page,.platform,.public-site) :is(button,a,input,select,summary,[tabindex]):focus-visible{outline:2px solid var(--p-focus);outline-offset:3px}
.a-skip{position:absolute;left:12px;top:8px;z-index:3000;padding:10px 14px;background:var(--p-accent);color:var(--p-accent-ink);border-radius:4px;transform:translateY(-200%);font-weight:600}
.a-skip:focus{transform:none}
@media(prefers-reduced-motion:reduce){:is(.login-page,.platform,.public-site) *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(forced-colors:active){:is(.login-page,.platform,.public-site) :is(button,input,select){border:1px solid ButtonText}:is(.login-page,.platform,.public-site) :focus-visible{outline:2px solid Highlight}}
${READING_CSS}
`;
