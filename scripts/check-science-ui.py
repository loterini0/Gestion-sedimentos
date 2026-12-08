"""Browser reception/consultation checks with synthetic API and upload fixtures only."""
import base64
import json
import subprocess
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent.parent
origin='http://127.0.0.1:4173'
bundle=json.loads((root/'public/platform-demo/amani.json').read_text())
outline=json.loads((root/'public/j2-data/amani_boundary.geojson').read_text())
rows=[{**r,'valor':r['valor'] if r['calidad']=='valido' else None} for r in bundle['observations']]
tile=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=')
out=root/'ui-checks';out.mkdir(exist_ok=True)
audits=[]

def audit(page,label):
    page.add_script_tag(path=str(root/'node_modules/axe-core/axe.min.js'))
    value=page.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {violations:r.violations,passes:r.passes.length};}")
    audits.append({'page':label,**value});(out/'accesibilidad-procesamiento.json').write_text(json.dumps(audits,ensure_ascii=False,indent=2))
    # Collect every view before reporting accessibility failures at the end.

def legacy(route,admin=False):
    u=urlparse(route.request.url)
    if u.path.endswith('/session'):route.fulfill(json={'user':{'email':'fixture@example.invalid','role':'administrador' if admin else 'consulta','can_export':admin,'reservoirs':['amani']}})
    elif u.path.endswith('/embalses'):route.fulfill(json={'items':[{**bundle['reservoir'],'manifest_url':'/j2-data/manifest.json'}]})
    elif u.path.endswith('/series'):route.fulfill(json={'items':[r for r in rows if r['variable']==parse_qs(u.query)['variable'][0]]})
    elif '/admin/usuarios' in u.path:route.fulfill(json={'items':[],'has_more':False,'actor_id':'00000000-0000-0000-0000-000000000001','reservoirs':[bundle['reservoir']]})
    else:route.fulfill(status=403,json={'error':'Operación fuera de la fixture'})

first='00000000-0000-0000-0000-000000000002'
last='00000000-0000-0000-0000-000000000003'
def summary(id,period):return {'id':id,'embalse':'amani','periodo':period,'version':'fixture-1','tipo_dato':'demo','estado':'activo','revision':3,'created_at':'2026-12-08T12:00:00Z'}
def monthly(id,period):
    return {**summary(id,period),'reservoir':bundle['reservoir'],'observations':[{**r,'version':'fixture-1'} for r in rows if r['fecha']==period],'boundary':outline,
      'products':[{'key':p+'_vista','producto':p,'calidad':'valido','bounds':bundle['image']['bounds'],'url':f'/api/v1/procesamiento/archivo/{id}/{p}_vista'} for p in ['rgb','ndti']],
      'originals':[{'key':'serie_csv','nombre':'serie_csv.csv','bytes':1234,'calidad':'valido'}],'source':'Fixture de navegador, no dato científico',
      'inventory':{'fuente':'Pruebas sintéticas','numero_escenas':0,'escenas':[]},'report':{'preparador':'Fixture de navegador','advertencias':[]},'gaps':['mascara_agua']}

