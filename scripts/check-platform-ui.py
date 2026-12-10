"""Playwright smoke test for the public explorer (modo explorador) and the authenticated mode.

The fixture catalogue still lists Betania to prove that the page only offers Amaní."""
import base64,re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ORIGIN='http://127.0.0.1:4173'
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
Path('ui-checks').mkdir(exist_ok=True)
TYPES=['rgb','ndwi','ndti','ndci','sst','rf']
BOUNDS=[[5.419,-74.956],[5.573,-74.886]]
PALETTES={
 'ndwi':{'min':-1,'max':1,'paleta':['#8c510a','#f6e8c3','#c7eae5','#01665e'],'etiqueta':'NDWI'},
 'ndti':{'min':-.52,'max':-.02,'paleta':['#ffffd4','#fed98e','#fe9929','#d95f0e','#993404'],'etiqueta':'NDTI relativo'},
 'ndci':{'min':-.35,'max':.08,'paleta':['#f7fcf5','#c7e9c0','#74c476','#238b45','#00441b'],'etiqueta':'NDCI relativo'},
 'sst':{'min':1,'max':32,'paleta':['#fff7ec','#fdd49e','#fc8d59','#d7301f','#7f0000'],'etiqueta':'SST estimado, sin calibrar'},
 'rf':{'min':0,'max':1,'paleta':['#d9d9d9','#08519c'],'etiqueta':'Clasificador de agua'},
}
def reservoir_data(rid):
    if rid=='amani':
        name,region='Embalse Amaní (Central Miel I)','Norcasia, Caldas'
        bounds=[[5.419177,-74.956124],[5.573232,-74.886053]]
        dam=[5.56056,-74.88667]
    else:
        name,region='Embalse de Betania','Huila'
        bounds=[[2.499016,-75.549156],[2.720148,-75.414640]]
        dam=None
    return {'id':rid,'nombre':name,'region':region,'presa':dam,'limites':bounds,'area_referencia_km2':12.2 if rid=='amani' else None}
