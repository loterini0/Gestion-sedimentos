"""Browser checks against a local production build with synthetic API fixtures.

No authentication bypass is included in the application or the deployed Worker.
Run with the Vite preview listening on 127.0.0.1:4173.
"""
import json
import re
import base64
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parent.parent
bundle = json.loads((root / 'public/platform-demo/amani.json').read_text())
rows = [dict(r, valor=r['valor'] if r['calidad'] == 'valido' else None) for r in bundle['observations']]
origin = 'http://127.0.0.1:4173'
artifacts = root / 'ui-checks'
artifacts.mkdir(exist_ok=True)
audits = []

def login_html(configured=True):
    return subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e',
        "import worker from './ui-worker/worker.js'; const env={ASSETS:{fetch:()=>new Response('No fixture asset')}};" +
        ("Object.assign(env,{SUPABASE_URL:'https://fixture.example.invalid',SUPABASE_ANON_KEY:'fixture-anon',SUPABASE_SERVICE_ROLE_KEY:'fixture-service'});" if configured else '') +
        "const response=await worker.fetch(new Request('https://fixture.example.invalid/login'),env);process.stdout.write(await response.text());"],
        cwd=root, check=True, capture_output=True, text=True).stdout

def public_html(path):
    result = subprocess.run(['node', '--input-type=module', '-e',
        "import worker from './ui-worker/worker.js';const response=await worker.fetch(new Request(" + json.dumps('https://fixture.example.invalid'+path) + "),{ASSETS:{fetch:()=>new Response('not used')}});process.stdout.write(JSON.stringify({status:response.status,html:await response.text()}));"],
        cwd=root, check=True, capture_output=True, text=True)
    return json.loads(result.stdout)

def audit(page, name):
    page.add_script_tag(path=str(root / 'node_modules/axe-core/axe.min.js'))
    result = page.evaluate("""async () => {
      const result = await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return {violations:result.violations,incomplete:result.incomplete.map(r=>({id:r.id,description:r.description,nodes:r.nodes.map(n=>n.target)})),passes:result.passes.length};
    }""")
    audits.append({'page': name, **result})
    (artifacts / 'accesibilidad-automatizada.json').write_text(json.dumps(audits, indent=2, ensure_ascii=False))
    assert not result['violations'], (name, result['violations'])

def expand_layers(page):
    menu = page.locator('.p-layer-menu')
    if menu.get_attribute('open') is None:
        menu.locator('summary').click()

