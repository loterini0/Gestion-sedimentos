import { publicShell } from './public-pages.ts';

/* Visor público HERMES: misma plantilla institucional del sitio, organizado en secciones y filtrable por año. */
const css = `
/* embed=1 oculta cabecera y pie; seccion=1 (espacio del equipo) muestra solo el panel: embalse y sección los controla la página contenedora. */
.embed .u-header,.embed .u-footer,.embed .a-skip{display:none}.embed .u-main{padding-top:1rem}
.embed-section .h-head,.embed-section .h-identity,.embed-section .h-tabs{display:none}.embed.embed-section .u-main{padding:0 0 0.75rem;max-width:none}
.public-site{--h-ok:var(--ok);--h-warn:var(--warn);--h-bad:var(--bad);--h-neutral:var(--text-muted)}
.h-head{display:flex;justify-content:space-between;align-items:flex-end;gap:1rem 1.75rem;flex-wrap:wrap;margin-bottom:0.875rem}
.h-head>div{max-width:45rem;min-width:0}.h-head .u-kicker{margin-bottom:0.5rem}
.h-head h1{font-size:clamp(1.5rem,2.6vw,2.125rem);line-height:1.15;font-weight:600;letter-spacing:-.6px;margin:0 0 0.375rem}
.h-lead{color:var(--p-muted);margin:0;font-size:.9375rem;line-height:1.75}
.h-filters{display:flex;gap:0.75rem;flex-wrap:wrap;align-items:flex-end;margin:0}
.h-field{display:flex;flex-direction:column;gap:0.375rem;font-size:.75rem;color:var(--p-muted);min-width:0}
.h-field select{border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-ink);padding:0.5rem 0.625rem;min-height:2.75rem;font-size:.875rem;min-width:9.375rem;max-width:100%}
.h-filters .h-field select{min-width:11.875rem}
.h-notice{margin:0 0 1.125rem;padding:0.625rem 0.875rem;font-size:.8125rem;line-height:1.7;border-left:3px solid var(--p-control);background:var(--p-info-bg);color:var(--p-info-ink)}
.h-notice.h-warning{background:var(--p-warning-bg);color:var(--p-warning-ink);border-color:var(--p-warning-line)}
.h-identity{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));background:var(--p-surface);border:1px solid var(--p-line);border-radius:4px;overflow:hidden}
.h-identity>div{padding:0.875rem 1.125rem;min-width:0;box-shadow:1px 0 0 var(--p-line),0 1px 0 var(--p-line);display:flex;flex-direction:column;gap:0.25rem}
.h-label{font:400 .6875rem/1.5 var(--p-mono);letter-spacing:.8px;text-transform:uppercase;color:var(--p-muted)}
.h-identity strong{font-size:1rem;font-weight:600;line-height:1.4}
.h-id-main strong{font-size:1.125rem}
.h-sub{font-size:.75rem;color:var(--p-muted);display:flex;align-items:center;gap:0.375rem;flex-wrap:wrap}
.h-tabs{display:flex;gap:2px;border-bottom:1px solid var(--p-line);overflow-x:auto;margin:1.125rem 0 1.125rem;scrollbar-width:thin;scroll-snap-type:x proximity}
.h-tabs button{appearance:none;border:0;border-bottom:2px solid transparent;background:none;color:var(--p-muted);padding:0.625rem 1rem;min-height:3rem;font-size:.875rem;white-space:nowrap;margin-bottom:-1px;display:inline-flex;align-items:center;gap:0.5rem}
.h-tabs button:hover{color:var(--p-ink)}
.h-tabs button[aria-selected=true]{color:var(--p-ink);font-weight:600;border-bottom-color:var(--p-accent)}
.h-tabs button:focus-visible{outline:2px solid var(--p-focus);outline-offset:-2px}
.h-badge{font:400 .6875rem/1.4 var(--p-mono);border-radius:10px;padding:1px 0.4375rem;background:var(--p-warning-bg);color:var(--p-warning-ink)}
.h-panel:focus{outline:none}
.h-block{margin-bottom:1.25rem}
.h-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:1.25rem;margin-bottom:1.25rem;align-items:start}
.h-span-4{grid-column:span 4}.h-span-5{grid-column:span 5}.h-span-6{grid-column:span 6}.h-span-7{grid-column:span 7}.h-span-8{grid-column:span 8}
.h-card{border:1px solid var(--p-line);border-radius:4px;background:var(--p-surface);min-width:0;overflow:hidden}
.h-card-head{padding:1rem 1.125rem;border-bottom:1px solid var(--p-line);display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.h-card-head>div{min-width:0}
.h-card-head h2{font-size:1rem;font-weight:600;line-height:1.4;margin:0}
.h-card-head p{margin:0.25rem 0 0;font-size:.75rem;color:var(--p-muted);line-height:1.6}
.h-card-body{padding:1rem 1.125rem}
.h-card-body>:first-child{margin-top:0}.h-card-body>:last-child{margin-bottom:0}
.h-synthesis{font-size:1rem;line-height:1.85;margin:0}
.h-muted{color:var(--p-muted);font-size:.8125rem}
.h-fine{font-size:.75rem;color:var(--p-muted);line-height:1.7}
.h-cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(10rem,1fr));background:var(--p-surface);border:1px solid var(--p-line);border-radius:4px;overflow:hidden}
.h-card .h-cells{border:0;border-bottom:1px solid var(--p-line);border-radius:0}
.h-cells>div{padding:0.75rem 1rem;min-width:0;box-shadow:1px 0 0 var(--p-line),0 1px 0 var(--p-line)}
.h-cells span{display:block;font-size:.6875rem;color:var(--p-muted);line-height:1.5}
.h-cells strong{display:block;margin-top:0.25rem;font:400 1.25rem/1.35 var(--p-mono);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.h-ind-group{margin:0 0 0.375rem;font:400 .625rem/1.6 var(--p-mono);letter-spacing:.9px;text-transform:uppercase;color:var(--p-muted)}
.h-indicators{display:grid;grid-template-columns:repeat(auto-fill,minmax(14.375rem,1fr));overflow:hidden}
.h-ind{padding:0.75rem 1.125rem 0.875rem;min-width:0;box-shadow:1px 0 0 var(--p-line),0 1px 0 var(--p-line)}
.h-ind h4{font-size:.8125rem;font-weight:600;margin:0 0 0.25rem;line-height:1.45}
.h-value{margin:0;font:400 1.375rem/1.3 var(--p-mono);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.h-unit{font:400 .75rem var(--p-mono);color:var(--p-muted)}
.h-chips{display:flex;gap:0.375rem;flex-wrap:wrap;margin:0.5rem 0 0.375rem}
.h-meta,.h-source,.h-meta time{margin:0;font:400 .6875rem/1.6 var(--p-sans);color:var(--p-muted)}
.h-source{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.h-chip{display:inline-flex;align-items:center;gap:0.375rem;border:1px solid var(--p-line);border-radius:999px;padding:1px 0.5625rem;font:400 .6875rem/1.7 var(--p-sans);color:var(--p-secondary);background:var(--p-surface);white-space:nowrap}
.h-chip::before{content:'';width:0.4375rem;height:0.4375rem;border-radius:50%;background:var(--h-neutral);flex-shrink:0}
.h-chip.h-ok::before{background:var(--h-ok)}.h-chip.h-warn::before{background:var(--p-warning-line)}.h-chip.h-bad::before{background:var(--h-bad)}
.h-chip.h-est{border-style:dashed;border-color:var(--p-warning-line);color:var(--p-warning-ink);background:var(--p-warning-bg)}.h-chip.h-est::before{display:none}
.h-chip.h-partial::before{background:transparent;border:2px solid var(--p-warning-line);width:0.3125rem;height:0.3125rem}
.h-dl{margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(13.75rem,1fr));gap:0 1.5rem}
.h-dl>div{border-bottom:1px solid var(--p-line);padding:0.5625rem 0;min-width:0}
.h-dl dt{font-size:.6875rem;color:var(--p-muted)}
.h-dl dd{margin:2px 0 0;font-size:.8125rem;line-height:1.6;overflow-wrap:anywhere}
.h-dl.h-dl-one{grid-template-columns:minmax(0,1fr)}
.h-ranges{list-style:none;margin:0 0 0.625rem;padding:0}
.h-ranges li{display:flex;flex-direction:column;gap:2px;padding:0.625rem 0;border-bottom:1px solid var(--p-line)}
.h-ranges li:first-child{padding-top:0}
.h-ranges span{font-size:.75rem;color:var(--p-muted)}
.h-ranges strong{font:400 1.0625rem var(--p-mono);font-variant-numeric:tabular-nums}
.h-about{padding:0.875rem 1.125rem;border-bottom:1px solid var(--p-line);font-size:.8125rem;line-height:1.75}
.h-about p{margin:0 0 0.375rem}.h-about p:last-child{margin-bottom:0}
.h-about .u-notice{margin:0.625rem 0 0}
.h-chart{overflow-x:auto;padding:0.625rem 0.75rem 0}
.h-chart svg{display:block;width:100%;min-width:40rem;height:auto}
.h-chart text{font:400 0.6875rem var(--p-mono);fill:var(--p-muted)}
.h-chart .h-year-label{fill:var(--p-secondary);font-weight:600}
.h-grid-line{stroke:var(--p-line)}
.h-year-line{stroke:var(--p-control);stroke-dasharray:3 4}
.h-line{fill:none;stroke:var(--p-accent);stroke-width:2.2;stroke-linejoin:round}
.h-line-dash{fill:none;stroke:var(--p-accent);stroke-width:1.5;stroke-dasharray:4 4;opacity:.75}
.h-pt-valid{fill:var(--p-accent);stroke:var(--p-surface);stroke-width:1.5}
.h-pt-partial{fill:var(--p-surface);stroke:var(--p-warning-line);stroke-width:2.2}
.h-bar-rect{fill:var(--p-control);opacity:.55}.h-bar-rect.h-on{fill:var(--p-accent);opacity:1}
.h-legend{display:flex;align-items:center;gap:0.5rem 1rem;flex-wrap:wrap;margin:0;padding:0.5rem 1.125rem 0.875rem;font-size:.75rem;color:var(--p-muted)}
.h-key{display:inline-block;width:0.625rem;height:0.625rem;border-radius:50%;margin-right:0.375rem;vertical-align:-1px}
.h-key-valid{background:var(--p-accent)}.h-key-partial{border:2px solid var(--p-warning-line);width:0.5rem;height:0.5rem;background:var(--p-surface)}
.h-empty{margin:0;padding:2.25rem 1.125rem;text-align:center;color:var(--p-muted);font-size:.875rem}
.h-table td.h-wrap{white-space:normal;min-width:15rem;max-width:28.75rem;line-height:1.6}.h-table td.h-wrap.h-fine{min-width:18.75rem}
.h-table .h-row-no_valido td{color:var(--p-muted)}
.h-table .h-row-parcial td:first-child{box-shadow:inset 3px 0 0 var(--p-warning-line)}
.h-table tbody tr:hover td{background:var(--p-bg)}
.h-table .h-empty-row td{color:var(--p-muted);white-space:normal;padding:1.375rem 1rem}
.h-table-scroll{max-height:38.75rem;overflow:auto}
.h-table-scroll thead th{position:sticky;top:0;z-index:1}
.h-details>summary{padding:1rem 1.125rem;font-size:1rem;font-weight:600;display:flex;align-items:center;gap:0.625rem;min-height:3rem;list-style:none}
.h-details>summary::-webkit-details-marker{display:none}
.h-details>summary::before{content:'+';font:400 1rem var(--p-mono);color:var(--p-accent);width:0.875rem}
.h-details[open]>summary::before{content:'−'}
.h-details[open]>summary{border-bottom:1px solid var(--p-line)}
.h-details summary .h-fine{font-weight:400}
.h-maptools{display:flex;flex-wrap:wrap;gap:0.875rem 1.125rem;align-items:flex-end;padding:0.875rem 1.125rem;border-bottom:1px solid var(--p-line)}
.h-range{display:flex;align-items:center;gap:0.625rem;min-height:2.75rem}
.h-range input{width:8.75rem;accent-color:var(--p-accent)}
.h-range output{font:400 .75rem var(--p-mono);color:var(--p-ink);min-width:2.5rem}
.h-toggles{border:0;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:0.25rem 1rem;align-items:center;min-width:0}
.h-toggles legend{font-size:.75rem;color:var(--p-muted);padding:0;margin-bottom:0.375rem}
.h-toggles label{display:inline-flex;align-items:center;gap:0.5rem;min-height:2.25rem;font-size:.8125rem}
.h-toggles input{width:1.0625rem;height:1.0625rem;accent-color:var(--p-accent)}
.h-help{margin:0;padding:0.625rem 1.125rem;font-size:.75rem;color:var(--p-muted);background:var(--p-bg);border-bottom:1px solid var(--p-line)}
.h-map{height:min(62svh,35rem);min-height:23.75rem;background:var(--p-raised)}
.h-map-foot{display:flex;flex-wrap:wrap;gap:0.75rem 1.75rem;align-items:center;justify-content:space-between;padding:0.75rem 1.125rem;border-top:1px solid var(--p-line)}
.h-map-foot p{margin:0;font-size:.75rem;color:var(--p-muted);flex:1 1 20rem}
#layer-legend{font-size:.75rem;color:var(--p-muted);min-width:13.75rem}
#layer-legend b{color:var(--p-ink);font-weight:600}
.h-gradient{height:0.625rem;border-radius:2px;width:min(21.25rem,100%);margin:0.375rem 0 2px}
.h-gradient-scale{display:flex;justify-content:space-between;width:min(21.25rem,100%);font:400 .6875rem var(--p-mono)}
.h-link-button{border:1px solid var(--p-control);border-radius:4px;background:var(--p-surface);color:var(--p-accent);padding:0.25rem 0.625rem;min-height:2.125rem;font-size:.75rem}
.h-link-button:hover{border-color:var(--p-accent)}
.h-alert-list{display:grid;gap:0.625rem}
.h-alert{border:1px solid var(--p-line);border-left:3px solid var(--p-warning-line);border-radius:4px;padding:0.75rem 0.875rem;font-size:.8125rem;line-height:1.7}
.h-alert.h-level-alerta{border-left-color:var(--h-bad)}
.h-alert p{margin:0.375rem 0 0}
.h-ok-note{margin:0;padding:0.75rem 0.875rem;border-left:3px solid var(--h-ok);background:var(--p-soft);font-size:.8125rem}
.h-checks{list-style:none;margin:0;padding:0;display:grid;gap:0.375rem}
.h-checks li{display:flex;flex-wrap:wrap;align-items:center;gap:0.25rem 0.5rem;font-size:.75rem}
.h-checks li>span:first-child{font-weight:600}
.h-bars{list-style:none;margin:0.5rem 0 0;padding:0;display:grid;gap:0.375rem}
.h-bars li{display:grid;grid-template-columns:4.375rem minmax(0,1fr) 3.75rem;gap:0.625rem;align-items:center;font-size:.75rem}
.h-bar{height:0.5rem;background:var(--p-raised);border-radius:2px;overflow:hidden}.h-bar i{display:block;height:100%;background:var(--p-accent)}
.h-subtitle{font-size:.8125rem;font-weight:600;margin:1rem 0 0.25rem}
.h-transparency{border-top:1px solid var(--p-line);margin-top:0.75rem;padding:1.5rem 0 2.25rem;display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:0.75rem 3rem}
.h-transparency h2{font-size:1.125rem;font-weight:600;margin:0}
.h-transparency ul{margin:0;padding-left:1.125rem;color:var(--p-muted);font-size:.8125rem;line-height:1.8}
.h-transparency details{grid-column:2;font-size:.8125rem}
.h-transparency summary{color:var(--p-accent);min-height:2.75rem;display:flex;align-items:center}
.h-loading #content{opacity:.55;transition:opacity .2s}
:root[data-a-large=true] .h-grid>*{grid-column:1/-1}:root[data-a-large=true] .h-identity{grid-template-columns:minmax(0,1fr)}:root[data-a-large=true] .h-transparency{grid-template-columns:minmax(0,1fr)}
@media(max-width:960px){.h-grid>*{grid-column:1/-1}.h-identity{grid-template-columns:repeat(2,minmax(0,1fr))}.h-id-main{grid-column:1/-1}.h-transparency{grid-template-columns:minmax(0,1fr)}.h-transparency details{grid-column:auto}}
@media(max-width:650px){.h-head{gap:1.125rem}.h-filters,.h-filters .h-field{width:100%}.h-filters .h-field select{width:100%;min-width:0}.h-identity{grid-template-columns:minmax(0,1fr)}.h-tabs{margin:1rem 0 1rem;padding:0;flex-wrap:wrap;overflow:visible}.h-identity{grid-template-columns:repeat(2,minmax(0,1fr))}.h-identity>.h-id-main{grid-column:1/-1}.h-lead{font-size:.875rem}.h-tabs button{padding:0.625rem 0.75rem;font-size:.8125rem}.h-card-head,.h-card-body,.h-about{padding-left:0.875rem;padding-right:0.875rem}.h-cells{grid-template-columns:repeat(2,minmax(0,1fr))}.h-cells strong{font-size:1.0625rem}.h-maptools{padding:0.75rem 0.875rem}.h-range input{width:6.875rem}.h-maptools .h-field{flex:1 1 8.75rem}.h-maptools .h-field select{width:100%;min-width:0}.h-map{min-height:21.25rem}.h-indicators{grid-template-columns:minmax(0,1fr)}.h-legend{padding:0.5rem 0.875rem 0.75rem}}
/* Modo explorador / autenticado, mapa de selección, KPI, skeleton e interacción (2026-12) */
.h-mode{display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem 0.875rem;margin:0 0 1rem;padding:0.75rem 1rem;border:1px solid var(--border);border-left:0.25rem solid var(--water);border-radius:var(--radius);background:linear-gradient(90deg,var(--water-soft),var(--bg-surface));font-size:0.8125rem;color:var(--text-secondary);box-shadow:var(--shadow-sm)}
.h-mode span:not(.h-mode-badge){flex:1 1 20rem}
.h-mode a{font-weight:650;color:var(--accent-strong)}
body[data-mode=auth] .h-mode{border-left-color:var(--accent);background:linear-gradient(90deg,var(--accent-soft),var(--bg-surface))}
.h-mode-badge{display:inline-flex;align-items:center;gap:0.3125rem;padding:0.1875rem 0.625rem;border-radius:var(--radius-pill);border:1px solid var(--water);background:var(--bg-surface);color:var(--text-heading);font-size:0.75rem;font-weight:700;white-space:nowrap}
.h-mode-auth{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}
.h-auth-tag{display:none;align-items:center;gap:0.25rem;margin-left:0.375rem;padding:0.0625rem 0.4375rem;border-radius:var(--radius-pill);background:var(--bg-secondary);border:1px solid var(--border);color:var(--text-muted);font-size:0.6875rem;font-weight:650}
body[data-mode=public] .h-auth-tag{display:inline-flex}
.h-lock{display:none;max-width:42rem;margin:0.5rem auto 1.5rem;padding:1.5rem;border:1px dashed var(--border-strong);border-radius:var(--radius-lg);background:var(--bg-secondary);color:var(--text-secondary);text-align:left}
.h-lock h2{margin:0.5rem 0;font-size:1.125rem;color:var(--text-heading)}
.h-lock ul{margin:0.5rem 0 1rem;padding-left:1.25rem}
.h-lock li{margin:0.25rem 0}
.h-lock-icon{display:grid;place-items:center;width:3rem;height:3rem;border-radius:50%;background:var(--accent-soft);color:var(--accent-strong)}
.h-lock-actions{display:flex;flex-wrap:wrap;align-items:center;gap:1rem;margin:0}
.h-lock-button{display:inline-flex;align-items:center;min-height:2.5rem;padding:0.5rem 1rem;border-radius:var(--radius);background:var(--accent);color:var(--accent-ink)!important;font-weight:650;text-decoration:none;box-shadow:var(--shadow-sm);transition:background var(--speed) var(--ease),transform var(--speed) var(--ease)}
.h-lock-button:hover{background:var(--accent-strong);transform:translateY(-0.0625rem)}
body[data-mode=public] .h-panel[data-auth]>:not(.h-lock){display:none!important}
body[data-mode=public] .h-panel[data-auth]>.h-lock{display:block}
body[data-mode=public] [data-auth-only]{display:none!important}
.h-more{margin:0 0 0.75rem;padding:0.5rem 0.75rem;border-radius:var(--radius);background:var(--info-bg);color:var(--info-ink);font-size:0.8125rem}
.h-more[hidden]{display:none}
.h-series-actions{margin:0 0 0.75rem}
.h-series-actions button{cursor:pointer}
.h-demo{display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;margin:0 0 1rem;padding:0.75rem 1rem;border:1px solid var(--demo-border);border-left-width:0.25rem;border-radius:var(--radius);background:var(--demo-bg);color:var(--demo-ink);font-size:0.875rem}
.h-demo[hidden]{display:none}
.h-demo-badge{display:inline-flex;padding:0.125rem 0.5rem;border-radius:var(--radius-pill);border:1px solid var(--demo-border);background:var(--demo-bg);color:var(--demo-ink);font-size:0.6875rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;vertical-align:middle}
.h-kpi-meta{display:flex;flex-wrap:wrap;gap:0.25rem 0.875rem;margin:0.25rem 0;font-size:0.75rem}
.h-kpi-meta>div{display:flex;gap:0.3125rem}
.h-kpi-meta dt{color:var(--text-muted);font-weight:600}
.h-kpi-meta dd{margin:0;color:var(--text-primary);font-family:var(--p-mono)}
.h-overview-map{height:20rem;border-radius:var(--radius-lg);border:1px solid var(--border);overflow:hidden;background:var(--bg-sunken);z-index:0}
.h-pick-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin-top:0.625rem}
.h-pick-foot .h-fine{margin:0}
.h-pick-list{display:flex;flex-wrap:wrap;gap:0.375rem}
.h-pick-list button{display:inline-flex;align-items:center;gap:0.4375rem;min-height:2.25rem;padding:0.3125rem 0.75rem;border-radius:var(--radius-pill);border:1px solid var(--border-strong);background:var(--bg-surface);color:var(--text-primary);font:600 0.8125rem var(--p-sans);cursor:pointer;transition:background var(--speed) var(--ease),border-color var(--speed) var(--ease)}
.h-pick-list button:hover{background:var(--bg-hover);border-color:var(--accent)}
.h-pick-list button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-strong)}
.h-swatch{width:0.75rem;height:0.75rem;border-radius:0.1875rem;background:var(--water);border:0.125rem solid var(--accent)}
.h-skel{display:none;flex-direction:column;gap:0.75rem;margin-bottom:1rem}
body.h-loading .h-skel{display:flex}
body.h-loading #content{opacity:.35;pointer-events:none;transition:opacity var(--speed) var(--ease)}
.h-sk{position:relative;overflow:hidden;height:5.5rem;border-radius:var(--radius-lg);background:var(--skeleton-a)}
.h-sk::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,var(--skeleton-b),transparent);animation:h-shimmer 1.3s ease-in-out infinite}
@keyframes h-shimmer{to{transform:translateX(100%)}}
.h-sk-hero{height:4.5rem}.h-sk-block{height:12rem}
.h-sk-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:0.75rem}
.h-card,.h-ind{transition:box-shadow var(--speed) var(--ease),transform var(--speed) var(--ease),border-color var(--speed) var(--ease)}
.h-card{box-shadow:var(--shadow-sm)}
.h-ind:hover{box-shadow:var(--shadow-md);transform:translateY(-0.125rem);border-color:var(--border-strong)}
.h-tabs [role=tab]{transition:background var(--speed) var(--ease),color var(--speed) var(--ease),box-shadow var(--speed) var(--ease)}
.h-chart{position:relative}
.h-chart svg:focus-visible{outline:0.1875rem solid var(--focus);outline-offset:0.125rem}
.h-chart svg{cursor:crosshair}
.h-guide{stroke:var(--text-muted);stroke-width:1;stroke-dasharray:4 3;opacity:0;transition:opacity var(--speed) var(--ease)}
.h-guide.on{opacity:1}
.h-chart circle{transition:r var(--speed) var(--ease)}
.h-chart circle.on{r:7.5}
.h-tip{position:absolute;z-index:5;transform:translate(-50%,calc(-100% - 0.75rem));display:flex;flex-direction:column;gap:0.125rem;min-width:9rem;padding:0.5rem 0.75rem;border-radius:var(--radius);border:1px solid var(--border-strong);background:var(--bg-elevated);color:var(--text-primary);box-shadow:var(--shadow-md);font-size:0.8125rem;pointer-events:none;white-space:nowrap}
.h-tip[hidden]{display:none}
.h-tip strong{font-size:0.75rem;color:var(--text-muted)}
.h-tip-q{font-size:0.75rem;color:var(--text-secondary)}
.h-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:40rem){.h-overview-map{height:15rem}.h-mode{flex-direction:column;align-items:flex-start}}
:root[data-a-motion=true] .h-sk::after{animation:none}
@media (prefers-reduced-motion:reduce){.h-sk::after{animation:none}.h-card,.h-ind,.h-guide{transition:none}}
`;

