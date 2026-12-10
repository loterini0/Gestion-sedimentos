"""Browser checks for the public HERMES scientific dashboard and GeoJSON overlays."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

Path('ui-checks').mkdir(exist_ok=True)
ORIGIN='http://127.0.0.1:4173'
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
TYPES=['rgb','ndwi','ndti','ndci','sst','rf']
BOUNDS={'amani':[[5.419177,-74.956124],[5.573232,-74.886053]],'betania':[[2.499016,-75.549156],[2.720148,-75.414640]]}
def data(path):
    rid='betania' if '/betania/' in path else 'amani'
    reservoir={'id':rid,'nombre':'Amaní' if rid=='amani' else 'Betania','region':'Caldas' if rid=='amani' else 'Huila','presa':[5.56056,-74.88667] if rid=='amani' else None,'limites':BOUNDS[rid],'area_referencia_km2':12.2 if rid=='amani' else None}
    if path.endswith('/catalogo'):return {'embalses':[{'id':'amani','nombre':'Amaní','region':'Caldas','presa':[5.56056,-74.88667],'limites':BOUNDS['amani']},{'id':'betania','nombre':'Betania','region':'Huila','presa':None,'limites':BOUNDS['betania']}],'variables':[]}
    if path.endswith('/estado'):return {'exito':True}
    if path.endswith('/resumen.json'):return {'embalse':reservoir,'generado_utc':'2026-12-09T12:03:05Z','estado_general':'normal','sintesis':'Resumen publicado','ultima_escena':{'fecha':'2026-12-08','calidad':'no_valido','cobertura_pct':0},'ultima_escena_valida':{'fecha':'2026-11-13'},'indicadores':[],'pronostico':{}}
    if path.endswith('/serie_mensual.json') or path.endswith('/serie_escena.json'):return {'registros':[]}
    if path.endswith('/alertas.json'):return {'activas':[],'historico':[]}
    if path.endswith('/capas.json'):
        return {'capas':[{'fecha':month+'-01','capa':kind,'url':f'{rid}/capas/{month}_{kind}.png','limites':BOUNDS[rid]} for month in ['2026-10','2026-11'] for kind in TYPES],
          'leyendas':{'rgb':{'bandas':['B04','B03','B02']},**{kind:{'min':0,'max':1,'paleta':['#000000','#ffffff'],'etiqueta':kind.upper()} for kind in TYPES if kind!='rgb'}}}
    if path.endswith('/poligonos.json'):return {'poligonos':[{'periodo_id':'2026-11','calidad':'valido','url':rid+'/poligonos/2026-11.geojson'}]}
    if path.endswith('.geojson'):return {'type':'FeatureCollection','features':[]}
    if path.endswith('/bitacora.json') or path.endswith('/clasificador.json') or path.endswith('/cuenca_bosque.json'):return {}
    return None

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':1280,'height':900})
    failures=[];polygon_requests=[]
    page.on('pageerror',lambda e:failures.append(str(e)))
    def handler(route):
        from urllib.parse import urlparse
        url=urlparse(route.request.url);path=url.path
        if path.endswith('/asset'):
            route.fulfill(status=200,content_type='image/png',body=PNG);return
        if '/poligono/' in path:
            polygon_requests.append(path);route.fulfill(json={'type':'FeatureCollection','features':[]});return
        result=data(path)
        if result is None:route.fulfill(status=404,json={'error':'not found'})
        else:route.fulfill(json=result)
    page.route(ORIGIN+'/api/public/v1/hermes/**',handler)
    page.route('https://server.arcgisonline.com/**',lambda r:r.fulfill(status=200,content_type='image/png',body=PNG))
    page.route('https://{a,b,c,d}.basemaps.cartocdn.com/**',lambda r:r.fulfill(status=200,content_type='image/png',body=PNG))
    # Amaní y Betania están habilitados: cada URL abre su embalse.
    for rid in ['amani','betania']:
        page.goto(ORIGIN+'/hermes?embalse='+rid+'&embed=1#mapa')
        expect(page.locator('#reservoir')).to_have_value(rid)
        expect(page.get_by_role('heading',name='Observación satelital de embalses')).to_be_visible()
        expect(page.locator('#layer option')).to_have_count(6)
        expect(page.locator('#layer-date option')).to_have_count(2)
        for kind in TYPES:
            page.locator('#layer').select_option(kind)
            page.wait_for_function("(kind)=>document.querySelector('#map .leaflet-image-layer')?.src.includes('_'+kind+'.png')",arg=kind)
            expect(page.locator('#layer-legend')).to_be_visible()
        page.locator('#layer-date').select_option('2026-11')
        page.wait_for_function("()=>document.querySelector('#map .leaflet-image-layer')?.src.includes('2026-11_')")
        expect(page.locator('#layer-status')).to_contain_text('2026-11')
        expect(page.locator('#map-base')).to_have_value('sat')
        page.screenshot(path=f'ui-checks/hermes-{rid}-solicitado-capas.png',full_page=True)
    assert polygon_requests and all('/poligono/2026-11.geojson' in p for p in polygon_requests),polygon_requests
    assert any('/amani/' in p for p in polygon_requests) and any('/betania/' in p for p in polygon_requests),polygon_requests
    assert not failures,failures
    browser.close()