def api(route):
    url = urlparse(route.request.url)
    if url.path.endswith('/session'):
        body = {'user': {'email': 'consulta@example.invalid', 'role': 'consulta', 'can_export': False, 'reservoirs': ['amani']}}
    elif url.path.endswith('/embalses'):
        body = {'items': [{**bundle['reservoir'], 'manifest_url':'/j2-data/manifest.json'}]}
    elif url.path.endswith('/series'):
        variable = parse_qs(url.query)['variable'][0]
        body = {'items': [r for r in rows if r['variable'] == variable]}
    else:
        route.fulfill(status=403, json={'error': 'Fixture sin permiso de exportación'})
        return
    route.fulfill(json=body)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={'width': 1366, 'height': 900})
    failures = []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.route(origin + '/api/v1/**', api)
    # Synthetic tile responses only: CI must never pan/zoom volunteer servers.
    tile_referrers = []
    tile = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
    def serve_tile(route):
        tile_referrers.append(route.request.all_headers().get('referer'))
        route.fulfill(status=200, content_type='image/png', body=tile)
    page.route('https://tile.openstreetmap.org/**', serve_tile)
    page.goto(origin + '/plataforma')
    expect(page.get_by_text('consulta@example.invalid · consulta')).to_be_visible()
    expect(page.get_by_role('button', name='Administración', exact=True)).to_have_count(0)
    expect(page.get_by_role('heading', name='Visor geográfico', exact=True, level=1)).to_be_visible()
    expect(page.get_by_role('checkbox', name='Imagen RGB', exact=True)).to_be_checked()
    expect(page.locator('.leaflet-tile-loaded').first).to_be_visible()
    assert tile_referrers and all(value == origin + '/' for value in tile_referrers), tile_referrers
    expect(page.get_by_role('link', name='OpenStreetMap contributors')).to_be_visible()
    assert not re.search(r'\bJ[23]\b', page.locator('body').inner_text())
    page.evaluate('() => document.fonts.ready.then(() => true)')
    fonts = page.evaluate("() => Array.from(document.fonts).map(f => ({family:f.family,weight:f.weight,status:f.status}))")
    (artifacts / 'fuentes-cargadas.json').write_text(json.dumps(fonts, indent=2))
    for family, weight in [('IBM Plex Sans', '400'), ('IBM Plex Sans', '600'), ('IBM Plex Mono', '400')]:
        assert any(family in f['family'] and f['weight'] == weight and f['status'] == 'loaded' for f in fonts), (family, weight, fonts)
    assert page.locator('html').get_attribute('data-theme') == 'light'
    assert 'IBM Plex Mono' in page.locator('.p-metrics strong').first.evaluate('(el) => getComputedStyle(el).fontFamily')
    assert 'IBM Plex Sans' in page.locator('.p-brand').evaluate('(el) => getComputedStyle(el).fontFamily')
    assert page.locator('.p-metrics > div').count() == 5
    assert 'Demo' not in page.locator('.p-metrics').inner_text()
    assert page.locator('.p-sidebar').evaluate('(el) => getComputedStyle(el).position') == 'fixed'
    assert page.locator('.j2-map-frame').bounding_box()['height'] >= 900 * .65 - 1
    assert page.get_by_role('group', name='Capas y encuadre del mapa').is_visible()
    page.keyboard.press('Tab')
    expect(page.get_by_role('link', name='Saltar al contenido')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.get_by_role('main')).to_be_focused()
    image_source = page.locator('.leaflet-image-layer').get_attribute('src')
    expect(page.get_by_role('group', name='Elegir mes de la serie').get_by_role('button').nth(1)).to_have_attribute('aria-label', re.compile('parcial'))
    page.get_by_role('group', name='Elegir mes de la serie').get_by_role('button').nth(1).click()
    expect(page.get_by_label('Mes de la serie', exact=True)).to_have_value('2021-09-01')
    expect(page.locator('.p-date-context')).to_contain_text('septiembre de 2021')
    assert page.locator('.leaflet-image-layer').get_attribute('src') == image_source
    expect(page.locator('.p-metrics')).to_contain_text('Sin dato válido')
    page.get_by_label('Mes de la serie', exact=True).select_option('2021-11-01')
    page.get_by_text('Cómo interpretar los indicadores', exact=True).click()
    expect(page.locator('.p-explainer')).to_contain_text('No representa volumen de agua ni volumen de sedimentos.')
    page.get_by_text('Ficha técnica y procedencia', exact=True).click()
    expect(page.locator('.p-product-info')).to_contain_text('S2B_18NWM_20210806_1_L2A')
    expect(page.locator('.p-product-info')).to_contain_text('No es la cobertura válida dentro del embalse.')
    expect(page.locator('.p-product-info')).to_contain_text('Generación sintética')
    audit(page, 'ficha-tecnica-y-guia')
    page.screenshot(path=str(artifacts / 'ficha-tecnica-1366.png'), full_page=True)
    page.get_by_text('Cómo interpretar los indicadores', exact=True).click()
    page.get_by_text('Ficha técnica y procedencia', exact=True).click()
    page.get_by_role('navigation').get_by_role('button', name='Evolución temporal', exact=True).click()
    page.get_by_label('Variable', exact=True).select_option('area_agua')
    page.get_by_label('Mes de la serie', exact=True).select_option('2021-08-01')
    page.get_by_role('button', name='Copiar enlace de consulta', exact=True).click()
    expect(page).to_have_url(re.compile(r'vista=series&variable=area_agua&mes=2021-08-01'))
    page.reload()
    expect(page.get_by_label('Variable', exact=True)).to_have_value('area_agua')
    expect(page.get_by_label('Mes de la serie', exact=True)).to_have_value('2021-08-01')
    page.get_by_label('Variable', exact=True).select_option('ndti_mediana')
    page.get_by_label('Mes de la serie', exact=True).select_option('2021-11-01')
    page.get_by_role('navigation').get_by_role('button', name='Visor geográfico', exact=True).click()
    page.get_by_role('button', name='Copiar enlace de consulta', exact=True).click()

    # Same palette and saved preference across the portal's three sections.
    for mode in ['dark', 'light']:
        if page.locator('html').get_attribute('data-theme') != mode:
            page.get_by_role('button', name='Activar modo claro' if mode == 'light' else 'Activar modo oscuro', exact=True).click()
        for label in ['Visor geográfico', 'Evolución temporal', 'Datos y acceso']:
            page.get_by_role('navigation').get_by_role('button', name=label, exact=True).click()
            if label == 'Visor geográfico':
                expect(page.get_by_role('group', name='Capas y encuadre del mapa')).to_be_visible()
                expect(page.locator('.leaflet-image-layer')).to_be_visible()
                page.wait_for_function("document.querySelector('.leaflet-image-layer')?.naturalWidth > 0")
                # Leaflet's lazy CSS must not override the opaque theme surface.
                assert page.locator('.leaflet-control-attribution').evaluate('(el) => getComputedStyle(el).backgroundColor') == page.locator('.p-map-tools').evaluate('(el) => getComputedStyle(el).backgroundColor'), (mode, 'map attribution background')
            audit(page, f'portal-{label}-{mode}')
            if label == 'Datos y acceso':
                page.screenshot(path=str(artifacts / f'datos-1366-{mode}.png'), full_page=True)
        page.get_by_role('navigation').get_by_role('button', name='Visor geográfico', exact=True).click()
        expect(page.get_by_role('group', name='Capas y encuadre del mapa')).to_be_visible()
        page.wait_for_function("document.querySelector('.leaflet-image-layer')?.naturalWidth > 0")
        page.screenshot(path=str(artifacts / f'visor-1366-{mode}.png'), full_page=True)

    for width in [320, 390, 768, 1366]:
        page.set_viewport_size({'width': width, 'height': 900})
        for label, heading in [('Visor geográfico', 'Visor geográfico'), ('Evolución temporal', 'Evolución temporal'), ('Datos y acceso', 'Datos y acceso')]:
            page.get_by_role('navigation').get_by_role('button', name=label, exact=True).click()
            expect(page.get_by_role('heading', name=heading, exact=True, level=1)).to_be_focused()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (width, label, 'page overflow')
            assert not re.search(r'\bJ[23]\b', page.get_by_role('main').inner_text())
        page.get_by_role('navigation').get_by_role('button', name='Evolución temporal', exact=True).click()
        expect(page.get_by_role('table')).to_be_visible()
        assert page.locator('.p-chart').bounding_box()['width'] >= 700
        assert float(page.locator('.p-chart text').first.evaluate('(el) => getComputedStyle(el).fontSize').replace('px', '')) >= 14
        expect(page.get_by_role('button', name='Descargar CSV autorizado')).to_be_disabled()
        assert page.get_by_role('cell', name='Sin dato válido', exact=True).count() > 0
        assert 'Demo' not in page.get_by_role('table').inner_text()
        page.screenshot(path=str(artifacts / f'series-{width}.png'), full_page=True)
        page.get_by_role('navigation').get_by_role('button', name='Visor geográfico', exact=True).click()
        expect(page.get_by_role('group', name='Capas y encuadre del mapa')).to_be_visible()
        page.wait_for_function("document.querySelector('.leaflet-image-layer')?.naturalWidth > 0")
        page.screenshot(path=str(artifacts / f'visor-{width}.png'), full_page=True)
    # A denied tile service must leave the local scientific layers usable.
    # Reading preferences preserve the existing RGB rendering, including its baseline brightness.
    image_filter = page.locator('.leaflet-image-layer').evaluate('(el) => getComputedStyle(el).filter')
    page.get_by_role('button', name='Abrir opciones de accesibilidad').click()
    panel = page.get_by_role('dialog', name='Opciones de accesibilidad')
    expect(panel).to_be_visible()
    expect(panel.get_by_role('button', name='Cerrar opciones de accesibilidad')).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(panel.get_by_role('button', name='Restablecer ajustes de lectura')).to_be_focused()
    page.keyboard.press('Tab')
    expect(panel.get_by_role('button', name='Cerrar opciones de accesibilidad')).to_be_focused()
    for label in ['Mayor contraste en la interfaz', 'Espaciado cómodo', 'Subrayar enlaces', 'Reducir movimiento']:
        panel.get_by_label(label, exact=True).check()
    panel.get_by_label('Tema de la interfaz').select_option('dark')
    audit(page, 'panel-contraste-oscuro')
    assert page.locator('.leaflet-image-layer').evaluate('(el) => getComputedStyle(el).filter') == image_filter
    panel.get_by_role('slider', name='Tamaño del texto').press('End')
    expect(panel.get_by_role('slider')).to_have_attribute('aria-valuetext', '200 por ciento')
    expect(page.locator('html')).to_have_css('font-size', '32px')
    page.screenshot(path=str(artifacts / 'panel-200-1366.png'), full_page=True)
    page.keyboard.press('Escape')
    expect(page.get_by_role('button', name='Abrir opciones de accesibilidad')).to_be_focused()
    page.reload()
    expect(page.locator('html')).to_have_css('font-size', '32px')
    for width in [320, 1366]:
        page.set_viewport_size({'width': width, 'height': 900})
        for label in ['Visor geográfico', 'Evolución temporal', 'Datos y acceso']:
            page.get_by_role('navigation').get_by_role('button', name=label, exact=True).click()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (width, label, '200% overflow')
        page.get_by_role('button', name='Abrir opciones de accesibilidad').click()
        expect(panel.get_by_role('slider')).to_have_value('200')
        audit(page, f'panel-200-{width}')
        page.screenshot(path=str(artifacts / f'panel-200-{width}.png'), full_page=True)
        page.keyboard.press('Escape')
    page.get_by_role('button', name='Abrir opciones de accesibilidad').click()
    panel.get_by_role('button', name='Restablecer ajustes de lectura').click()
    expect(page.locator('html')).to_have_css('font-size', '16px')
    expect(page.locator('html')).to_have_attribute('data-a-contrast', 'false')
    expect(page.locator('html')).to_have_attribute('data-theme', 'dark')
    page.keyboard.press('Escape')
    fallback = browser.new_page(viewport={'width': 390, 'height': 900})
    fallback.on('pageerror', lambda error: failures.append(str(error)))
    fallback.route(origin + '/api/v1/**', api)
    denied_tiles = []
    def deny_tile(route):
        denied_tiles.append(route.request.url)
        route.fulfill(status=403, content_type='text/plain', body='Synthetic denied tile')
    fallback.route('https://tile.openstreetmap.org/**', deny_tile)
    fallback.goto(origin + '/plataforma')
    expect(fallback.get_by_role('status').filter(has_text='Mapa de referencia no disponible.')).to_be_visible()
    assert denied_tiles
    expect(fallback.locator('.leaflet-tile')).to_have_count(0)
    image = fallback.locator('.leaflet-image-layer')
    expect(image).to_be_visible()
    assert image.evaluate('(image) => image.complete && image.naturalWidth > 0')
    expect(fallback.locator('.leaflet-overlay-pane path').first).to_be_visible()
    assert fallback.locator('.p-layer-menu').get_attribute('open') is None
    expand_layers(fallback)
    fallback.locator('.j2-map-canvas').click(position={'x': 80, 'y': 230})
    expect(fallback.locator('.j2-map-coordinates')).to_contain_text('WGS 84')
    assert 'IBM Plex Mono' in fallback.locator('.j2-map-coordinates').evaluate('(el) => getComputedStyle(el).fontFamily')
    fallback.get_by_role('slider', name='Opacidad RGB', exact=True).press('ArrowLeft')
    expect(fallback.get_by_role('slider', name='Opacidad RGB', exact=True)).to_have_attribute('aria-valuetext', '80 por ciento')
    expect(image).to_have_css('opacity', '0.8')
    fallback.get_by_role('checkbox', name='Contorno de agua', exact=True).uncheck()
    expect(fallback.locator('.leaflet-overlay-pane path')).to_have_count(0)
    fallback.get_by_role('checkbox', name='Contorno de agua', exact=True).check()
    expect(fallback.locator('.leaflet-overlay-pane path').first).to_be_visible()
    fallback.get_by_role('button', name='Acercar mapa').click()
    fallback.get_by_role('button', name='Centrar', exact=True).click()
    fallback.get_by_role('checkbox', name='Imagen RGB', exact=True).uncheck()
    expect(image).to_have_count(0)
    fallback.get_by_role('checkbox', name='Imagen RGB', exact=True).check()
    expect(fallback.locator('.leaflet-image-layer')).to_be_visible()
    expect(fallback.locator('.leaflet-tile')).to_have_count(0)
    fallback.screenshot(path=str(artifacts / 'mapa-sin-proveedor-390.png'), full_page=True)

    # Render the actual server login response locally; mock credentials and APIs only.
    signin = browser.new_page(viewport={'width': 1366, 'height': 900})
    signin.on('pageerror', lambda error: failures.append(str(error)))
    signin.route(origin + '/login', lambda route: route.fulfill(content_type='text/html', body=login_html()))
    signin.route(origin + '/api/v1/**', api)
    signin.route('https://tile.openstreetmap.org/**', serve_tile)
    mode = {'response': 'reject'}
    pending = []
    def signin_api(route):
        if mode['response'] == 'offline':
            route.abort()
        elif mode['response'] == 'pending':
            pending.append(route)
        elif mode['response'] == 'success':
            route.fulfill(json={'ok': True})
        else:
            route.fulfill(status=403, json={'error': 'La cuenta no está autorizada por el proyecto.'})
    signin.route(origin + '/api/v1/login', signin_api)
    signin.goto(origin + '/login')
    expect(signin.locator('html')).to_have_attribute('data-theme', 'light')
    signin.keyboard.press('Tab')
    expect(signin.get_by_role('link', name='Saltar al inicio de sesión')).to_be_focused()
    signin.keyboard.press('Enter')
    expect(signin.locator('#acceso')).to_be_focused()
    for theme in ['dark', 'light']:
        if signin.locator('html').get_attribute('data-theme') != theme:
            signin.get_by_role('button', name='Activar modo claro' if theme == 'light' else 'Activar modo oscuro', exact=True).click()
        for width in [320, 390, 768, 1366]:
            signin.set_viewport_size({'width': width, 'height': 900})
            assert signin.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (width, theme, 'login overflow')
            for control in signin.locator('input:visible,button:visible,summary:visible').all():
                assert control.bounding_box()['height'] >= 44, (theme, width, control.get_attribute('id'))
            signin.evaluate('() => document.fonts.ready.then(() => true)')
            signin.screenshot(path=str(artifacts / f'acceso-{width}-{theme}.png'), full_page=True)
        audit(signin, f'acceso-{theme}')
    signin.reload()
    expect(signin.locator('html')).to_have_attribute('data-theme', 'light')
    signin.get_by_text('Ayuda para ingresar', exact=True).click()
    expect(signin.get_by_text('Use el correo con el que fue autorizado en el proyecto.', exact=True)).to_be_visible()
    signin.get_by_text('Ayuda para ingresar', exact=True).click()
    # Browser events reflect real keyboard state; synthesize only the modifier here.
    signin.locator('#password').evaluate("el => el.dispatchEvent(new KeyboardEvent('keyup',{key:'A',modifierCapsLock:true,bubbles:true}))")
    expect(signin.locator('#caps-lock')).to_be_visible()
    signin.locator('#password').evaluate("el => el.dispatchEvent(new KeyboardEvent('keyup',{key:'a',bubbles:true}))")
    expect(signin.locator('#caps-lock')).to_be_hidden()
    signin.context.set_offline(True)
    expect(signin.locator('#network-status')).to_be_visible()
    signin.context.set_offline(False)
    expect(signin.locator('#network-status')).to_be_hidden()
    signin.get_by_role('button', name='Abrir opciones de accesibilidad').click()
    login_panel = signin.get_by_role('dialog', name='Opciones de accesibilidad')
    login_panel.get_by_role('slider').press('End')
    signin.set_viewport_size({'width': 320, 'height': 900})
    audit(signin, 'acceso-panel-200-320')
    signin.screenshot(path=str(artifacts / 'acceso-panel-200-320.png'), full_page=True)
    signin.keyboard.press('Escape')
    assert signin.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'login 200% overflow'
    signin.screenshot(path=str(artifacts / 'acceso-200-320.png'), full_page=True)
    signin.get_by_role('button', name='Abrir opciones de accesibilidad').click()
    login_panel.get_by_role('button', name='Restablecer ajustes de lectura').click()
    login_panel.get_by_role('button', name='Aumentar tamaño del texto').click()
    signin.keyboard.press('Escape')
    signin.reload()
    expect(signin.locator('html')).to_have_css('font-size', '17.6px')
    signin.get_by_role('button', name='Iniciar sesión', exact=True).click()
    expect(signin.get_by_label('Correo electrónico', exact=True)).to_be_focused()
    expect(signin.get_by_label('Correo electrónico', exact=True)).to_have_attribute('aria-invalid', 'true')
    signin.get_by_label('Correo electrónico', exact=True).fill('consulta@example.invalid')
    signin.get_by_label('Contraseña', exact=True).fill('synthetic-test-only')
    signin.get_by_role('button', name='Mostrar contraseña', exact=True).click()
    expect(signin.locator('#password')).to_have_attribute('type', 'text')
    signin.get_by_role('button', name='Ocultar contraseña', exact=True).click()
    expect(signin.locator('#password')).to_have_attribute('type', 'password')
    signin.get_by_role('button', name='Iniciar sesión', exact=True).click()
    expect(signin.get_by_role('alert')).to_have_text('La cuenta no está autorizada por el proyecto.')
    expect(signin.get_by_role('alert')).to_be_focused()
    expect(signin.get_by_role('button', name='Iniciar sesión', exact=True)).to_be_enabled()
    audit(signin, 'acceso-error')
    mode['response'] = 'offline'
    signin.get_by_role('button', name='Iniciar sesión', exact=True).click()
    expect(signin.get_by_role('alert')).to_contain_text('Revise su conexión')
    expect(signin.get_by_role('button', name='Iniciar sesión', exact=True)).to_be_enabled()
    mode['response'] = 'pending'
    signin.clock.install()
    signin.get_by_role('button', name='Iniciar sesión', exact=True).click()
    expect(signin.locator('#submit')).to_be_disabled()
    expect(signin.locator('#auth-status')).to_have_text('Verificando su cuenta…')
    signin.clock.fast_forward(20001)
    expect(signin.get_by_role('alert')).to_contain_text('La conexión tardó demasiado')
    expect(signin.locator('#submit')).to_be_enabled()
    mode['response'] = 'success'
    signin.get_by_role('button', name='Iniciar sesión', exact=True).click()
    expect(signin).to_have_url(origin + '/plataforma')
    expect(signin.get_by_role('heading', name='Visor geográfico', exact=True, level=1)).to_be_visible()
    expect(signin.locator('html')).to_have_attribute('data-theme', 'light')
    expect(signin.locator('html')).to_have_css('font-size', '17.6px')
    unconfigured = browser.new_page()
    unconfigured.route(origin + '/login', lambda route: route.fulfill(content_type='text/html', body=login_html(False)))
    unconfigured.goto(origin + '/login')
    expect(unconfigured.get_by_role('button', name='Iniciar sesión', exact=True)).to_be_disabled()
    expect(unconfigured.get_by_role('status').filter(has_text='El acceso del equipo está en preparación.')).to_be_visible()
    audit(unconfigured, 'acceso-sin-configuracion')
    # A second reservoir is a browser-test fixture only, never a published project dataset.
    switcher=browser.new_page(viewport={'width':1366,'height':900})
    switcher.on('pageerror',lambda error:failures.append(str(error)))
    switcher.route('https://tile.openstreetmap.org/**',serve_tile)
    def multi_api(route):
        url=urlparse(route.request.url)
        if url.path.endswith('/session'):
            route.fulfill(json={'user':{'email':'multi@example.invalid','role':'consulta','can_export':False,'reservoirs':['amani','test_second']}})
        elif url.path.endswith('/embalses'):
            route.fulfill(json={'items':[{**bundle['reservoir'],'manifest_url':'/j2-data/manifest.json'},{'id':'test_second','name':'Embalse de prueba B','region':'Fixture de navegador','manifest_url':'/reservoirs/test_second/manifest.json'}]})
        elif url.path.endswith('/series'):
            query=parse_qs(url.query);rid=query['embalse'][0];variable=query['variable'][0]
            selected=[r for r in rows if r['variable']==variable]
            if rid=='test_second':selected=[{**r,'embalse':rid,'valor':44.4 if r['calidad']=='valido' and variable=='area_agua' else r['valor']} for r in selected]
            route.fulfill(json={'items':selected})
        else:route.fulfill(status=403,json={'error':'Fixture sin permiso'})
    switcher.route(origin+'/api/v1/**',multi_api)
    def wrong_package(route):
        name=Path(urlparse(route.request.url).path).name
        if name in ['manifest.json','amani_boundary.geojson']:
            route.fulfill(content_type='application/json',body=(root/'public/j2-data'/name).read_text())
        elif name=='serie_demostracion.csv':route.fulfill(content_type='text/csv',body=(root/'public/j2-data'/name).read_text())
        else:route.fulfill(status=404,body='Not a fixture asset')
    switcher.route(origin+'/reservoirs/test_second/**',wrong_package)
    switcher.goto(origin+'/plataforma?embalse=test_second')
    expect(switcher.get_by_label('Embalse',exact=True)).to_have_value('test_second')
    expect(switcher.locator('.p-location')).to_contain_text('Embalse de prueba B')
    expect(switcher.locator('.p-metrics strong').first).to_have_text('44,4')
    expect(switcher.get_by_role('alert')).to_contain_text('no corresponde al embalse seleccionado')
    expect(switcher.locator('.leaflet-image-layer')).to_have_count(0)
    switcher.get_by_label('Embalse',exact=True).select_option('amani')
    expect(switcher.locator('.p-location')).to_contain_text('Amaní')
    expect(switcher.locator('.p-metrics strong').first).to_have_text('10,6')
    expect(switcher.locator('.leaflet-image-layer')).to_be_visible()
    switcher.get_by_role('button',name='Copiar enlace de consulta',exact=True).click()
    expect(switcher).to_have_url(re.compile(r'embalse=amani'))
    # A public entry and catalog are independent of authentication and private API availability.
    visitor = browser.new_page(viewport={'width':1366,'height':900})
    visitor.on('pageerror', lambda error: failures.append(str(error)))
    private_requests=[]
    visitor.route(origin+'/api/v1/**', lambda route: (private_requests.append(route.request.url),route.fulfill(status=401,json={'error':'No session'})))
    visitor.route('https://tile.openstreetmap.org/**', serve_tile)
    def public_route(route):
        url=urlparse(route.request.url);response=public_html(url.path+('?' + url.query if url.query else ''))
        route.fulfill(status=response['status'],content_type='text/html',body=response['html'])
    visitor.route(origin+'/',public_route)
    visitor.route(origin+'/explorar*',public_route)
    for path,label in [('/', 'inicio'),('/explorar','catalogo'),('/explorar?embalse=amani','muestra')]:
        visitor.goto(origin+path)
        if label=='inicio':
            expect(visitor.get_by_role('heading',name='Gestión de sedimentos en embalses.')).to_be_visible()
            assert visitor.locator('script[src*="leaflet"]').count()==0
            assert visitor.locator('.u-photo>img').evaluate('(el)=>getComputedStyle(el).objectFit')=='contain'
            expect(visitor.locator('.u-photo-contour')).to_have_attribute('preserveAspectRatio','xMidYMid meet')
        elif label=='catalogo':
            expect(visitor.get_by_role('heading',name='Explorar embalses',exact=True)).to_be_visible()
            visitor.get_by_label('Buscar embalse').fill('Amani')
            expect(visitor.locator('#reservoir-amani')).to_be_visible()
            visitor.get_by_label('Buscar embalse').fill('no existe')
            expect(visitor.locator('#reservoir-amani')).to_be_hidden()
            expect(visitor.locator('#reservoir-empty')).to_be_visible()
            visitor.get_by_label('Buscar embalse').fill('')
        else:
            expect(visitor.get_by_role('heading',name='Amaní',exact=True)).to_be_visible()
            expect(visitor.locator('.leaflet-image-layer')).to_be_visible()
            expect(visitor.locator('.leaflet-tile-loaded').first).to_be_visible()
            expect(visitor.get_by_role('link',name='OpenStreetMap contributors')).to_be_visible()
            expect(visitor.locator('.leaflet-overlay-pane path').first).to_be_visible()
            assert visitor.locator('#sample-metrics>div').count()==5
            visitor.get_by_label('Mes de la serie',exact=True).select_option('2021-09-01')
            expect(visitor.locator('#sample-metrics')).to_contain_text('Sin dato válido')
            visitor.get_by_label('Mes de la serie',exact=True).select_option('2021-11-01')
            visitor.get_by_label('Variable',exact=True).select_option('area_agua')
            expect(visitor.locator('#sample-series-unit')).to_contain_text('km²')
            visitor.get_by_label('Variable',exact=True).select_option('ndti_mediana')
            assert visitor.get_by_role('cell',name='Sin dato válido',exact=True).count()==2
            visitor.locator('.u-map-tools summary').click()
            expect(visitor.get_by_role('checkbox',name='Mapa base · OpenStreetMap',exact=True)).to_be_checked()
            visitor.get_by_role('checkbox',name='Mapa base · OpenStreetMap',exact=True).uncheck()
            expect(visitor.locator('.leaflet-tile-pane img')).to_have_count(0)
            expect(visitor.locator('.leaflet-image-layer')).to_be_visible()
            visitor.get_by_role('checkbox',name='Mapa base · OpenStreetMap',exact=True).check()
            expect(visitor.locator('.leaflet-tile-loaded').first).to_be_visible()
            visitor.get_by_role('slider',name='Opacidad RGB',exact=True).press('Home')
            expect(visitor.locator('.leaflet-image-layer')).to_have_css('opacity','0')
            visitor.get_by_role('slider',name='Opacidad RGB',exact=True).press('End')
            visitor.locator('.u-map-tools summary').click()
        for theme in ['light','dark']:
            if visitor.locator('html').get_attribute('data-theme')!=theme:
                visitor.get_by_role('button',name='Activar modo claro' if theme=='light' else 'Activar modo oscuro',exact=True).click()
            for width in [320,390,768,1366]:
                visitor.set_viewport_size({'width':width,'height':900})
                assert visitor.evaluate('document.documentElement.scrollWidth <= innerWidth'), (label,theme,width,'public overflow')
                visitor.evaluate('() => document.fonts.ready.then(() => true)')
                visitor.screenshot(path=str(artifacts/f'publico-{label}-{width}-{theme}.png'),full_page=True)
            audit(visitor,f'publico-{label}-{theme}')
        visitor.get_by_role('button',name='Abrir opciones de accesibilidad',exact=True).click()
        public_panel=visitor.get_by_role('dialog',name='Opciones de accesibilidad')
        public_panel.get_by_role('slider',name='Tamaño del texto').press('End')
        visitor.keyboard.press('Escape')
        visitor.set_viewport_size({'width':320,'height':900})
        assert visitor.evaluate('document.documentElement.scrollWidth <= innerWidth'), (label,'public 200% overflow')
        visitor.get_by_role('button',name='Abrir opciones de accesibilidad',exact=True).click()
        public_panel.get_by_role('button',name='Restablecer ajustes de lectura').click()
        visitor.keyboard.press('Escape')
        visitor.set_viewport_size({'width':1366,'height':900})
    visitor.route('https://tile.openstreetmap.org/**',lambda route:route.fulfill(status=403,body='Synthetic denied tile'))
    visitor.goto(origin+'/explorar?embalse=amani')
    expect(visitor.locator('#sample-map-status')).to_contain_text('Mapa base no disponible')
    expect(visitor.locator('.leaflet-tile-pane img')).to_have_count(0)
    expect(visitor.locator('.leaflet-image-layer')).to_be_visible()
    visitor.locator('.u-map-tools summary').click()
    expect(visitor.get_by_role('checkbox',name='Mapa base · OpenStreetMap',exact=True)).to_be_disabled()
    visitor.goto(origin+'/explorar?embalse=no-publicado')
    expect(visitor.get_by_role('heading',name='Embalse no disponible',exact=True)).to_be_visible()
    assert visitor.locator('#sample-map').count()==0
    assert not private_requests, private_requests
    # No real credentials or email delivery: test the deployed recovery shell with synthetic tokens.
    recovering = browser.new_page(viewport={'width': 390, 'height': 900})
    recovering.on('pageerror', lambda error: failures.append(str(error)))
    recovering.route(origin + '/login', lambda route: route.fulfill(content_type='text/html', body=login_html()))
    recovery_mode = {'status': 202}
    def recover_api(route):
        route.fulfill(status=recovery_mode['status'], json={'message':'Si la cuenta existe, recibirá un enlace.','error':'El servicio de correo no está disponible.'})
    recovering.route(origin + '/api/v1/recuperacion', recover_api)
    recovering.goto(origin + '/login')
    recovering.get_by_text('Olvidé mi contraseña', exact=True).click()
    recovering.get_by_label('Correo de recuperación', exact=True).fill('fixture@example.invalid')
    recovering.get_by_role('button', name='Enviar enlace de recuperación').click()
    expect(recovering.locator('#recovery-status')).to_contain_text('Si la cuenta existe')
    recovery_mode['status'] = 503
    recovering.get_by_role('button', name='Enviar enlace de recuperación').click()
    expect(recovering.locator('#recovery-status')).to_contain_text('no está disponible')
    audit(recovering, 'recuperacion-solicitud')
    recovering.route(origin + '/api/v1/restablecer', lambda route: route.fulfill(json={'ok':True}))
    recovering.goto(origin + '/login#access_token=synthetic.recovery.token&refresh_token=synthetic.refresh&type=recovery')
    expect(recovering.get_by_role('heading', name='Restablecer contraseña')).to_be_visible()
    assert recovering.evaluate('location.hash') == ''
    assert recovering.evaluate("!JSON.stringify({...localStorage}).includes('synthetic.recovery.token')")
    recovering.get_by_label('Nueva contraseña', exact=True).fill('synthetic fixture phrase')
    recovering.get_by_label('Confirmar nueva contraseña', exact=True).fill('a different fixture phrase')
    recovering.get_by_role('button', name='Guardar nueva contraseña').click()
    expect(recovering.locator('#reset-status')).to_contain_text('no coinciden')
    recovering.get_by_label('Confirmar nueva contraseña', exact=True).fill('synthetic fixture phrase')
    audit(recovering, 'recuperacion-nueva-contrasena')
    recovering.screenshot(path=str(artifacts / 'recuperacion-390.png'), full_page=True)
    recovering.get_by_role('button', name='Guardar nueva contraseña').click()
    expect(recovering.locator('.l-description')).to_contain_text('Contraseña actualizada')
    expect(recovering.locator('#email')).to_be_focused()
    expect(recovering.locator('#recovery-reset')).to_be_hidden()
    recovering.goto(origin + '/login#access_token=synthetic.invite.token&refresh_token=synthetic.refresh&type=invite')
    expect(recovering.get_by_role('heading', name='Activar cuenta', exact=True)).to_be_visible()
    assert recovering.evaluate('location.hash') == ''
    assert recovering.evaluate("!JSON.stringify({...localStorage}).includes('synthetic.invite.token')")
    recovering.get_by_label('Nueva contraseña', exact=True).fill('synthetic activation phrase')
    recovering.get_by_label('Confirmar nueva contraseña', exact=True).fill('synthetic activation phrase')
    audit(recovering, 'activacion-cuenta')
    recovering.get_by_role('button', name='Guardar nueva contraseña').click()
    expect(recovering.locator('.l-description')).to_contain_text('Cuenta activada')

    # Administration uses fixture-only identities and never contacts live Auth or sends mail.
    team = browser.new_page(viewport={'width':1366,'height':900})
    team.on('pageerror', lambda error: failures.append(str(error)))
    team.route('https://tile.openstreetmap.org/**',serve_tile)
    owner_id='00000000-0000-0000-0000-000000000001'
    pending_id='00000000-0000-0000-0000-000000000002'
    team_rows=[{'user_id':owner_id,'email':'admin@example.invalid','role':'administrador','active':True,'can_export':False,'reservoirs':['amani'],'activation_pending':False,'activation_blocked':False,'revision':1}, {'user_id':pending_id,'email':'pendiente@example.invalid','role':'consulta','active':False,'can_export':False,'reservoirs':['amani'],'activation_pending':True,'activation_blocked':False,'revision':1}]
    admin_mode={'conflict':False}
    admin_writes=[]
    def team_api(route):
        request=route.request;url=urlparse(request.url)
        if url.path.startswith('/api/v1/admin/entregas'):
            route.fulfill(json={'items':[],'reservoirs':[]})
        elif url.path.endswith('/session'):
            route.fulfill(json={'user':{'id':owner_id,'email':'admin@example.invalid','role':'administrador','active':True,'can_export':True,'reservoirs':['amani']}})
        elif '/admin/usuarios' in url.path:
            if request.method=='GET':
                route.fulfill(json={'items':team_rows,'has_more':False,'actor_id':owner_id,'reservoirs':[{'id':'amani','name':'Amaní'}]})
                return
            value=request.post_data_json;admin_writes.append((request.method,url.path,value))
            if request.method=='PATCH':
                if admin_mode['conflict']:
                    route.fulfill(status=409,json={'error':'El registro cambió. Actualice la lista antes de guardar.'});return
                row=next(r for r in team_rows if url.path.endswith(r['user_id']))
                assert value['revision']==row['revision']
                row.update({k:value[k] for k in ['role','active','can_export','reservoirs','activation_blocked']});row['revision']+=1
                route.fulfill(json={'profile':row})
            elif url.path.endswith('/enlace'):
                route.fulfill(json={'activation_link':'https://fixture.invalid/synthetic-activation'})
            else:
                assert 'password' not in value
                row={**value,'user_id':'00000000-0000-0000-0000-000000000003','activation_pending':True,'revision':1}
                team_rows.append(row);route.fulfill(status=201,json={'profile':row,'activation_link':'https://fixture.invalid/synthetic-activation'})
        else:api(route)
    team.route(origin+'/api/v1/**',team_api)
    team.goto(origin+'/plataforma')
    team.get_by_role('button',name='Administración',exact=True).click()
    expect(team.get_by_role('heading',name='Administración del equipo',exact=True)).to_be_visible()
    expect(team.get_by_role('button',name='Editar permisos de admin@example.invalid',exact=True)).to_be_disabled()
    expect(team.get_by_label('Embalse',exact=True)).to_be_hidden()
    for theme in ['light','dark']:
        if team.locator('html').get_attribute('data-theme')!=theme:
            team.get_by_role('button',name='Activar modo claro' if theme=='light' else 'Activar modo oscuro',exact=True).click()
        for width in [320,390,768,1366]:
            team.set_viewport_size({'width':width,'height':900})
            assert team.evaluate('document.documentElement.scrollWidth <= innerWidth'),(theme,width,'admin overflow')
            team.screenshot(path=str(artifacts/f'administracion-{width}-{theme}.png'),full_page=True)
        audit(team,'administracion-'+theme)
    team.get_by_role('button',name='Crear usuario',exact=True).click()
    expect(team.get_by_role('heading',name='Nueva cuenta del equipo',exact=True)).to_be_focused()
    team.get_by_label('Correo del usuario',exact=True).fill('nuevo@example.invalid')
    team.get_by_label('Rol',exact=True).select_option('investigador')
    team.get_by_role('checkbox',name='Amaní',exact=True).check()
    team.get_by_role('checkbox',name='Permitir descarga CSV con cuota diaria',exact=True).check()
    audit(team,'administracion-nueva-cuenta')
    team.get_by_role('button',name='Crear cuenta y obtener enlace',exact=True).click()
    expect(team.get_by_label('Enlace para copiar',exact=True)).to_have_value('https://fixture.invalid/synthetic-activation')
    expect(team.get_by_label('Enlace para copiar',exact=True)).to_be_focused()
    expect(team.get_by_role('row').filter(has_text='nuevo@example.invalid')).to_contain_text('Pendiente de activación')
    assert not admin_writes[-1][2]['active']
    team.get_by_role('button',name='Copiar enlace de activación',exact=True).click()
    expect(team.locator('section[aria-labelledby="team-admin-title"] .p-admin-message')).to_contain_text(re.compile('Enlace copiado|Seleccione el enlace'))
    audit(team,'administracion-enlace')
    team.screenshot(path=str(artifacts/'administracion-enlace-1366.png'),full_page=True)
    team.get_by_role('button',name='Ocultar enlace',exact=True).click()
    expect(team.get_by_label('Enlace para copiar',exact=True)).to_have_count(0)
    team.get_by_role('button',name='Editar permisos de nuevo@example.invalid',exact=True).click()
    team.get_by_role('checkbox',name='Permitir que esta persona active su cuenta con el enlace',exact=True).uncheck()
    team.get_by_role('button',name='Guardar permisos',exact=True).click()
    expect(team.get_by_role('row').filter(has_text='nuevo@example.invalid')).to_contain_text('Activación bloqueada')
    expect(team.get_by_role('button',name='Generar nuevo enlace para nuevo@example.invalid',exact=True)).to_have_count(0)
    team.get_by_role('button',name='Generar nuevo enlace para pendiente@example.invalid',exact=True).click()
    expect(team.get_by_label('Enlace para copiar',exact=True)).to_be_visible()
    team.get_by_role('button',name='Editar permisos de pendiente@example.invalid',exact=True).click()
    team.get_by_label('Rol',exact=True).select_option('administrador')
    expect(team.get_by_role('checkbox',name='Confirmo que esta persona podrá administrar las cuentas del equipo',exact=True)).not_to_be_checked()
    team.get_by_role('checkbox',name='Confirmo que esta persona podrá administrar las cuentas del equipo',exact=True).check()
    admin_mode['conflict']=True
    team.get_by_role('button',name='Guardar permisos',exact=True).click()
    expect(team.get_by_role('alert')).to_contain_text('El registro cambió')
    expect(team.get_by_role('alert')).to_be_focused()
    audit(team,'administracion-conflicto')
    team.get_by_role('button',name='Abrir opciones de accesibilidad',exact=True).click()
    admin_panel=team.get_by_role('dialog',name='Opciones de accesibilidad')
    admin_panel.get_by_role('slider',name='Tamaño del texto').press('End')
    team.keyboard.press('Escape')
    team.set_viewport_size({'width':320,'height':900})
    assert team.evaluate('document.documentElement.scrollWidth <= innerWidth'),'admin 200% overflow'
    audit(team,'administracion-200-320')
    team.screenshot(path=str(artifacts/'administracion-200-320.png'),full_page=True)
    assert not any('/auth/v1/' in path for _,path,_ in admin_writes)
    assert not failures, failures
    browser.close()
print('PASS: acceso, error, desconexión, espera y éxito simulados; claro/oscuro persistente; reflujo, teclado, permisos y mapa ante 403; auditoría axe WCAG AA sin violaciones detectadas.')
