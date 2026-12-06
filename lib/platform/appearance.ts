/** Shared, non-sensitive display preference. Credentials never go in localStorage. */
export const APPEARANCE_SCRIPT = `(function(){var mode='dark';try{var saved=localStorage.getItem('sedimentos-theme');if(saved==='light'||saved==='dark')mode=saved;}catch(e){}document.documentElement.dataset.theme=mode;})();`;

export const APPEARANCE_CSS = `
:root{color-scheme:dark;--p-bg:#09151d;--p-surface:#10232e;--p-raised:#172f3c;--p-ink:#edf5f8;--p-muted:#adc2ce;--p-accent:#82dfcd;--p-accent-ink:#082d27;--p-line:#2c4654;--p-control:#7894a3;--p-soft:#183c3c;--p-focus:#f3c178;--p-warning-bg:#342c20;--p-warning-ink:#f3ce91;--p-info-bg:#142e3e;--p-info-ink:#c2dce8;--p-error-bg:#3b252a;--p-error-ink:#ffc7bc;--p-shadow:0 24px 70px #00000026}
:root[data-theme=light]{color-scheme:light;--p-bg:#f1f5f6;--p-surface:#ffffff;--p-raised:#e7eef1;--p-ink:#163743;--p-muted:#496672;--p-accent:#12675d;--p-accent-ink:#ffffff;--p-line:#cddce2;--p-control:#6f8793;--p-soft:#dcefe9;--p-focus:#8a5816;--p-warning-bg:#fff0d5;--p-warning-ink:#714b12;--p-info-bg:#e5f0f4;--p-info-ink:#2a5367;--p-error-bg:#fff0eb;--p-error-ink:#8a2c22;--p-shadow:0 24px 70px #1637430c}
html{background:var(--p-bg);scroll-padding-top:20px}
body{margin:0}
*,*::before,*::after{box-sizing:border-box}
.a-theme{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:10px 14px;border:1px solid var(--p-control);border-radius:9px;background:var(--p-surface);color:var(--p-ink);font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}
.a-theme:hover{background:var(--p-raised)}
:is(.login-page,.platform) :is(button,a,input,select,summary,[tabindex]):focus-visible{outline:3px solid var(--p-focus);outline-offset:4px}
.a-skip{position:absolute;left:20px;top:12px;z-index:3000;padding:14px 20px;background:var(--p-accent);color:var(--p-accent-ink);border-radius:6px;transform:translateY(-200%);font-weight:700}
.a-skip:focus{transform:none}
@media(prefers-reduced-motion:reduce){:is(.login-page,.platform) *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media(forced-colors:active){:is(.login-page,.platform) :is(button,input,select){border:1px solid ButtonText}:is(.login-page,.platform) :focus-visible{outline:3px solid Highlight}}
`;
