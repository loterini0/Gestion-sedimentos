"""Browser checks against a local production build with synthetic API fixtures.

No authentication bypass is included in the application or the deployed Worker.
Run with the Vite preview listening on 127.0.0.1:4173.
"""
import json
import re
import base64
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parent.parent
bundle = json.loads((root / 'public/platform-demo/amani.json').read_text())
rows = [dict(r, valor=r['valor'] if r['calidad'] == 'valido' else None) for r in bundle['observations']]
origin = 'http://127.0.0.1:4173'
artifacts = root / 'ui-checks'
artifacts.mkdir(exist_ok=True)

def api(route):
    url = urlparse(route.request.url)
    if url.path.endswith('/session'):
        body = {'user': {'email': 'consulta@example.invalid', 'role': 'consulta', 'can_export': False, 'reservoirs': ['amani']}}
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
    expect(page.get_by_role('heading', name='Una vista del embalse', exact=True)).to_be_visible()
    expect(page.get_by_role('checkbox', name='Imagen RGB', exact=True)).to_be_checked()
    expect(page.locator('.leaflet-tile-loaded').first).to_be_visible()
    assert tile_referrers and all(value == origin + '/' for value in tile_referrers), tile_referrers
    expect(page.get_by_role('link', name='OpenStreetMap contributors')).to_be_visible()
    assert not re.search(r'\bJ[23]\b', page.locator('body').inner_text())
    page.keyboard.press('Tab')
    expect(page.get_by_role('link', name='Saltar al contenido')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.get_by_role('main')).to_be_focused()

    for width in [320, 390, 768, 1366]:
        page.set_viewport_size({'width': width, 'height': 900})
        for label, heading in [('Visor geográfico', 'Una vista del embalse'), ('Evolución temporal', 'Evolución de las variables'), ('Datos y acceso', 'Procedencia y acceso')]:
            page.get_by_role('navigation').get_by_role('button', name=label, exact=True).click()
            expect(page.get_by_role('heading', name=heading, exact=True)).to_be_focused()
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (width, label, 'page overflow')
            assert not re.search(r'\bJ[23]\b', page.get_by_role('main').inner_text())
        page.get_by_role('navigation').get_by_role('button', name='Evolución temporal', exact=True).click()
        expect(page.get_by_role('table')).to_be_visible()
        assert page.locator('.p-chart').bounding_box()['width'] >= 700
        assert float(page.locator('.p-chart text').first.evaluate('(el) => getComputedStyle(el).fontSize').replace('px', '')) >= 14
        expect(page.get_by_role('button', name='Descargar CSV autorizado')).to_be_disabled()
        assert page.get_by_role('cell', name='Sin dato válido', exact=True).count() > 0
        page.screenshot(path=str(artifacts / f'series-{width}.png'), full_page=True)
    # A denied tile service must leave the local scientific layers usable.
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
    fallback.get_by_role('button', name='Acercar mapa').click()
    fallback.get_by_role('button', name='Centrar', exact=True).click()
    fallback.get_by_role('checkbox', name='Imagen RGB', exact=True).uncheck()
    expect(image).to_have_count(0)
    fallback.get_by_role('checkbox', name='Imagen RGB', exact=True).check()
    expect(fallback.locator('.leaflet-image-layer')).to_be_visible()
    expect(fallback.locator('.leaflet-tile')).to_have_count(0)
    fallback.screenshot(path=str(artifacts / 'mapa-sin-proveedor-390.png'), full_page=True)
    assert not failures, failures
    browser.close()
print('PASS: reflujo, teclado, series y permisos; origen real en tiles simulados; imagen y polígono utilizables ante 403, sin consultar servidores OSM.')