const script = `
const API='/api/public/v1/hermes/';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(window.location.search);
const requestedReservoir=query.get('embalse');
if(query.get('embed')==='1'){document.body.classList.add('embed');if(query.get('seccion')==='1')document.body.classList.add('embed-section')}
const TABS=['resumen','series','mapa','alertas','bitacora','cuenca'];
const HASH_ALIAS={panorama:'resumen',capas:'mapa',serie:'series',pronostico:'bitacora',bosque:'cuenca',clasificador:'cuenca'};
const ENABLED=['amani','betania'];
let reservoir=ENABLED.includes(requestedReservoir)?requestedReservoir:'amani';
let authed=false,overview=null,overviewLayers=[];
const PUBLIC_VARS=['ndti_mediana','area_agua','ndci_mediana','lluvia_cuenca_7d'];
const DEMO_TYPES=['demostracion','demo','simulado'];
let year=/^[0-9]{4}$/.test(query.get('anio')||'')?query.get('anio'):'todos';
let catalog=null,summary=null,monthly={registros:[]},alerts={},layers=[],layerLegends={},sceneSeries=null,bitacora={},classifier={},forest={},domain=null,watershed=null,monthlyPolygons=null;
let map=null,mapReservoir=null,overlay=null,boundaryLayer=null,watershedLayer=null,polygonLayer=null,damLayer=null,mapBase='sat',layerOpacity=.85,showWater=true,showDomain=true,showWatershed=false,showDam=true,activeTab='resumen',loadSeq=0;
const MONTHS=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const QUALITY={valido:['Válido','ok'],parcial:['Parcial','partial'],no_valido:['No válido','bad']};
const LEVEL={normal:['Normal','ok'],atencion:['Atención','warn'],alerta:['Alerta','bad'],sin_referencia:['Sin referencia','neutral'],no_aplica:['No aplica','neutral']};
const TYPE={observado:'Observado',estimado_no_calibrado:'Estimado, sin calibrar',auxiliar:'Dato auxiliar',modelo:'Modelo',simulado:'Simulado',demostracion:'Demostración'};
const GROUPS={sedimento:'Sedimento y turbidez',agua:'Espejo de agua',algas:'Algas',calidad:'Calidad de la observación',clima:'Lluvia',cuenca:'Cuenca aportante',otros:'Otras variables'};
const GROUP_ORDER=['sedimento','agua','algas','calidad','clima','cuenca','otros'];
const PRODUCTS={rgb:'Color natural: composición de las bandas B04, B03 y B02 de Sentinel-2.',ndti:'NDTI: indicador relativo de turbidez, sin calibrar. No equivale a concentración de sedimentos.',ndwi:'NDWI: índice de agua; valores mayores que 0 indican agua.',ndci:'NDCI: indicador relativo de clorofila-a; no es una concentración medida.',sst:'Sólidos suspendidos: estimado, sin calibrar. Orden de magnitud con coeficientes de literatura, no mg/L medidos.',rf:'Clasificador Random Forest: probabilidad de agua por píxel.'};
const fmt=(v,d=3)=>v==null||v===''||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('es-CO',{maximumFractionDigits:d});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const monthLabel=s=>{if(!s)return '—';const p=String(s).split('-');const m=MONTHS[Number(p[1])-1];return m?m+' '+p[0]:String(s)};
const dateLabel=s=>s?new Date(String(s).slice(0,10)+'T12:00:00Z').toLocaleDateString('es-CO',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}):'Sin fecha';
const generatedLabel=s=>{const d=new Date(s);return s&&!isNaN(d)?d.toLocaleString('es-CO',{dateStyle:'long',timeStyle:'short',timeZone:'America/Bogota'})+' (hora de Colombia)':'Fecha no informada'};
const unitLabel=u=>u==='km2'?'km²':(u||'');
const shortSource=s=>String(s||'').split(' · ')[0];
const isUncalibrated=r=>r.tipo_dato==='estimado_no_calibrado';
const isRelativeIndex=v=>/^(ndti|ndci|ndssi|ndwi|razon)/.test(String(v||''));
const isPlotted=r=>r.calidad!=='no_valido'&&r.valor!=null&&Number.isFinite(Number(r.valor));
const inYear=d=>year==='todos'||String(d||'').slice(0,4)===year;
const periodLabel=()=>year==='todos'?'todo el periodo publicado':'el año '+year;
const variableInfo=id=>(catalog&&catalog.variables||[]).find(x=>x.id===id);
const variableName=id=>variableInfo(id)?.nombre||String(id||'').replaceAll('_',' ');
const sum=(rows,key)=>rows.reduce((a,r)=>a+(Number(r[key])||0),0);
const chip=(label,tone,title)=>'<span class="h-chip h-'+tone+'"'+(title?' title="'+esc(title)+'"':'')+'>'+esc(label)+'</span>';
const qualityChip=q=>{const x=QUALITY[q];return x?chip(x[0],x[1],'Calidad: '+((catalog&&catalog.valores_calidad||{})[q]||x[0])):chip(q||'Sin calidad','neutral')};
const levelChip=(n,prefix)=>{const x=LEVEL[n];return chip((prefix||'')+(x?x[0]:(n||'sin dato')),x?x[1]:'neutral',(catalog&&catalog.niveles||{})[n])};
const estimatedChip=()=>chip('Estimado, sin calibrar','est','Convertido a unidades físicas con coeficientes de literatura; no es una medición calibrada.');
const cells=rows=>rows.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+v+'</strong></div>').join('');
const dl=(rows,cls)=>'<dl class="h-dl'+(cls?' '+cls:'')+'">'+rows.filter(r=>r[1]!=null&&r[1]!=='').map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
const emptyRow=(cols,text)=>'<tr class="h-empty-row"><td colspan="'+cols+'">'+esc(text)+'</td></tr>';
async function get(path){const r=await fetch(API+path,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('Consulta temporalmente no disponible.');return r.json()}
function note(text,tone){const n=$('notice');n.textContent=text||'';n.className='h-notice'+(tone==='warning'?' h-warning':'');n.hidden=!text}
function updateUrl(){const q=new URLSearchParams(location.search);q.set('embalse',reservoir);if(year==='todos')q.delete('anio');else q.set('anio',year);history.replaceState(null,'',location.pathname+'?'+q.toString()+location.hash)}
function tabFromHash(){const h=decodeURIComponent(location.hash.slice(1));return TABS.includes(h)?h:(HASH_ALIAS[h]||'resumen')}
function showTab(name,focus,push){if(!TABS.includes(name))name='resumen';activeTab=name;TABS.forEach(t=>{const on=t===name;$('tab-'+t).setAttribute('aria-selected',String(on));$('tab-'+t).tabIndex=on?0:-1;$('panel-'+t).hidden=!on});if(focus)$('tab-'+name).focus();if(location.hash.slice(1)!==name)history[push?'pushState':'replaceState'](null,'',location.pathname+location.search+'#'+name);if(name==='mapa')ensureMap()}
/* Resumen */
function drawSummary(){const e=summary.embalse||{},latest=summary.ultima_escena||{},valid=summary.ultima_escena_valida||{};$('reservoir-name').textContent=e.nombre||reservoir;$('reservoir-region').textContent=e.region||'';$('reservoir-state').innerHTML='Estado general publicado '+levelChip(summary.estado_general);$('latest').innerHTML='<span class="h-label">Última escena</span><strong>'+esc(dateLabel(latest.fecha))+'</strong><span class="h-sub">'+qualityChip(latest.calidad)+' cobertura '+fmt(latest.cobertura_pct,1)+' %</span>';$('latest-valid').innerHTML='<span class="h-label">Última escena válida</span><strong>'+esc(dateLabel(valid.fecha))+'</strong><span class="h-sub">'+(valid.edad_dias!=null?'Hace '+esc(valid.edad_dias)+' días':'Sin antigüedad informada')+'</span>';$('generated').innerHTML='<span class="h-label">Actualización de la fuente</span><strong>'+esc(generatedLabel(summary.generado_utc))+'</strong><span class="h-sub">Fuente de datos: HERMES API v1</span>'}
function metricCard(x,group){const rec=(monthly.registros||[]).find(r=>r.variable===x.variable&&r.fecha===x.fecha)||(monthly.registros||[]).find(r=>r.variable===x.variable);const source=x.fuente||rec?.fuente||'Fuente no detallada en el resumen';return '<article class="h-ind"><p class="h-ind-group">'+esc(group||'')+'</p><h4>'+esc(x.nombre||variableName(x.variable))+'</h4><p class="h-value">'+fmt(x.valor,4)+' <span class="h-unit">'+esc(!x.unidad||x.unidad==='adimensional'?'índice adimensional':unitLabel(x.unidad))+'</span>'+(DEMO_TYPES.includes(x.tipo_dato)?' <span class="h-demo-badge">Demo</span>':'')+'</p><p class="h-chips">'+qualityChip(x.calidad)+(x.nivel&&x.nivel!=='no_aplica'?levelChip(x.nivel,'Nivel '):'')+(isUncalibrated(x)?estimatedChip():'')+'</p>'+(x.z_robusto!=null?'<p class="h-meta">z robusto '+fmt(x.z_robusto,2)+'</p>':'')+'<dl class="h-kpi-meta"><div><dt>Fecha</dt><dd><time datetime="'+esc(x.fecha)+'">'+esc(dateLabel(x.fecha))+'</time></dd></div><div><dt>Modelo</dt><dd>'+esc(rec?.version||summary.version_procesamiento||'No aplica')+'</dd></div></dl><p class="h-source" title="'+esc(source)+'">Fuente: '+esc(shortSource(source))+'</p></article>'}
function renderIndicators(){const items=summary.indicadores||[];if(!items.length){$('metrics').innerHTML='<p class="h-empty">No hay indicadores publicados para este embalse.</p>';return}const groups={};items.forEach(x=>{const g=variableInfo(x.variable)?.grupo;const k=GROUPS[g]?g:'otros';(groups[k]=groups[k]||[]).push(x)});$('metrics').innerHTML='<div class="h-indicators">'+GROUP_ORDER.filter(g=>groups[g]).map(g=>groups[g].map(x=>metricCard(x,GROUPS[g])).join('')).join('')+'</div>'}
function forecastHtml(p){const items=Object.entries(p&&p.rangos||{});return items.length?'<ul class="h-ranges">'+items.map(([k,r])=>'<li><span>'+esc(variableName(k))+'</span><strong>'+fmt(r[0],3)+' a '+fmt(r[1],3)+' <span class="h-unit">'+esc(unitLabel(variableInfo(k)?.unidad))+'</span></strong></li>').join('')+'</ul><p class="h-fine">Periodo '+esc(monthLabel(p.periodo||p.fecha))+' · '+esc(p.n_referencia??'—')+' meses de referencia. Los rangos se muestran tal como fueron publicados por HERMES; no se recalculan ni se interpretan como garantías.</p>':'<p class="h-muted">No hay rangos de pronóstico publicados.</p>'}
function renderSummaryTab(){$('synthesis').textContent=summary.sintesis||'Sin síntesis disponible.';$('forecast').innerHTML=forecastHtml(summary.pronostico);const q=summary.calidad_global||{};$('quality-global').innerHTML=dl([['Meses con escenas',fmt(q.meses_con_escenas,0)],['Meses válidos',fmt(q.meses_validos,0)],['Meses parciales',fmt(q.meses_parciales,0)],['Meses no válidos',fmt(q.meses_no_validos,0)],['Cobertura válida mediana',q.cobertura_valida_mediana_pct==null?'—':fmt(q.cobertura_valida_mediana_pct,1)+' %'],['Espejo de agua mediano (meses válidos)',q.area_agua_s2_mediana_validos_km2==null?'—':fmt(q.area_agua_s2_mediana_validos_km2,2)+' km²'],['Área de la cuenca aportante',q.cuenca_km2==null?'—':fmt(q.cuenca_km2,1)+' km²'],['Resolución espacial',q.escala_m==null?'—':fmt(q.escala_m,0)+' m']]);renderIndicators()}
function renderYearOverview(){const recs=(monthly.registros||[]).filter(r=>inYear(r.fecha));const c=k=>recs.filter(r=>r.calidad===k).length;const months=new Set(recs.map(r=>String(r.fecha).slice(0,7))).size;const hist=(alerts.historico||[]).filter(a=>inYear(a.fecha)).length;const lay=new Set(layers.filter(l=>inYear(l.fecha)).map(l=>l.fecha.slice(0,7))).size;const ent=(bitacora.entradas||[]).filter(e=>inYear(e.fecha));const ev=sum(ent,'evaluados');$('year-title').textContent=year==='todos'?'Todo el periodo publicado':'Año '+year;$('year-overview').innerHTML=cells([['Meses con registros',months],['Registros válidos',c('valido')],['Registros parciales',c('parcial')],['Registros no válidos',c('no_valido')],['Alertas históricas',hist],['Meses con capas',lay],['Pronósticos verificados',ev?sum(ent,'aciertos')+' / '+ev:'—']])}
/* Series */
function populateYears(){const ys=new Set();(monthly.registros||[]).forEach(r=>ys.add(String(r.fecha).slice(0,4)));layers.forEach(l=>ys.add(String(l.fecha).slice(0,4)));const list=[...ys].filter(y=>/^[0-9]{4}$/.test(y)).sort().reverse();if(year!=='todos'&&!list.includes(year))year='todos';$('year').innerHTML='<option value="todos">Todos los años</option>'+list.map(y=>'<option value="'+y+'">'+y+'</option>').join('');$('year').value=year}
function populateVariables(){const recs=monthly.registros||[];const every=[...new Set(recs.map(r=>r.variable))];const pub=every.filter(v=>PUBLIC_VARS.includes(v));const ids=authed||!pub.length?every:pub;const more=$('series-more');if(more){more.hidden=authed||ids.length===every.length;more.innerHTML='Modo explorador: se muestran '+ids.length+' de '+every.length+' variables. <a href="/login">Inicie sesión</a> para consultar todas, descargar CSV y ver el detalle por escena.'}const byGroup={};ids.forEach(id=>{const g=variableInfo(id)?.grupo;const k=GROUPS[g]?g:'otros';(byGroup[k]=byGroup[k]||[]).push(id)});const prev=$('variable').value;$('variable').innerHTML=GROUP_ORDER.filter(g=>byGroup[g]).map(g=>'<optgroup label="'+esc(GROUPS[g])+'">'+byGroup[g].map(id=>'<option value="'+esc(id)+'">'+esc(variableName(id))+' · '+esc(unitLabel(recs.find(r=>r.variable===id)?.unidad))+'</option>').join('')+'</optgroup>').join('');$('variable').value=[prev,query.get('variable'),'ndti_mediana',ids[0]].find(v=>v&&ids.includes(v))||''}
const COLS=[['fecha','Mes'],['valor','Valor'],['calidad','Calidad'],['cobertura_pct','Cobertura válida'],['n_escenas','Escenas'],['tipo_dato','Tipo de dato'],['fuente','Fuente'],['version','Versión'],['nota','Nota']];
function cellFor(r,k,scene){const v=r[k];if(k==='fecha')return '<td><time datetime="'+esc(v)+'">'+esc(scene?v:monthLabel(v))+'</time></td>';if(k==='valor')return '<td class="u-number">'+fmt(v,4)+'</td>';if(k==='unidad')return '<td>'+esc(unitLabel(v))+'</td>';if(k==='calidad')return '<td>'+qualityChip(v)+'</td>';if(k==='cobertura_pct')return '<td class="u-number">'+(v==null?'—':fmt(v,1)+' %')+'</td>';if(k==='n_escenas')return '<td class="u-number">'+fmt(v,0)+'</td>';if(k==='tipo_dato')return '<td>'+(isUncalibrated(r)?estimatedChip():esc(TYPE[v]||v||'—'))+'</td>';if(k==='fuente')return '<td class="h-wrap h-fine" title="'+esc(v)+'">'+esc(shortSource(v)||'—')+'</td>';if(k==='nota')return '<td class="h-wrap h-fine">'+esc(v||'—')+'</td>';return '<td>'+esc(v??'—')+'</td>'}
const NUM_COLS=['valor','cobertura_pct','n_escenas'];
const headFor=(unit,scene)=>COLS.map(([k,l],i)=>'<th scope="col"'+(NUM_COLS.includes(k)?' class="u-number"':'')+'>'+(scene&&!i?'Fecha':l)+(k==='valor'&&unit?' ('+esc(unitLabel(unit))+')':'')+'</th>').join('');
const rowFor=(r,scene)=>'<tr class="h-row-'+esc(r.calidad)+'">'+COLS.map(([k])=>cellFor(r,k,scene)).join('')+'</tr>';
function drawChart(records,variable){if(!records.length){$('chart').innerHTML='<p class="h-empty">No hay registros de esta variable en '+esc(periodLabel())+'.</p>';return}const plotted=records.filter(isPlotted);if(!plotted.length){$('chart').innerHTML='<p class="h-empty">Todos los registros de este periodo son no válidos; no se grafican.</p>';return}const vals=plotted.map(r=>Number(r.valor));let min=Math.min(...vals),max=Math.max(...vals);if(min===max){const d=Math.abs(min)*.1||1;min-=d;max+=d}const pad=(max-min)*.08;min-=pad;max+=pad;const span=max-min;const W=900,H=300,L=70,R=22,T=30,B=40,n=records.length;const x=i=>L+(n<2?(W-L-R)/2:i*(W-L-R)/(n-1));const y=v=>T+(max-v)*(H-T-B)/span;const digits=span<.05?4:span<1?3:span<100?2:1;let g='';for(let i=0;i<5;i++){const yy=T+i*(H-T-B)/4;g+='<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" class="h-grid-line"/><text x="'+(L-10)+'" y="'+(yy+4)+'" text-anchor="end">'+fmt(max-i*span/4,digits)+'</text>'}let prevYear='';records.forEach((r,i)=>{const yr=String(r.fecha).slice(0,4);if(yr!==prevYear){const xx=i?(x(i)+x(i-1))/2:L;if(i)g+='<line x1="'+xx+'" y1="'+(T-18)+'" x2="'+xx+'" y2="'+(H-B)+'" class="h-year-line"/>';g+='<text x="'+(xx+6)+'" y="'+(T-12)+'" class="h-year-label">'+yr+'</text>';prevYear=yr}});const step=Math.max(1,Math.ceil(n/14));let labels='';records.forEach((r,i)=>{if(i%step===0)labels+='<text x="'+x(i)+'" y="'+(H-B+22)+'" text-anchor="middle">'+(MONTHS[Number(String(r.fecha).slice(5,7))-1]||'')+'</text>'});let solid='',dashed='',pts='',last=null;records.forEach((r,i)=>{if(!isPlotted(r)){last=null;return}const px=x(i).toFixed(1),py=y(Number(r.valor)).toFixed(1);if(last){const seg='M'+last[0]+','+last[1]+'L'+px+','+py;if(last[2]==='valido'&&r.calidad==='valido')solid+=seg;else dashed+=seg}const tip=monthLabel(r.fecha)+': '+fmt(r.valor,4)+' '+unitLabel(r.unidad)+' · '+(QUALITY[r.calidad]?.[0]||r.calidad);pts+='<circle cx="'+px+'" cy="'+py+'" r="'+(r.calidad==='valido'?4.5:5)+'" class="'+(r.calidad==='valido'?'h-pt-valid':'h-pt-partial')+'"><title>'+esc(tip)+'</title></circle>';last=[px,py,r.calidad]});$('chart').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Serie mensual de '+esc(variableName(variable))+' en '+esc(periodLabel())+'">'+g+labels+'<path d="'+solid+'" class="h-line"/><path d="'+dashed+'" class="h-line-dash"/>'+pts+'<line class="h-guide" x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'"/></svg><div class="h-tip" hidden></div>';chartInteract(records,x,y,W,H,T)}
function chartInteract(records,x,y,W,H,T){const host=$('chart'),svg=host.querySelector('svg'),tip=host.querySelector('.h-tip'),guide=svg.querySelector('.h-guide');if(!svg)return;svg.setAttribute('tabindex','0');svg.setAttribute('aria-describedby','chart-help');let cur=null;const P=records.map((r,i)=>({x:x(i),y:isPlotted(r)?y(Number(r.valor)):null,r}));
 const show=i=>{cur=i;const p=P[i];guide.setAttribute('x1',p.x);guide.setAttribute('x2',p.x);guide.classList.add('on');svg.querySelectorAll('circle.on').forEach(c=>c.classList.remove('on'));if(p.y!=null){const c=[...svg.querySelectorAll('circle')].find(c=>Math.abs(Number(c.getAttribute('cx'))-p.x)<.5);if(c)c.classList.add('on')}tip.innerHTML='<strong>'+esc(monthLabel(p.r.fecha))+'</strong><span>'+(p.y==null?'Sin dato válido':esc(fmt(p.r.valor,4))+' '+esc(unitLabel(p.r.unidad)))+'</span><span class="h-tip-q">'+esc(QUALITY[p.r.calidad]?.[0]||p.r.calidad||'')+'</span>';tip.hidden=false;const box=svg.getBoundingClientRect(),hb=host.getBoundingClientRect();tip.style.left=(box.left-hb.left+host.scrollLeft+p.x*box.width/W)+'px';tip.style.top=(box.top-hb.top+(p.y??T)*box.height/H)+'px';$('chart-live').textContent=monthLabel(p.r.fecha)+': '+(p.y==null?'sin dato válido':fmt(p.r.valor,4)+' '+unitLabel(p.r.unidad))};
 const hide=()=>{cur=null;tip.hidden=true;guide.classList.remove('on');svg.querySelectorAll('circle.on').forEach(c=>c.classList.remove('on'))};
 const near=cx=>{const box=svg.getBoundingClientRect();const px=(cx-box.left)*W/box.width;let best=0;P.forEach((p,i)=>{if(Math.abs(p.x-px)<Math.abs(P[best].x-px))best=i});return best};
 svg.addEventListener('mousemove',e=>show(near(e.clientX)));svg.addEventListener('mouseleave',hide);svg.addEventListener('blur',hide);
 svg.addEventListener('touchstart',e=>show(near(e.touches[0].clientX)),{passive:true});svg.addEventListener('touchmove',e=>show(near(e.touches[0].clientX)),{passive:true});
 svg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const d=e.key==='ArrowRight'?1:-1;show(Math.min(P.length-1,Math.max(0,cur==null?(d>0?0:P.length-1):cur+d)))}else if(e.key==='Home'){e.preventDefault();show(0)}else if(e.key==='End'){e.preventDefault();show(P.length-1)}else if(e.key==='Escape')hide()})}
function renderSeries(){const variable=$('variable').value;const info=variableInfo(variable)||{};const all=(monthly.registros||[]).filter(r=>r.variable===variable).sort((a,b)=>String(a.fecha).localeCompare(String(b.fecha)));const records=all.filter(r=>inYear(r.fecha));const sample=records[0]||all[0]||{};$('series-title').textContent=variable?variableName(variable):'Serie mensual';$('series-sub').textContent='Serie mensual · '+(year==='todos'?'todos los años':'año '+year)+(sample.unidad?' · '+unitLabel(sample.unidad):'');let about='';if(info.simple)about+='<p>'+esc(info.simple)+'</p>';const meta=[];if(info.formula)meta.push('Fórmula: '+esc(info.formula));if(info.referencia)meta.push('Referencia: '+esc(info.referencia));const t=sample.tipo_dato||info.tipo_dato;if(t)meta.push('Tipo de dato: '+esc(TYPE[t]||t));if(meta.length)about+='<p class="h-fine">'+meta.join(' · ')+'</p>';if(isUncalibrated(sample)||info.tipo_dato==='estimado_no_calibrado')about+='<p class="u-notice"><strong>Estimado, sin calibrar.</strong> Convertido con coeficientes de literatura y sin muestras de campo: indica un orden de magnitud, no una medición calibrada en mg/L o FNU.</p>';if(isRelativeIndex(variable))about+='<p class="u-notice"><strong>Indicador relativo.</strong> NDTI y los demás índices espectrales no equivalen a concentración de sedimentos.</p>';$('variable-about').innerHTML=about;$('variable-about').hidden=!about;const count=k=>records.filter(r=>r.calidad===k).length;const lastValid=[...records].reverse().find(r=>r.calidad==='valido'&&isPlotted(r));$('series-stats').innerHTML=cells([['Registros',records.length],['Válidos',count('valido')],['Parciales',count('parcial')],['No válidos (sin graficar)',count('no_valido')],['Último valor válido',lastValid?fmt(lastValid.valor,4)+' <span class="h-unit">'+esc(monthLabel(lastValid.fecha))+'</span>':'—']]);drawChart(records,variable);$('monthly-head').innerHTML=headFor(sample.unidad,false);$('rows').innerHTML=records.length?records.slice().reverse().map(r=>rowFor(r,false)).join(''):emptyRow(COLS.length,'No hay registros mensuales de esta variable en '+periodLabel()+'.');renderScenes()}
function renderScenes(){const variable=$('variable').value;$('scene-head').innerHTML=headFor((monthly.registros||[]).find(r=>r.variable===variable)?.unidad,true);if(sceneSeries===null){$('scene-count').textContent='Cargando…';$('scene-rows').innerHTML=emptyRow(COLS.length,'Consultando registros por escena…');return}const recs=sceneSeries.registros||[];if(!recs.length){$('scene-count').textContent='No publicados';$('scene-rows').innerHTML=emptyRow(COLS.length,'HERMES no publica registros por escena para este embalse.');return}const rows=recs.filter(r=>r.variable===variable&&inYear(r.fecha)).sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));$('scene-count').textContent=rows.length+' registros · '+(year==='todos'?'todos los años':year);$('scene-rows').innerHTML=rows.length?rows.map(r=>rowFor(r,true)).join(''):emptyRow(COLS.length,'No hay registros por escena para esta variable en '+periodLabel()+'.')}
/* Mapa */
function populateLayerDates(){const sel=$('layer-date');const prev=sel.value;const dates=[...new Set(layers.filter(x=>inYear(x.fecha)).map(x=>x.fecha.slice(0,7)))].sort().reverse();if(!dates.length){sel.innerHTML='<option value="">Sin capas en '+esc(year==='todos'?'el periodo':year)+'</option>';sel.disabled=true;return}sel.disabled=false;const years=[...new Set(dates.map(d=>d.slice(0,4)))];sel.innerHTML=years.map(y=>'<optgroup label="'+y+'">'+dates.filter(d=>d.startsWith(y)).map(d=>'<option value="'+d+'">'+esc(monthLabel(d))+'</option>').join('')+'</optgroup>').join('');sel.value=dates.includes(prev)?prev:dates[0]}
function ensureMap(){if(!summary||activeTab!=='mapa')return;if(!map||mapReservoir!==reservoir){setupMap()}else{map.invalidateSize()}}
function setupMap(){
 if(!window.L){$('map').textContent='No fue posible cargar el visor cartográfico.';return}
 if(map){map.remove();map=null;overlay=null;boundaryLayer=null;watershedLayer=null;polygonLayer=null;damLayer=null}
 mapReservoir=reservoir;
 map=L.map('map',{scrollWheelZoom:false});
 const base=mapBase==='sat'
  ?L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Fondo: Esri, Maxar, Earthstar Geographics'})
  :L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{maxZoom:19,subdomains:'abcd',attribution:'© OpenStreetMap · © CARTO'});
 base.addTo(map);
 L.control.scale({imperial:false}).addTo(map);
 const extent=Array.isArray(summary.embalse.limites)&&summary.embalse.limites.length===2?summary.embalse.limites:layers.find(x=>Array.isArray(x.limites)&&x.limites.length===2)?.limites;
 const center=summary.embalse.presa;
 // Leaflet needs a view before vector layers are added; HERMES does not always publish embalse.limites.
 if(extent){map.fitBounds([[extent[0][0],extent[0][1]],[extent[1][0],extent[1][1]]])}else if(Array.isArray(center)&&center.length===2){map.setView(center,12)}else{map.setView([4.6,-74.1],6)}
 if(showDomain&&domain)boundaryLayer=L.geoJSON(domain,{style:{color:'#fff',weight:1.7,dashArray:'4 4',fill:false}}).addTo(map);
 if(showWatershed&&watershed)watershedLayer=L.geoJSON(watershed,{style:{color:'#f2a600',weight:2,fill:false}}).addTo(map);
 const dam=summary.embalse.presa;
 if(showDam&&Array.isArray(dam)&&dam.length===2)damLayer=L.circleMarker(dam,{radius:6,color:'#fff',weight:2,fillColor:'#a5433a',fillOpacity:1}).bindTooltip('Presa').addTo(map);
 loadLayer($('layer').value);
}
function updateLayerLegend(kind){
 const item=layerLegends[kind]||{};
 if(kind==='rgb'){$('layer-legend').innerHTML='<b>Color natural</b> · bandas '+esc((item.bandas||['B04','B03','B02']).join(', '));return}
 const palette=Array.isArray(item.paleta)?item.paleta:[];
 $('layer-legend').innerHTML=palette.length?'<b>'+esc(item.etiqueta||kind.toUpperCase())+'</b><div class="h-gradient" style="background:linear-gradient(90deg,'+palette.map(esc).join(',')+')"></div><div class="h-gradient-scale"><span>'+esc(item.min??'')+'</span><span>'+esc(item.max??'')+'</span></div>':'';
}
async function loadLayer(kind){
 $('layer-help').textContent=PRODUCTS[kind]||'';
 if(!map)return;
 const period=$('layer-date').value;
 const layer=layers.find(x=>x.capa===kind&&x.fecha.slice(0,7)===period);
 if(overlay){map.removeLayer(overlay);overlay=null}
 if(polygonLayer){map.removeLayer(polygonLayer);polygonLayer=null}
 const download=$('download-polygon');download.hidden=true;
 if(!layer){$('layer-legend').innerHTML='';$('layer-status').textContent=period?'No hay una capa '+kind.toUpperCase()+' para el mes seleccionado.':'No hay capas publicadas en '+periodLabel()+'.';return}
 const bounds=[[layer.limites[0][0],layer.limites[0][1]],[layer.limites[1][0],layer.limites[1][1]]];
 overlay=L.imageOverlay(layer.url,bounds,{opacity:layerOpacity,interactive:false,alt:kind+' '+period}).addTo(map);
 map.fitBounds(bounds);updateLayerLegend(kind);
 let polygonNote=showWater?'Sin polígono mensual publicado para este periodo.':'Contorno del agua desactivado.';
 const polygon=(monthlyPolygons?.poligonos||[]).find(p=>p.periodo_id===period);
 download.hidden=!(polygon&&polygon.calidad!=='no_valido');if(!download.hidden){download.href=API+reservoir+'/poligono/'+period+'.geojson';download.textContent='Descargar contorno '+monthLabel(period)+' (GeoJSON)'}
 const targetMap=map,targetReservoir=reservoir;
 const status=()=>kind.toUpperCase()+' · '+layer.fecha+' · '+(kind==='ndti'?'Indicador relativo, sin calibrar':kind==='sst'?'Estimado, sin calibrar':'Capa publicada por HERMES')+' · '+polygonNote;
 $('layer-status').textContent=status();
 if(showWater&&polygon&&polygon.calidad!=='no_valido'){
  try{
   const geo=await get(reservoir+'/poligono/'+period+'.geojson');
   if(map!==targetMap||reservoir!==targetReservoir||$('layer-date').value!==period)return;
   if(geo?.type==='FeatureCollection'){
    polygonLayer=L.geoJSON(geo,{style:{color:'#00e5ff',weight:1.6,fill:false}}).addTo(map);
    polygonNote='Contorno del agua '+(QUALITY[polygon.calidad]?.[0]||polygon.calidad).toLowerCase()+'.';
   }
  }catch{polygonNote='El contorno mensual no está disponible para este periodo.'}
  if(map===targetMap&&$('layer-date').value===period)$('layer-status').textContent=status();
 }
}
function renderPolygons(){const items=(monthlyPolygons?.poligonos||[]).filter(p=>inYear(p.fecha||p.periodo_id)).slice().sort((a,b)=>String(b.periodo_id).localeCompare(String(a.periodo_id)));const months=new Set(layers.map(l=>l.fecha.slice(0,7)));$('polygon-rows').innerHTML=items.length?items.map(p=>'<tr class="h-row-'+esc(p.calidad)+'"><td><time datetime="'+esc(p.periodo_id)+'">'+esc(monthLabel(p.periodo_id))+'</time></td><td class="u-number">'+(p.area_km2==null?'—':fmt(p.area_km2,2)+' km²')+'</td><td>'+qualityChip(p.calidad)+'</td><td>'+(months.has(p.periodo_id)?'<button type="button" class="h-link-button" data-period="'+esc(p.periodo_id)+'" aria-label="Ver en el mapa el contorno de '+esc(monthLabel(p.periodo_id))+'">Ver en el mapa</button>':'<span class="h-fine">Sin capa</span>')+'</td></tr>').join(''):emptyRow(4,'No hay polígonos mensuales publicados en '+periodLabel()+'.')}
/* Alertas */
function alertCard(a){return '<article class="h-alert h-level-'+esc(a.nivel)+'"><div class="h-chips">'+levelChip(a.nivel)+'<span class="h-fine">'+esc(variableName(a.variable))+' · <time>'+esc(a.fecha||'')+'</time></span></div><p>'+esc(a.mensaje||'')+'</p></article>'}
function renderAlerts(){const m=alerts.metodo||{};const active=alerts.activas||alerts.alertas||[];const all=alerts.historico||[];const hist=all.filter(a=>inYear(a.fecha)).sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));$('alerts-badge').textContent=active.length?String(active.length):'';$('alerts-badge').hidden=!active.length;$('alerts-stats').innerHTML=cells([['Alertas activas',active.length],['Históricas en '+(year==='todos'?'el periodo':year),hist.length],['Nivel atención',hist.filter(a=>a.nivel==='atencion').length],['Nivel alerta',hist.filter(a=>a.nivel==='alerta').length]]);$('alerts-active').innerHTML=active.length?'<div class="h-alert-list">'+active.map(alertCard).join('')+'</div>':'<p class="h-ok-note">No hay alertas activas para este embalse.</p>';$('alerts-method').innerHTML=m.nombre?dl([['Método',esc(m.nombre)],['Fórmula','<code>'+esc(m.formula||'—')+'</code>'],['Umbral de atención publicado',esc(m.umbral_atencion??'—')],['Umbral de alerta publicado',esc(m.umbral_alerta??'—')],['Base de referencia',esc(m.base||'—')],['Observaciones mínimas',esc(m.n_minimo??'—')],['Referencia',esc(m.referencia||'—')]],'h-dl-one')+(m.nota?'<p class="h-fine">'+esc(m.nota)+'</p>':''):'<p class="h-muted">HERMES no publicó el método de alertas para este embalse.</p>';$('alerts-rows').innerHTML=hist.length?hist.map(a=>'<tr><td><time datetime="'+esc(a.fecha)+'">'+esc(a.fecha)+'</time></td><td>'+esc(variableName(a.variable))+'</td><td class="u-number">'+fmt(a.valor,4)+' '+esc(unitLabel(a.unidad))+'</td><td class="u-number">'+fmt(a.z_robusto,2)+'</td><td>'+levelChip(a.nivel)+'</td><td class="h-wrap">'+esc(a.mensaje||'')+'</td></tr>').join(''):emptyRow(6,'No hay alertas históricas en '+periodLabel()+'.')}
/* Bitácora */
function renderBitacora(){const d=bitacora.desempeno||{};const m=bitacora.metodo||{};const ent=(bitacora.entradas||[]).filter(e=>inYear(e.fecha)).sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));const ev=sum(ent,'evaluados');$('log-stats').innerHTML=cells([['Aciertos publicados',esc(d.aciertos??'—')+' / '+esc(d.evaluaciones??'—')],['Tasa de acierto publicada',d.tasa==null?'—':fmt(Number(d.tasa)*100,1)+' %'],['Verificaciones en '+(year==='todos'?'el periodo':year),ev?sum(ent,'aciertos')+' / '+ev:'—'],['Meses en bitácora',ent.length]]);$('log-forecast').innerHTML=forecastHtml(bitacora.pronostico||summary.pronostico);$('log-method').innerHTML=m.nombre?dl([['Método',esc(m.nombre)],['Fórmula','<code>'+esc(m.formula||'—')+'</code>'],['Referencia',esc(m.referencia||'—')]],'h-dl-one')+(m.nota?'<p class="h-fine">'+esc(m.nota)+'</p>':''):'<p class="h-muted">Método no publicado.</p>';$('log-rows').innerHTML=ent.length?ent.map(e=>{const vars=[...new Set([...Object.keys(e.observado||{}),...Object.keys(e.esperado||{})])];const det=vars.map(v=>{const o=(e.observado||{})[v],r=(e.esperado||{})[v],ok=(e.verificacion||{})[v];return '<li><span>'+esc(variableName(v))+'</span><span class="u-number">'+fmt(o,4)+'</span>'+(Array.isArray(r)?'<span class="h-fine">esperado '+fmt(r[0],3)+' a '+fmt(r[1],3)+'</span>':'')+(ok===true?chip('Dentro de lo esperado','ok'):ok===false?chip('Fuera de lo esperado','warn'):chip('Sin verificar','neutral'))+'</li>'}).join('');return '<tr><td><time datetime="'+esc(e.fecha)+'">'+esc(monthLabel(e.fecha))+'</time></td><td class="h-wrap"><ul class="h-checks">'+det+'</ul></td><td class="u-number">'+(e.evaluados?esc(e.aciertos)+' / '+esc(e.evaluados):'—')+'</td><td class="h-wrap h-fine">'+esc(e.texto||'')+'</td></tr>'}).join(''):emptyRow(4,'No hay entradas de bitácora en '+periodLabel()+'.')}
/* Cuenca y clasificador */
function renderForest(){const rows=(forest.perdida_anual||[]).slice().sort((a,b)=>a.anio-b.anio);const am=(forest.alertas_mensuales||[]).filter(a=>inYear(a.mes)).sort((a,b)=>String(b.mes).localeCompare(String(a.mes)));const sel=year==='todos'?rows[rows.length-1]:rows.find(r=>String(r.anio)===year);$('forest-stats').innerHTML=cells([['Bosque en 2000',forest.bosque_2000_ha==null?'—':fmt(forest.bosque_2000_ha,0)+' ha'],['Pérdida acumulada'+(rows.length?' '+rows[0].anio+'–'+rows[rows.length-1].anio:''),rows.length?fmt(sum(rows,'ha'),1)+' ha':'—'],['Pérdida en '+(year==='todos'?(sel?sel.anio:'el último año'):year),sel?fmt(sel.ha,1)+' ha':'— <span class="h-unit">sin dato publicado</span>'],['Alertas de deforestación en '+(year==='todos'?'el periodo':year),am.length?fmt(sum(am,'ha'),1)+' ha':'—']]);$('forest-total').textContent='Fuente: '+(forest.fuente_perdida||'no informada')+(forest.bosque_definicion?' · Bosque: '+forest.bosque_definicion:'');if(rows.length){const W=900,H=220,L=56,R=12,T=16,B=30,max=Math.max(...rows.map(r=>Number(r.ha)||0))||1,bw=(W-L-R)/rows.length;let svg='';for(let i=0;i<4;i++){const yy=T+i*(H-T-B)/3;svg+='<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" class="h-grid-line"/><text x="'+(L-8)+'" y="'+(yy+4)+'" text-anchor="end">'+fmt(max-i*max/3,0)+'</text>'}rows.forEach((r,i)=>{const h=(Number(r.ha)||0)*(H-T-B)/max,xx=L+i*bw+bw*.15;const on=year==='todos'||String(r.anio)===year;svg+='<rect x="'+xx.toFixed(1)+'" y="'+(H-B-h).toFixed(1)+'" width="'+(bw*.7).toFixed(1)+'" height="'+h.toFixed(1)+'" class="h-bar-rect'+(on?' h-on':'')+'"><title>'+r.anio+': '+fmt(r.ha,1)+' ha</title></rect>';if(i%Math.ceil(rows.length/12)===0||i===rows.length-1)svg+='<text x="'+(xx+bw*.35).toFixed(1)+'" y="'+(H-10)+'" text-anchor="middle">'+r.anio+'</text>'});$('forest-chart').innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Pérdida anual de bosque en la cuenca aportante, en hectáreas">'+svg+'</svg>'}else $('forest-chart').innerHTML='<p class="h-empty">No hay datos de pérdida de bosque.</p>';$('forest-rows').innerHTML=am.length?am.map(a=>'<tr><td><time datetime="'+esc(a.mes)+'">'+esc(monthLabel(a.mes))+'</time></td><td class="u-number">'+fmt(a.ha,1)+' ha</td></tr>').join(''):emptyRow(2,'No hay alertas de deforestación publicadas en '+periodLabel()+'.');$('forest-alert-source').textContent=forest.fuente_alertas?'Fuente: '+forest.fuente_alertas:''}
function renderClassifier(){const d=classifier||{};if(!d.modelo){$('classifier').innerHTML='<p class="h-muted">No hay métricas de clasificador publicadas.</p>';return}const pct=v=>v==null?'—':fmt(Number(v)*100,2)+' %';const imp=Object.entries(d.importancia_relativa||{}).sort((a,b)=>b[1]-a[1]);const train=d.meses_entrenamiento||[];$('classifier').innerHTML='<div class="h-chips"><strong>'+esc(d.modelo)+'</strong>'+(d.estado?chip(d.estado==='aceptado'?'Aceptado':d.estado,d.estado==='aceptado'?'ok':'warn',d.criterio):'')+'</div>'+dl([['Exactitud global',pct(d.exactitud_global)],['Kappa',fmt(d.kappa,4)],['IoU RF–NDWI (mediana)',fmt(d.iou_rf_ndwi_mediana,4)],['Espejo de agua RF / NDWI (mediana)',fmt(d.area_rf_mediana_km2,2)+' / '+fmt(d.area_ndwi_mediana_km2,2)+' km²'],['Muestras de entrenamiento / prueba',fmt(d.n_entrenamiento,0)+' / '+fmt(d.n_prueba,0)],['Meses de entrenamiento',train.length?train.length+' ('+esc(train[0])+' a '+esc(train[train.length-1])+')':'—'],['Criterio de aceptación',esc(d.criterio||'—')]])+(imp.length?'<p class="h-subtitle">Importancia relativa de las bandas</p><ul class="h-bars">'+imp.map(([k,v])=>'<li><span>'+esc(k)+'</span><span class="h-bar"><i style="width:'+Math.max(2,Math.min(100,Number(v)*100/imp[0][1])).toFixed(1)+'%"></i></span><span class="u-number">'+fmt(Number(v)*100,1)+' %</span></li>').join('')+'</ul>':'')+(d.limitacion?'<p class="u-notice"><strong>Limitación.</strong> '+esc(d.limitacion)+'</p>':'')}
function renderGlossary(){if(!catalog)return;const block=(title,obj,label)=>Object.keys(obj||{}).length?'<p class="h-subtitle">'+esc(title)+'</p>'+dl(Object.entries(obj).map(([k,v])=>[label(k),esc(v)]),'h-dl-one'):'';$('glossary').innerHTML=block('Calidad',catalog.valores_calidad,k=>QUALITY[k]?.[0]||k)+block('Niveles publicados',catalog.niveles,k=>LEVEL[k]?.[0]||k)+block('Tipos de dato',catalog.valores_tipo_dato,k=>TYPE[k]||k)}
function renderYearDependent(){renderYearOverview();renderSeries();populateLayerDates();renderPolygons();renderAlerts();renderBitacora();renderForest();if(map&&mapReservoir===reservoir&&activeTab==='mapa')loadLayer($('layer').value)}
function clearContent(){$('content').hidden=true}
async function loadReservoir(id){const seq=++loadSeq;reservoir=id;$('reservoir').value=id;updateUrl();note('Consultando resultados publicados…');document.body.classList.add('h-loading');let data;
 try{if(!catalog){catalog=await get('catalogo');$('reservoir').innerHTML=(catalog.embalses||[]).filter(e=>ENABLED.includes(e.id)).map(e=>'<option value="'+esc(e.id)+'">'+esc(e.nombre)+' · '+esc(e.region)+'</option>').join('');$('reservoir').value=id;renderGlossary()}
  data=await Promise.all([get(id+'/resumen.json'),get(id+'/serie_mensual.json').catch(()=>({registros:[]})),get(id+'/alertas.json').catch(()=>({activas:[],historico:[]})),get(id+'/capas.json').catch(()=>({capas:[]})),get('estado').catch(()=>({})),get(id+'/bitacora.json').catch(()=>({})),get(id+'/clasificador.json').catch(()=>({})),get(id+'/cuenca_bosque.json').catch(()=>({})),get(id+'/dominio.geojson').catch(()=>null),get(id+'/cuenca.geojson').catch(()=>null),get(id+'/poligonos.json').catch(()=>null)]);
 }catch(e){if(seq!==loadSeq)return;document.body.classList.remove('h-loading');note('No se pudieron actualizar los resultados publicados. Intente más tarde.','warning');summary=null;clearContent();return}
 if(seq!==loadSeq)return;
 const [s,m,a,l,state,log,rf,bf,geo,basin,polygons]=data;summary=s;monthly=m||{registros:[]};alerts=a||{};layers=l.capas||[];layerLegends=l.leyendas||{};bitacora=log||{};classifier=rf||{};forest=bf||{};domain=geo;watershed=basin;monthlyPolygons=polygons;sceneSeries=null;mapReservoir=null;
 document.body.classList.remove('h-loading');$('content').hidden=false;
 try{drawSummary();populateYears();populateVariables();renderSummaryTab();renderClassifier();renderYearDependent();note(state.exito===false?'La fuente informó una actualización pendiente. Se conservan los últimos datos consultados.':'',state.exito===false?'warning':'')}catch(e){console.error(e);note('Algunos resultados publicados no se pudieron mostrar.','warning')}
 $('demo-banner').hidden=!((summary.indicadores||[]).some(x=>DEMO_TYPES.includes(x.tipo_dato))||(monthly.registros||[]).some(r=>DEMO_TYPES.includes(r.tipo_dato)));
 drawOverview(seq).catch(()=>{$('overview-note').textContent='No fue posible cargar el contorno del embalse.'});
 if(activeTab==='mapa')ensureMap();
 get(id+'/serie_escena.json').catch(()=>({registros:[]})).then(sc=>{if(seq!==loadSeq)return;sceneSeries=sc||{registros:[]};renderScenes()});
}
$('tablist').addEventListener('click',e=>{const b=e.target.closest('[role=tab]');if(b){showTab(b.dataset.tab,false,true);b.scrollIntoView({block:'nearest',inline:'nearest'})}});
$('tablist').addEventListener('keydown',e=>{const i=TABS.indexOf(activeTab);let n=null;if(e.key==='ArrowRight')n=TABS[(i+1)%TABS.length];if(e.key==='ArrowLeft')n=TABS[(i+TABS.length-1)%TABS.length];if(e.key==='Home')n=TABS[0];if(e.key==='End')n=TABS[TABS.length-1];if(n){e.preventDefault();showTab(n,true)}});
window.addEventListener('hashchange',()=>showTab(tabFromHash()));window.addEventListener('popstate',()=>showTab(tabFromHash()));
document.addEventListener('click',e=>{const b=e.target.closest('[data-go-tab]');if(b){e.preventDefault();showTab(b.dataset.goTab,false,true);$('tablist').scrollIntoView({block:'start'})}});
$('reservoir').addEventListener('change',e=>loadReservoir(e.target.value));
$('year').addEventListener('change',e=>{year=e.target.value;updateUrl();if(summary)renderYearDependent()});
$('variable').addEventListener('change',renderSeries);
$('layer').addEventListener('change',e=>loadLayer(e.target.value));
$('layer-date').addEventListener('change',()=>loadLayer($('layer').value));
$('polygon-rows').addEventListener('click',e=>{const b=e.target.closest('[data-period]');if(!b)return;const p=b.dataset.period;if(!inYear(p)){year='todos';$('year').value='todos';updateUrl();renderYearDependent()}$('layer-date').value=p;if(map)loadLayer($('layer').value);$('map').scrollIntoView({behavior:'smooth',block:'center'})});
$('map-base').addEventListener('change',e=>{mapBase=e.target.value;if(map)setupMap()});
[['show-water','showWater'],['show-domain','showDomain'],['show-watershed','showWatershed'],['show-dam','showDam']].forEach(([id,key])=>$(id).addEventListener('change',e=>{if(key==='showWater')showWater=e.target.checked;if(key==='showDomain')showDomain=e.target.checked;if(key==='showWatershed')showWatershed=e.target.checked;if(key==='showDam')showDam=e.target.checked;if(map)setupMap()}));
$('layer-opacity').addEventListener('input',e=>{layerOpacity=Number(e.target.value);overlay?.setOpacity(layerOpacity);$('opacity-value').textContent=Math.round(layerOpacity*100)+' %'});
function applyMode(){document.body.dataset.mode=authed?'auth':'public';const b=$('mode-banner');b.innerHTML=authed
 ?'<span class="h-mode-badge h-mode-auth">Modo autenticado</span><span>Vista completa: todas las variables, detalle por escena, pronóstico, bitácora, clasificador, descargas y trazabilidad de modelos.</span><a href="/plataforma">Abrir el espacio del equipo</a>'
 :'<span class="h-mode-badge">Modo explorador</span><span>Información general publicada para Amaní y Betania. Inicie sesión para ver todas las variables, el pronóstico, la bitácora, el clasificador y las descargas.</span><a href="/login">Iniciar sesión</a>';
 if(summary){populateVariables();renderSeries()}}
function selectReservoir(id){if(!ENABLED.includes(id))return;if(id!==reservoir){loadReservoir(id)}else{$('reservoir').value=id;highlightOverview();$('overview-note').textContent='Embalse '+(summary?.embalse?.nombre||id)+' seleccionado. Los filtros y las pestañas muestran sus datos.'}}
function highlightOverview(){overviewLayers.forEach(([id,l])=>{if(l.setStyle&&!l.getRadius)l.setStyle(id===reservoir?{weight:3,fillOpacity:.28,color:'#00e5ff'}:{weight:2,fillOpacity:.15,color:'#9fdcff'})});document.querySelectorAll('#overview-list button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===reservoir)))}
async function drawOverview(seq){const box=$('overview-map');const list=(catalog&&catalog.embalses||[]).filter(e=>ENABLED.includes(e.id));$('overview-list').innerHTML=list.map(e=>'<button type="button" data-pick="'+esc(e.id)+'" aria-pressed="'+(e.id===reservoir)+'"><span class="h-swatch" aria-hidden="true"></span>'+esc(e.nombre||e.id)+'</button>').join('');
 if(!window.L){box.textContent='No fue posible cargar el mapa; use la lista para seleccionar el embalse.';return}
 if(!overview){overview=L.map(box,{scrollWheelZoom:false});L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Fondo: Esri, Maxar, Earthstar Geographics'}).addTo(overview);overview.setView([5.5,-74.9],11)}
 overviewLayers.forEach(([,l])=>overview.removeLayer(l));overviewLayers=[];const bounds=L.latLngBounds([]);
 const rgb=layers.filter(c=>c.capa==='rgb'&&Array.isArray(c.limites)).sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)))[0];
 if(rgb){const o=L.imageOverlay(rgb.url,rgb.limites,{opacity:.92,alt:'Imagen RGB publicada por HERMES '+rgb.fecha}).addTo(overview);overviewLayers.push([reservoir,o]);bounds.extend(rgb.limites)}
 const last=(monthlyPolygons?.poligonos||[]).filter(p=>p.calidad!=='no_valido'&&/^[0-9]{4}-[0-9]{2}$/.test(p.periodo_id)).sort((a,b)=>String(b.periodo_id).localeCompare(String(a.periodo_id)))[0];
 if(last){const geo=await get(reservoir+'/poligono/'+last.periodo_id+'.geojson').catch(()=>null);if(seq!==loadSeq)return;if(geo){const id=reservoir;const shape=L.geoJSON(geo,{style:{color:'#00e5ff',weight:3,fillColor:'#00b4d8',fillOpacity:.28}}).bindTooltip((summary.embalse?.nombre||id)+' · clic para seleccionar',{sticky:true}).addTo(overview);shape.on('click',()=>selectReservoir(id));shape.on('mouseover',()=>shape.setStyle({weight:4,fillOpacity:.4}));shape.on('mouseout',()=>highlightOverview());overviewLayers.push([id,shape]);if(shape.getBounds().isValid())bounds.extend(shape.getBounds())}}
 const dam=summary.embalse?.presa;if(Array.isArray(dam)&&dam.length===2){const m=L.circleMarker(dam,{radius:7,color:'#fff',weight:2,fillColor:'#0b6b66',fillOpacity:1}).bindTooltip('Presa · '+(summary.embalse?.nombre||reservoir)).addTo(overview);m.on('click',()=>selectReservoir(reservoir));overviewLayers.push([reservoir,m]);bounds.extend(dam)}
 if(bounds.isValid())overview.fitBounds(bounds,{padding:[16,16]});setTimeout(()=>overview.invalidateSize(),60);
 $('overview-note').textContent=(rgb?'Imagen RGB de '+monthLabel(rgb.fecha):'Sin imagen RGB publicada')+(last?' · contorno del agua de '+monthLabel(last.periodo_id):'')+'. Fuente: HERMES.';highlightOverview()}
$('overview-list').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b)selectReservoir(b.dataset.pick)});
$('download-csv').addEventListener('click',()=>{if(!authed)return;const v=$('variable').value;const rows=(monthly.registros||[]).filter(r=>r.variable===v&&inYear(r.fecha));const cols=['fecha','variable','valor','unidad','calidad','cobertura_pct','n_escenas','tipo_dato','version','fuente','nota'];const cell=t=>{t=t==null?'':String(t);return /[",;\\n]/.test(t)?'"'+t.replaceAll('"','""')+'"':t};const csv=[cols.join(','),...rows.map(r=>cols.map(c=>cell(r[c])).join(','))].join('\\n');const url=URL.createObjectURL(new Blob(['\\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='hermes-'+reservoir+'-'+v+'-'+year+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
applyMode();
fetch('/api/public/v1/sesion',{credentials:'same-origin',headers:{accept:'application/json'}}).then(r=>r.ok?r.json():null).then(d=>{authed=!!(d&&d.autenticado);applyMode()}).catch(()=>{});
showTab(tabFromHash());
loadReservoir(reservoir);
`;