def payload(path):
    if path.endswith('/catalogo'):
        return {'embalses':[reservoir_data('amani'),reservoir_data('betania')],'variables':[]}
    if path.endswith('/estado'): return {'exito':True}
    rid='betania' if '/betania/' in path else 'amani'
    if path.endswith('/resumen.json'):
        return {'esquema':'hermes-api/v1','embalse':reservoir_data(rid),'generado_utc':'2026-12-09T12:03:05Z','estado_general':'normal','sintesis':'Resultados publicados por la fuente.','ultima_escena':{'fecha':'2026-12-08','calidad':'no_valido','cobertura_pct':0},'ultima_escena_valida':{'fecha':'2026-11-13'},'indicadores':[],'pronostico':{}}
    if path.endswith('/serie_mensual.json') or path.endswith('/serie_escena.json'): return {'registros':[]}
    if path.endswith('/alertas.json'): return {'activas':[],'historico':[]}
    if path.endswith('/capas.json'):
        layers=[]
        for month in ['2026-10','2026-11']:
            for kind in TYPES:
                layers.append({'fecha':month+'-01','periodo':'mensual','capa':kind,'url':f'{rid}/capas/{month}_{kind}.png','limites':reservoir_data(rid)['limites']})
        return {'capas':layers,'leyendas':{'rgb':{'tipo':'color_natural','bandas':['B04','B03','B02']},**PALETTES}}
    if path.endswith('/poligonos.json'):
        return {'poligonos':[{'periodo_id':'2026-11','fecha':'2026-11-01','calidad':'valido','url':rid+'/poligonos/2026-11.geojson'}]}
    if path.endswith('/dominio.geojson') or path.endswith('/cuenca.geojson') or path.endswith('.geojson'):
        return {'type':'FeatureCollection','features':[]}
    if path.endswith('/bitacora.json') or path.endswith('/clasificador.json') or path.endswith('/cuenca_bosque.json'): return {}
    return None

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':1366,'height':900})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    authenticated={'value':True}
    page.route(ORIGIN+'/api/public/v1/sesion',lambda route:route.fulfill(json={'autenticado':True,'rol':'consulta','descargas':False} if authenticated['value'] else {'autenticado':False}))
    def hermes(route):
        from urllib.parse import urlparse,parse_qs
        url=urlparse(route.request.url);path=url.path
        if path.endswith('/asset'):
            assert parse_qs(url.query)['path'][0].endswith('.png')
            route.fulfill(status=200,content_type='image/png',body=PNG);return
        if '/poligono/' in path:
            route.fulfill(json={'type':'FeatureCollection','features':[]});return
        data=payload(path)
        if data is None:route.fulfill(status=404,json={'error':'fixture resource not found'})
        else:route.fulfill(json=data)
    page.route(ORIGIN+'/api/public/v1/hermes/**',hermes)
    page.route('https://server.arcgisonline.com/**',lambda route:route.fulfill(status=200,content_type='image/png',body=PNG))
    page.route('https://{a,b,c,d}.basemaps.cartocdn.com/**',lambda route:route.fulfill(status=200,content_type='image/png',body=PNG))
    page.goto(ORIGIN+'/explorar?embalse=amani')
    frame=page
    expect(frame.get_by_role('heading',name='Observación satelital de embalses')).to_be_visible()
    expect(frame.get_by_role('tab')).to_have_count(6)
    expect(frame.get_by_role('tab',name='Resumen')).to_have_attribute('aria-selected','true')
    expect(frame.locator('#reservoir option')).to_have_count(1)
    expect(frame.locator('#reservoir')).to_have_value('amani')
    expect(frame.locator('#mode-banner')).to_contain_text('Modo autenticado')
    expect(frame.locator('#overview-map.leaflet-container')).to_be_visible()
    expect(frame.locator('#overview-map .leaflet-image-layer')).to_have_attribute('src',re.compile('_rgb'+r'\.png'))
    expect(frame.locator('#overview-list button')).to_have_count(1)
    frame.get_by_role('tab',name='Mapa y capas').click()
    expect(frame).to_have_url(re.compile('#mapa$'))
    expect(frame.locator('#map')).to_be_visible()
    expect(frame.locator('#layer option')).to_have_count(6)
    expect(frame.locator('#layer-date option')).to_have_count(2)
    frame.locator('#map').wait_for()
    for kind in TYPES:
        frame.locator('#layer').select_option(kind)
        expect(frame.locator('#map .leaflet-image-layer')).to_be_visible()
        expect(frame.locator('#map .leaflet-image-layer')).to_have_attribute('src',re.compile('_'+kind+r'\.png'))
    frame.locator('#layer-date').select_option('2026-10')
    expect(frame.locator('#map .leaflet-image-layer')).to_have_attribute('src',re.compile('2026-10_'))
    frame.locator('#map-base').select_option('mapa')
    frame.locator('#show-water').uncheck()
    frame.locator('#show-domain').uncheck()
    frame.locator('#show-watershed').check()
    frame.locator('#show-dam').uncheck()
    frame.locator('#layer-opacity').fill('0.5')
    frame.locator('#layer-date').select_option('2026-11')
    expect(frame.locator('#layer-legend')).to_be_visible()
    expect(frame.locator('#layer-status')).to_contain_text('Capa publicada por HERMES')
    expect(frame.locator('#download-polygon')).to_be_visible()
    expect(frame.locator('#download-polygon')).to_have_attribute('href',re.compile('/poligono/2026-11\\.geojson'))
    expect(frame.locator('#demo-banner')).to_be_hidden()
    frame.locator('#year').select_option('2026')
    expect(frame).to_have_url(re.compile('anio=2026'))
    expect(frame.locator('#layer-date option')).to_have_count(2)
    frame.get_by_role('tab',name='Series históricas').click()
    expect(frame.locator('#panel-series')).to_be_visible()
    expect(frame.locator('#monthly-head')).to_be_attached()
    expect(frame.locator('#map')).to_be_hidden()
    page.screenshot(path='ui-checks/plataforma-hermes-integrada.png',full_page=True)
    # Modo explorador: sin sesión, la información general sigue visible y las herramientas avanzadas se bloquean.
    authenticated['value']=False
    page.goto(ORIGIN+'/explorar?embalse=betania')
    expect(frame.locator('#reservoir')).to_have_value('amani')
    expect(frame.locator('#mode-banner')).to_contain_text('Modo explorador')
    frame.get_by_role('tab',name=re.compile('Pronóstico y bitácora')).click()
    expect(frame.locator('#panel-bitacora .h-lock')).to_be_visible()
    expect(frame.locator('#panel-bitacora .h-lock a[href="/login"]')).to_be_visible()
    frame.get_by_role('tab',name=re.compile('Cuenca y clasificador')).click()
    expect(frame.locator('#panel-cuenca .h-lock')).to_be_visible()
    frame.get_by_role('tab',name='Mapa y capas').click()
    expect(frame.locator('#map')).to_be_visible()
    expect(frame.locator('#download-polygon')).to_be_hidden()
    page.screenshot(path='ui-checks/explorador-publico.png',full_page=True)
    assert not errors,errors
    browser.close()