with sync_playwright() as pw:
    browser=pw.chromium.launch();failures=[]
    science=browser.new_page(viewport={'width':1366,'height':900});science.on('pageerror',lambda e:failures.append(str(e)))
    mode={'value':'empty'};received=[]
    def scientific(route):
        u=urlparse(route.request.url);received.append(u.path)
        if mode['value']=='error':route.fulfill(status=503,json={'error':'Servicio de prueba no disponible. No se sustituye por una muestra.'});return
        if u.path.endswith('/embalses'):route.fulfill(json={'items':[bundle['reservoir']]})
        elif u.path.endswith('/entregas'):route.fulfill(json={'items':[] if mode['value']=='empty' else [summary(last,'2021-11-01'),summary(first,'2021-08-01')]})
        elif u.path.endswith('/paquete'):
            id=parse_qs(u.query)['entrega'][0];route.fulfill(json=monthly(id,'2021-11-01' if id==last else '2021-08-01'))
        elif u.path.endswith('/series'):route.fulfill(json={'items':[{**r,'version':'fixture-1'} for r in rows if r['fecha'] in ['2021-08-01','2021-11-01']]})
        elif '/archivo/' in u.path:route.fulfill(content_type='image/png',body=tile)
        else:route.fulfill(status=404,json={'error':'No es una operación de la fixture'})
    science.route(origin+'/api/v1/**',lambda r:legacy(r));science.route(origin+'/api/v1/procesamiento/**',scientific)
    science.route('https://tile.openstreetmap.org/**',lambda r:r.fulfill(content_type='image/png',body=tile))
    science.goto(origin+'/plataforma');expect(science.locator('.leaflet-image-layer')).to_be_visible()
    science.get_by_role('button',name='Productos recibidos',exact=True).click()
    expect(science.get_by_role('heading',name='Productos de procesamiento pendientes',exact=True)).to_be_visible()
    expect(science.locator('.leaflet-image-layer')).to_have_count(0);audit(science,'procesamiento-sin-datos')
    mode['value']='complete';science.get_by_role('button',name='Actualizar productos',exact=True).click()
    expect(science.locator('.leaflet-image-layer')).to_be_visible();assert last in science.locator('.leaflet-image-layer').get_attribute('src')
    science.get_by_label('Entrega mensual',exact=True).select_option(first)
    expect(science.locator('.leaflet-image-layer')).to_have_attribute('src',f'/api/v1/procesamiento/archivo/{first}/rgb_vista')
    science.get_by_text('Capas recibidas',exact=True).click();science.get_by_label('Capa recibida',exact=True).select_option('ndti_vista')
    expect(science.get_by_label('Leyenda NDTI',exact=True)).to_be_visible()
    expect(science.locator('.leaflet-image-layer')).to_have_attribute('src',f'/api/v1/procesamiento/archivo/{first}/ndti_vista')
    science.get_by_role('slider',name='Opacidad de la capa recibida',exact=True).press('Home');expect(science.locator('.leaflet-image-layer')).to_have_css('opacity','0')
    science.get_by_role('slider',name='Opacidad de la capa recibida',exact=True).press('End')
    for view,button in [('map','Visor geográfico'),('series','Evolución temporal'),('data','Datos y acceso')]:
        science.get_by_role('navigation').get_by_role('button',name=button,exact=True).click()
        if view=='series':
            expect(science.get_by_text('sin entrega',exact=True)).to_have_count(2)
            expect(science.get_by_role('button',name='Descargar CSV de procesamiento',exact=True)).to_be_disabled()
        if view=='data':expect(science.get_by_role('button',name='Descargar serie_csv.csv',exact=True)).to_be_disabled()
        for theme in ['light','dark']:
            if science.locator('html').get_attribute('data-theme')!=theme:science.get_by_role('button',name='Activar modo claro' if theme=='light' else 'Activar modo oscuro',exact=True).click()
            for width in [320,390,768,1366]:
                science.set_viewport_size({'width':width,'height':900});assert science.evaluate('document.documentElement.scrollWidth<=innerWidth'),(view,theme,width)
                science.screenshot(path=str(out/f'procesamiento-{view}-{theme}-{width}.png'),full_page=True)
            audit(science,'procesamiento-'+view+'-'+theme)
    science.get_by_role('button',name='Abrir opciones de accesibilidad',exact=True).click();panel=science.get_by_role('dialog',name='Opciones de accesibilidad');panel.get_by_role('slider',name='Tamaño del texto',exact=True).press('End');science.keyboard.press('Escape');science.set_viewport_size({'width':320,'height':900});assert science.evaluate('document.documentElement.scrollWidth<=innerWidth');audit(science,'procesamiento-200-320')
    mode['value']='error';science.get_by_role('button',name='Actualizar productos',exact=True).click();expect(science.get_by_role('alert')).to_contain_text('No se sustituye por una muestra');expect(science.locator('.leaflet-image-layer')).to_have_count(0)

    # Generate an actual canonical series-only package, then simulate scoped storage.
    code="""import fs from 'node:fs';import {observationsCsv,parseObservations} from './lib/platform/contract.ts';import {parseDelivery} from './lib/platform/delivery-contract.ts';const b=JSON.parse(fs.readFileSync('public/platform-demo/amani.json','utf8'));const rows=parseObservations(b.observations.filter(r=>r.fecha==='2021-08-01'));const inventory={fuente:'Fixture',numero_escenas:0,escenas:[]};const csv=observationsCsv(rows),inv=JSON.stringify(inventory);const hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');const m=parseDelivery({schema_version:'1.0',embalse:{id:'amani',nombre:'Amaní',region:'Caldas',pais:'Colombia'},periodo:'2021-08-01',version:'demo-1.0',tipo_dato:'demo',fuente:'Fixture de navegador',observaciones:rows,contorno:null,inventario:inventory,archivos:[{key:'serie_csv',nombre:'serie_csv.csv',bytes:Buffer.byteLength(csv),sha256:await hash(csv),mime:'text/csv',producto:'serie',uso:'original',calidad:'valido'},{key:'inventario_json',nombre:'inventario_json.json',bytes:Buffer.byteLength(inv),sha256:await hash(inv),mime:'application/json',producto:'inventario',uso:'original',calidad:'valido'}],informe:{preparador:'Fixture',advertencias:['Sin ráster: paquete de prueba.']}});process.stdout.write(JSON.stringify({manifest:m,csv,inventory:inv}));"""
    prepared=json.loads(subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',code],cwd=root,capture_output=True,text=True,check=True).stdout)
    delivery={**summary(first,'2021-08-01'),'version':'demo-1.0','estado':'borrador','revision':1,'manifest':prepared['manifest']};saved=[];uploads=[];operations=[]
    admin=browser.new_page(viewport={'width':1366,'height':900});admin.on('pageerror',lambda e:failures.append(str(e)))
    def reception(route):
        request=route.request;u=urlparse(request.url)
        if request.method=='GET':route.fulfill(json={'items':saved,'reservoirs':[bundle['reservoir']]});return
        body=request.post_data_json;operations.append((u.path,body))
        if u.path.endswith('/entregas'):saved.append(delivery);route.fulfill(status=201,json={'delivery':delivery})
        elif u.path.endswith('/enlace-carga'):
            file=next(f for f in prepared['manifest']['archivos'] if f['key']==body['key']);route.fulfill(json={'upload_url':f"https://fixture.supabase.co/storage/v1/object/upload/sign/sedimentos-originales/entregas/amani/{first}/{file['nombre']}?token=synthetic"})
        elif u.path.endswith('/comprobar'):delivery.update(estado='listo',revision=2);route.fulfill(json={'delivery':delivery})
        elif u.path.endswith('/activar'):assert body['confirmar'];delivery.update(estado='activo',revision=3);route.fulfill(json={'delivery':delivery})
        elif u.path.endswith('/retirar'):assert body['confirmar'];delivery.update(estado='retirado',revision=4);route.fulfill(json={'delivery':delivery})
        else:route.fulfill(status=404,json={'error':'Unknown fixture operation'})
    def upload(route):
        cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'PUT, OPTIONS','Access-Control-Allow-Headers':'content-type,x-upsert,cache-control'}
        if route.request.method=='OPTIONS':route.fulfill(status=204,headers=cors);return
        headers=route.request.all_headers();assert not headers.get('authorization') and not headers.get('cookie');uploads.append(route.request.url);route.fulfill(headers=cors,json={'Key':'synthetic'})
    admin.route(origin+'/api/v1/**',lambda r:legacy(r,True));admin.route(origin+'/api/v1/admin/entregas**',reception)
    admin.route('https://fixture.supabase.co/**',upload);admin.route('https://tile.openstreetmap.org/**',lambda r:r.fulfill(content_type='image/png',body=tile))
    admin.goto(origin+'/plataforma');admin.get_by_role('button',name='Administración',exact=True).click();expect(admin.get_by_text('No se han recibido entregas en esta página.',exact=False)).to_be_visible()
    admin.get_by_label('Archivos de la entrega preparada',exact=True).set_input_files([{'name':'paquete.json','mimeType':'application/json','buffer':json.dumps(prepared['manifest']).encode()},{'name':'serie_csv.csv','mimeType':'text/csv','buffer':prepared['csv'].encode()},{'name':'inventario_json.json','mimeType':'application/json','buffer':prepared['inventory'].encode()}])
    admin.get_by_role('button',name='Cargar y comprobar paquete',exact=True).click();expect(admin.get_by_text('Carga comprobada.',exact=False)).to_be_visible();assert len(uploads)==2
    expect(admin.get_by_role('button',name='Habilitar para el equipo',exact=True)).to_be_disabled();audit(admin,'recepcion-comprobada-sin-activar')
    admin.get_by_role('checkbox',name='Confirmo el cambio de disponibilidad para las cuentas autorizadas del equipo',exact=True).check();admin.get_by_role('button',name='Habilitar para el equipo',exact=True).click();expect(admin.get_by_text('Versión habilitada para el equipo.',exact=False)).to_be_visible();assert delivery['estado']=='activo'
    admin.get_by_role('checkbox',name='Confirmo el cambio de disponibilidad para las cuentas autorizadas del equipo',exact=True).check();admin.get_by_role('button',name='Retirar de consulta',exact=True).click();expect(admin.get_by_text('Versión retirada de consulta.',exact=False)).to_be_visible();assert delivery['estado']=='retirado'
    for width in [320,390,768,1366]:
        admin.set_viewport_size({'width':width,'height':900});assert admin.evaluate('document.documentElement.scrollWidth<=innerWidth'),('reception',width);admin.screenshot(path=str(out/f'recepcion-{width}.png'),full_page=True)
    audit(admin,'recepcion-retirada');assert not failures,failures
    violations=[(a['page'],a['violations']) for a in audits if a['violations']]
    assert not violations,violations
    assert all('fixture.supabase.co' in url for url in uploads)
    browser.close()
print('PASS: recepción, carga firmada simulada, comprobación, habilitación y retirada; meses con imágenes propias, vacíos, permisos, reflujo y accesibilidad automática.')