const tab = (id: string, label: string, extra = '') => `<button type="button" role="tab" id="tab-${id}" data-tab="${id}" aria-controls="panel-${id}" aria-selected="false" tabindex="-1">${label}${extra}</button>`;
const cardHead = (title: string, text = '', titleId = '') => `<div class="h-card-head"><div><h2${titleId ? ` id="${titleId}"` : ''}>${title}</h2>${text ? `<p>${text}</p>` : ''}</div></div>`;

const body = `<div class="h-page">
<header class="h-head"><div><p class="u-kicker">Datos publicados · Observación satelital</p><h1>Observación satelital de embalses</h1><p class="h-lead">Indicadores, series históricas, capas geográficas y alertas publicadas por HERMES para los embalses Amaní (Central Miel I) y Betania, con su procedencia y calidad original.</p></div>
<form class="h-filters" aria-label="Filtros de consulta" onsubmit="return false"><label class="h-field">Embalse<select id="reservoir"><option value="amani">Amaní · Caldas</option><option value="betania">Betania · Huila</option></select></label><label class="h-field">Año<select id="year"><option value="todos">Todos los años</option></select></label></form></header>
<div class="h-mode" id="mode-banner" role="region" aria-label="Modo de consulta"></div>
<p id="notice" class="h-notice" role="status">Consultando resultados publicados…</p>
<div class="h-skel" aria-hidden="true"><div class="h-sk h-sk-hero"></div><div class="h-sk-row"><div class="h-sk"></div><div class="h-sk"></div><div class="h-sk"></div><div class="h-sk"></div></div><div class="h-sk h-sk-block"></div></div>
<div class="h-demo" id="demo-banner" role="note" hidden><span class="h-demo-badge">Datos de demostración</span> Parte de la información de este embalse es de demostración o simulada; no la use para decisiones operativas.</div>
<div id="content">
<section class="h-identity" aria-label="Estado del embalse"><div class="h-id-main"><span class="h-label">Embalse</span><strong id="reservoir-name">—</strong><span class="h-sub" id="reservoir-region"></span><span class="h-sub" id="reservoir-state"></span></div><div id="latest"><span class="h-label">Última escena</span><strong>—</strong></div><div id="latest-valid"><span class="h-label">Última escena válida</span><strong>—</strong></div><div id="generated"><span class="h-label">Actualización de la fuente</span><strong>—</strong></div></section>
<div class="h-tabs" role="tablist" id="tablist" aria-label="Secciones del visor">${tab('resumen', 'Resumen')}${tab('series', 'Series históricas')}${tab('mapa', 'Mapa y capas')}${tab('alertas', 'Alertas', '<span class="h-badge" id="alerts-badge" hidden></span>')}${tab('bitacora', 'Pronóstico y bitácora', '<span class="h-auth-tag" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Con acceso</span>')}${tab('cuenca', 'Cuenca y clasificador', '<span class="h-auth-tag" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Con acceso</span>')}</div>

<section class="h-panel" id="panel-resumen" role="tabpanel" aria-labelledby="tab-resumen" tabindex="0">
<article class="h-card h-block h-pick">${cardHead('Seleccione el embalse en el mapa', 'Imagen satelital, última composición RGB de HERMES y contorno del espejo de agua. Haga clic sobre el embalse: el filtro «Embalse» se sincroniza.')}<div class="h-card-body"><div id="overview-map" class="h-overview-map" role="application" aria-label="Mapa de selección de embalse"></div><div class="h-pick-foot"><div class="h-pick-list" id="overview-list" role="group" aria-label="Embalses disponibles"></div><p class="h-fine" id="overview-note"></p></div></div></article>
<div class="h-grid"><article class="h-card h-span-8">${cardHead('Síntesis publicada', 'Lectura del último mes evaluado, tal como la redacta HERMES.')}<div class="h-card-body"><p id="synthesis" class="h-synthesis"></p><p class="h-fine"><a href="#series" data-go-tab="series">Ver series históricas</a> · <a href="#mapa" data-go-tab="mapa">Ver mapa y capas</a></p></div></article>
<article class="h-card h-span-4">${cardHead('Pronóstico publicado', 'Línea base estadística para el próximo mes.')}<div class="h-card-body" id="forecast"></div></article></div>
<article class="h-card h-block">${cardHead('Todo el periodo publicado', 'Conteo de registros y productos disponibles según el año seleccionado.', 'year-title')}<div class="h-cells" id="year-overview"></div></article>
<article class="h-card h-block">${cardHead('Indicadores principales', 'Último valor publicado por variable, con su fecha, calidad, nivel y fuente.')}<div id="metrics"></div></article>
<article class="h-card h-block">${cardHead('Calidad de la observación', 'Resumen global publicado por HERMES para todo el periodo.')}<div class="h-card-body" id="quality-global"></div></article>
</section>

<section class="h-panel" id="panel-series" role="tabpanel" aria-labelledby="tab-series" tabindex="0" hidden>
<article class="h-card h-block"><div class="h-card-head"><div><h2 id="series-title">Serie mensual</h2><p id="series-sub"></p></div><label class="h-field">Variable<select id="variable"></select></label></div>
<p class="h-more" id="series-more" hidden></p><p class="h-series-actions" data-auth-only><button type="button" class="h-link-button" id="download-csv">Descargar CSV de la serie</button></p><div class="h-about" id="variable-about" hidden></div><div class="h-cells" id="series-stats"></div><div class="h-chart" id="chart"></div><p class="h-fine" id="chart-help">Pase el cursor o el dedo sobre la gráfica para ver cada mes; con el teclado, enfoque la gráfica y use las flechas.</p><p class="u-sr-only h-sr" id="chart-live" aria-live="polite"></p>
<p class="h-legend"><span><span class="h-key h-key-valid"></span>Válido</span><span><span class="h-key h-key-partial"></span>Parcial (marcador hueco y trazo punteado)</span><span>Los registros no válidos no se grafican.</span></p></article>
<article class="h-card h-block">${cardHead('Registros mensuales', 'Más recientes primero. Las filas parciales se marcan en el borde y las no válidas se conservan atenuadas.')}<div class="u-table-wrap h-table-scroll"><table class="u-table h-table"><thead><tr id="monthly-head"></tr></thead><tbody id="rows"></tbody></table></div></article>
<details class="h-card h-block h-details" id="scene-details" data-auth-only><summary>Registros por escena <span id="scene-count" class="h-fine"></span></summary><p class="h-help">Cada observación satelital individual de la variable seleccionada, con la calidad y la fuente informadas.</p><div class="u-table-wrap h-table-scroll"><table class="u-table h-table"><thead><tr id="scene-head"></tr></thead><tbody id="scene-rows"></tbody></table></div></details>
</section>

<section class="h-panel" id="panel-mapa" role="tabpanel" aria-labelledby="tab-mapa" tabindex="0" hidden>
<article class="h-card h-block">${cardHead('Capas geográficas', 'Producto mensual publicado por HERMES. Las imágenes se sirven mediante el proxy público de esta plataforma.')}
<div class="h-maptools"><label class="h-field">Producto<select id="layer"><option value="rgb">Color natural (RGB)</option><option value="ndti" selected>NDTI · turbidez relativa</option><option value="ndwi">NDWI · agua</option><option value="ndci">NDCI · clorofila relativa</option><option value="sst">Sólidos suspendidos (estimado)</option><option value="rf">Clasificador de agua</option></select></label><label class="h-field">Mes<select id="layer-date"></select></label><label class="h-field">Fondo<select id="map-base"><option value="sat">Satélite de alta resolución</option><option value="mapa">Mapa claro</option></select></label><label class="h-field">Opacidad<span class="h-range"><input id="layer-opacity" type="range" min=".2" max="1" step=".05" value=".85"><output id="opacity-value" for="layer-opacity">85 %</output></span></label>
<fieldset class="h-toggles"><legend>Mostrar</legend><label><input id="show-water" type="checkbox" checked> Contorno del agua</label><label><input id="show-domain" type="checkbox" checked> Dominio JRC</label><label><input id="show-watershed" type="checkbox"> Cuenca aportante</label><label><input id="show-dam" type="checkbox" checked> Presa</label></fieldset></div>
<p id="layer-help" class="h-help"></p>
<div id="map" class="h-map" role="region" aria-label="Mapa de capas HERMES"></div>
<div class="h-map-foot"><div id="layer-legend"></div><p id="layer-status" aria-live="polite"></p><a id="download-polygon" class="h-link-button" data-auth-only hidden download>Descargar contorno GeoJSON</a></div></article>
<article class="h-card h-block">${cardHead('Contornos mensuales del agua', 'Polígonos NDWI publicados por compuesto mensual (inventario de poligonos.json).')}<div class="u-table-wrap"><table class="u-table h-table"><thead><tr><th scope="col">Periodo</th><th scope="col" class="u-number">Espejo de agua</th><th scope="col">Calidad</th><th scope="col">Capa</th></tr></thead><tbody id="polygon-rows"></tbody></table></div></article>
</section>

<section class="h-panel" id="panel-alertas" role="tabpanel" aria-labelledby="tab-alertas" tabindex="0" hidden>
<div class="h-cells h-block" id="alerts-stats"></div>
<div class="h-grid"><article class="h-card h-span-7">${cardHead('Alertas activas', 'Valores inusuales para este embalse en la observación más reciente.')}<div class="h-card-body" id="alerts-active"></div></article>
<article class="h-card h-span-5">${cardHead('Cómo se determinan', 'Método publicado por HERMES. Los niveles no se recalculan en esta plataforma.')}<div class="h-card-body" id="alerts-method"></div></article></div>
<article class="h-card h-block">${cardHead('Historial de alertas', 'Alertas publicadas en el periodo seleccionado, más recientes primero.')}<div class="u-table-wrap"><table class="u-table h-table"><thead><tr><th scope="col">Fecha</th><th scope="col">Variable</th><th scope="col" class="u-number">Valor</th><th scope="col" class="u-number">z robusto</th><th scope="col">Nivel</th><th scope="col">Mensaje</th></tr></thead><tbody id="alerts-rows"></tbody></table></div></article>
</section>

<section class="h-panel" id="panel-bitacora" data-auth role="tabpanel" aria-labelledby="tab-bitacora" tabindex="0" hidden>
<div class="h-lock"><div class="h-lock-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div><h2>El pronóstico y la bitácora está disponible con acceso</h2><p>En el modo explorador se muestra la información general del embalse. Con una cuenta del equipo se desbloquea:</p><ul><li>Rango esperado del próximo mes por variable</li><li>Verificación de pronósticos anteriores y desempeño</li><li>Bitácora completa de procesamiento</li></ul><p class="h-lock-actions"><a class="h-lock-button" href="/login">Iniciar sesión</a><a href="#resumen" data-go-tab="resumen">Volver al resumen</a></p></div>
<div class="h-cells h-block" id="log-stats"></div>
<div class="h-grid"><article class="h-card h-span-6">${cardHead('Pronóstico vigente', 'Rangos esperados para el próximo mes.')}<div class="h-card-body" id="log-forecast"></div></article>
<article class="h-card h-span-6">${cardHead('Método de verificación', 'La bitácora es una verificación retrospectiva de la línea base estadística publicada por HERMES.')}<div class="h-card-body" id="log-method"></div></article></div>
<article class="h-card h-block">${cardHead('Bitácora y verificación del pronóstico', 'Comparación mensual entre lo observado y lo esperado, más reciente primero.', 'bitacora')}<div class="u-table-wrap h-table-scroll"><table class="u-table h-table"><thead><tr><th scope="col">Mes</th><th scope="col">Observado frente a esperado</th><th scope="col" class="u-number">Aciertos</th><th scope="col">Síntesis publicada</th></tr></thead><tbody id="log-rows"></tbody></table></div></article>
</section>

<section class="h-panel" id="panel-cuenca" data-auth role="tabpanel" aria-labelledby="tab-cuenca" tabindex="0" hidden>
<div class="h-lock"><div class="h-lock-icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div><h2>La cuenca y el clasificador está disponible con acceso</h2><p>En el modo explorador se muestra la información general del embalse. Con una cuenta del equipo se desbloquea:</p><ul><li>Pérdida de bosque y alertas de deforestación de la cuenca</li><li>Métricas del clasificador de agua (exactitud, kappa, importancia de variables)</li><li>Glosario técnico y métodos de cada producto</li></ul><p class="h-lock-actions"><a class="h-lock-button" href="/login">Iniciar sesión</a><a href="#resumen" data-go-tab="resumen">Volver al resumen</a></p></div>
<div class="h-cells h-block" id="forest-stats"></div>
<article class="h-card h-block">${cardHead('Pérdida anual de bosque en la cuenca aportante', 'Hectáreas por año. El año seleccionado se resalta.')}<div class="h-chart" id="forest-chart"></div><p class="h-legend" id="forest-total"></p></article>
<div class="h-grid"><article class="h-card h-span-5">${cardHead('Alertas de deforestación por mes', 'Detección por radar en la cuenca aportante.')}<div class="u-table-wrap h-table-scroll"><table class="u-table h-table"><thead><tr><th scope="col">Mes</th><th scope="col" class="u-number">Área</th></tr></thead><tbody id="forest-rows"></tbody></table></div><p class="h-legend" id="forest-alert-source"></p></article>
<article class="h-card h-span-7">${cardHead('Clasificador de agua', 'Evaluación publicada del modelo que delimita el espejo de agua.')}<div class="h-card-body" id="classifier"></div></article></div>
</section>
</div>

<section class="h-transparency" aria-labelledby="transparency-title"><h2 id="transparency-title">Interpretación y transparencia</h2><ul><li>Los datos estimados en mg/L o FNU se identifican como «estimado, sin calibrar»: son órdenes de magnitud con coeficientes de literatura, no mediciones calibradas.</li><li>Los registros no válidos no se grafican; los parciales se identifican con marcador hueco y se conservan en las tablas.</li><li>NDTI y los demás índices espectrales son indicadores relativos: no equivalen a concentración de sedimentos.</li><li>Las alertas, los niveles y los pronósticos se muestran tal como los publica HERMES, sin recalcular umbrales.</li><li>La consulta de resultados publicados es abierta. La exportación y los productos privados se gestionan desde el espacio autorizado del equipo.</li></ul><details><summary>Glosario de calidad, niveles y tipos de dato</summary><div id="glossary"></div></details></section>
</div>`;

export function hermesDashboardHtml(){
  return publicShell('Observación satelital de embalses', 'sample', body, script, css);
}
