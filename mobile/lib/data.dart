import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;

const variables = <String, (String, String)>{
  'area_agua': ('Área de agua', 'km²'),
  'cobertura_valida': ('Cobertura válida', '%'),
  'ndti_mediana': ('NDTI mediano', 'adimensional'),
  'razon_b04_b03': ('Razón B04/B03', 'adimensional'),
  'b04_mediana': ('B04 mediana', 'adimensional'),
};
String searchLabel(String value)=>value.toLowerCase().replaceAll('á','a').replaceAll('é','e').replaceAll('í','i').replaceAll('ó','o').replaceAll('ú','u').replaceAll('ü','u');
final reservoirIdPattern = RegExp(r'^[a-z0-9_-]+$');
class Observation {
  final String reservoir, date, variable, unit, type, source, quality, version;
  final double? rawValue;
  final double coverage;
  double? get value => quality == 'valido' ? rawValue : null;
  Observation.fromJson(Map<String, dynamic> json)
      : reservoir = json['embalse'] as String, date = json['fecha'] as String,
        variable = json['variable'] as String, unit = json['unidad'] as String,
        type = json['tipo_dato'] as String, source = json['fuente'] as String,
        quality = json['calidad'] as String, version = json['version'] as String,
        coverage = (json['cobertura_pct'] as num).toDouble(), rawValue = (json['valor'] as num?)?.toDouble() {
    final parsed = DateTime.tryParse(date);
    if (!reservoirIdPattern.hasMatch(reservoir) || parsed == null || parsed.year<1 || parsed.year>9999 || parsed.toIso8601String().substring(0,10) != date ||
        !variables.containsKey(variable) || variables[variable]!.$2 != unit ||
        !['valido','parcial','no_valido'].contains(quality) || !['observado','simulado','demo'].contains(type) ||
        !coverage.isFinite || coverage < 0 || coverage > 100 || source.isEmpty || version.isEmpty || (quality == 'valido' && rawValue == null)) {
      throw const FormatException('Registro de serie inválido');
    }
    final v=rawValue;
    if (v != null && (!v.isFinite || (variable=='ndti_mediana' && (v < -1 || v > 1)) ||
        (variable!='ndti_mediana' && v < 0) || (variable=='cobertura_valida' && v > 100))) throw const FormatException('Valor fuera del dominio');
  }
}
class Reservoir {
  final String id, name, region;
  final String? manifest;
  Reservoir.fromJson(Map<String,dynamic> json):id=json['id'] as String,name=json['name'] as String,region=json['region'] as String,manifest=json['manifest_url'] as String? {
    if(!reservoirIdPattern.hasMatch(id)||name.isEmpty) throw const FormatException('Embalse inválido.');
  }
}
class MapRing {
  final List<List<double>> outer;
  final List<List<List<double>>> holes;
  MapRing(this.outer,this.holes);
}
List<MapRing> parseBoundary(Map<String,dynamic> json) {
  final result=<MapRing>[];
  List<List<double>> ring(dynamic raw) {
    final points=(raw as List).map((p){final a=p as List;final x=(a[0] as num).toDouble(),y=(a[1] as num).toDouble();
      if(!x.isFinite||!y.isFinite||x.abs()>180||y.abs()>90) throw const FormatException('Coordenadas fuera de EPSG:4326.');
      return [x,y];}).toList();
    if(points.length<4||points.first[0]!=points.last[0]||points.first[1]!=points.last[1]) throw const FormatException('Anillo GeoJSON no cerrado.');
    return points;
  }
  for(final feature in json['features'] as List) {
    final g=feature['geometry'] as Map<String,dynamic>;
    final polys=g['type']=='Polygon'?[g['coordinates']]:g['type']=='MultiPolygon'?g['coordinates'] as List:throw const FormatException('Se requiere Polygon o MultiPolygon.');
    for(final p in polys){final rings=p as List;if(rings.isEmpty)throw const FormatException('Polígono vacío.');result.add(MapRing(ring(rings.first),rings.skip(1).map(ring).toList()));}
  }
  if(result.isEmpty)throw const FormatException('Contorno vacío.');
  return result;
}
class DemoPackage {
  final Map<String,dynamic> json;
  final List<Observation> observations;
  final Uint8List? imageBytes;
  final bool local;
  DemoPackage(this.json,{this.imageBytes,this.local=true}) : observations=(json['observations'] as List).map((v)=>Observation.fromJson(v as Map<String,dynamic>)).toList() {
    final id=reservoir.id;
    if(observations.any((r)=>r.reservoir!=id))throw const FormatException('Las series no corresponden al embalse seleccionado.');
    if(observations.map((r)=>'${r.variable}/${r.date}').toSet().length!=observations.length)throw const FormatException('Hay registros duplicados.');
    final b=bounds;
    if(!(processing&&b.isEmpty)&&(b.length!=4||b.any((v)=>!v.isFinite)||b[0]>=b[2]||b[1]>=b[3]||b[0]<-180||b[2]>180||b[1]<-90||b[3]>90))throw const FormatException('Extensión geográfica inválida.');
    if(json['boundary']?['type']=='FeatureCollection')parseBoundary(json['boundary'] as Map<String,dynamic>);
  }
  Reservoir get reservoir=>Reservoir.fromJson(json['reservoir'] as Map<String,dynamic>);
  bool get processing=>json['mode']=='procesamiento';
  bool get hasImage=>!processing||imageBytes!=null;
  List<Map<String,dynamic>> get layers=>((json['products'] as List?)??[]).map((v)=>v as Map<String,dynamic>).where((v)=>v['calidad']=='valido'&&v['url'] is String).toList();
  String get selectedLayer=>json['selected_layer'] as String? ?? '';
  List<double> get bounds {
    final raw=json['image']?['bounds'];if(raw is List)return raw.map((v)=>(v as num).toDouble()).toList();
    if(json['boundary']?['type']=='FeatureCollection'){
      final rings=parseBoundary(json['boundary'] as Map<String,dynamic>),points=rings.expand((r)=>r.outer).toList();
      return [points.map((p)=>p[0]).reduce((a,b)=>a<b?a:b),points.map((p)=>p[1]).reduce((a,b)=>a<b?a:b),points.map((p)=>p[0]).reduce((a,b)=>a>b?a:b),points.map((p)=>p[1]).reduce((a,b)=>a>b?a:b)];
    }return [];
  }
  String get imageDate=>json['image']?['fecha'] as String? ?? json['periodo'] as String? ?? '';
  String get source=>json['image']?['source'] as String? ?? json['source'] as String? ?? '';
  bool get isDemo=>observations.isEmpty||observations.every((r)=>r.type=='demo');
  static Future<DemoPackage> load() async {
    final data=jsonDecode(await rootBundle.loadString('assets/amani.json')) as Map<String,dynamic>;
    data['boundary']=jsonDecode(await rootBundle.loadString('assets/amani_boundary.geojson'));
    return DemoPackage(data);
  }
}
class MonthlyDelivery {
  final String id,period,version,type;
  MonthlyDelivery.fromJson(Map<String,dynamic> value):id=value['id'] as String,period=value['periodo'] as String,version=value['version'] as String,type=value['tipo_dato'] as String {
    if(!RegExp(r'^[0-9a-f-]{36}$').hasMatch(id)||!RegExp(r'^\d{4}-\d{2}-01$').hasMatch(period)||DateTime.tryParse(period)?.toIso8601String().substring(0,10)!=period)throw const FormatException('Entrega mensual inválida.');
  }
}
class ApiException implements Exception {
  final String message;final int status;
  ApiException(this.message,this.status);
  @override String toString()=>message;
}
class ApiClient {
  // HTTPS origin only. No Supabase keys or administrator credentials in the app.
  static const defaultBase=String.fromEnvironment('API_BASE_URL',defaultValue:'https://gesti-n-sedimentos.jloteror.workers.dev');
  final String base;
  final http.Client client;
  String? _token;
  Map<String,dynamic>? user;
  int _generation=0;
  ApiClient({http.Client? client,String? baseUrl}):client=client??http.Client(),base=baseUrl??defaultBase;
  bool get signedIn=>_token!=null&&user!=null;
  Uri safeUri(String path,{Uri? relativeTo}) {
    final origin=Uri.parse(base);
    if(origin.scheme!='https'||origin.host.isEmpty||origin.userInfo.isNotEmpty||!['','/'].contains(origin.path)||origin.hasQuery||origin.hasFragment)throw const FormatException('Origen de API inválido.');
    if(path.contains('..')||path.contains('%')||path.contains('\\'))throw const FormatException('Ruta no permitida.');
    final uri=(relativeTo??origin).resolve(path);
    if(uri.origin!=origin.origin||uri.userInfo.isNotEmpty||uri.hasFragment)throw const FormatException('Recurso externo no permitido.');
    return uri;
  }
  Future<http.Response> fetch(String path,{bool private=false,Map<String,String>? body,int limit=2000000}) async {
    final uri=safeUri(path);
    if(private&&_token==null)throw ApiException('Inicie sesión con una cuenta autorizada.',401);
    final generation=_generation,token=_token;
    final request=http.Request(body==null?'GET':'POST',uri)..followRedirects=false;
    request.headers.addAll({'Accept':'application/json',if(body!=null)'Content-Type':'application/json',if(private&&token!=null)'Authorization':'Bearer $token'});
    if(body!=null)request.body=jsonEncode(body);
    final streamed=await client.send(request).timeout(const Duration(seconds:20));
    if((streamed.contentLength??0)>limit)throw const FormatException('El recurso excede el tamaño permitido.');
    final bytes=BytesBuilder(copy:false);
    await for(final part in streamed.stream.timeout(const Duration(seconds:20))){bytes.add(part);if(bytes.length>limit)throw const FormatException('El recurso excede el tamaño permitido.');}
    if(private&&generation!=_generation)throw ApiException('La sesión cambió. Repita la consulta.',401);
    final response=http.Response.bytes(bytes.takeBytes(),streamed.statusCode,headers:streamed.headers);
    if(response.statusCode!=200){
      if(response.statusCode==401)logout();
      String message='No se pudo consultar el servicio (${response.statusCode}).';
      try{message=(jsonDecode(response.body) as Map)['error'] as String? ?? message;}catch(_){}
      throw ApiException(message,response.statusCode);
    }
    return response;
  }
  Future<Map<String,dynamic>> request(String path,{bool private=false,Map<String,String>? body}) async=>jsonDecode((await fetch(path,private:private,body:body)).body) as Map<String,dynamic>;
  Future<void> login(String email,String password) async {
    logout();
    final session=await request('/api/v1/login',body:{'email':email,'password':password});
    final token=session['access_token'];
    if(token is! String||!RegExp(r'^[a-zA-Z0-9._-]+$').hasMatch(token))throw const FormatException('Sesión inválida.');
    _token=token;
    // The server validates the active profile before enabling the team workspace.
    try{user=(await request('/api/v1/session',private:true))['user'] as Map<String,dynamic>;}
    catch(_){logout();rethrow;}
    if(user?['reservoirs'] is! List||(user!['reservoirs'] as List).isEmpty){logout();throw ApiException('Cuenta sin embalses autorizados.',403);}
  }
  Future<List<Reservoir>> catalog({required bool private}) async {
    final data=await request(private?'/api/v1/embalses':'/api/public/v1/embalses',private:private);
    return (data['items'] as List).map((r)=>Reservoir.fromJson(r as Map<String,dynamic>)).toList();
  }
  Future<DemoPackage> package(Reservoir reservoir,{required bool private}) async {
    late Map<String,dynamic> data;
    late String imagePath,boundaryPath;
    if(!private){
      data=await request('/api/public/v1/paquete?embalse=${Uri.encodeQueryComponent(reservoir.id)}');
      imagePath=data['image']['url'] as String;boundaryPath=data['boundary']['url'] as String;
      if(!imagePath.startsWith('/muestra/')||!boundaryPath.startsWith('/muestra/'))throw const FormatException('Muestra fuera del catálogo público.');
    }else{
      final manifest=reservoir.manifest;
      if(manifest==null||!RegExp(r'^/(?:j2-data/|reservoirs/[a-z0-9_-]+/).+\.json$').hasMatch(manifest))throw const FormatException('Paquete espacial no disponible.');
      final m=await request(manifest,private:true);
      if(m['reservoir']['id']!=reservoir.id)throw const FormatException('El paquete espacial no corresponde al embalse seleccionado.');
      final rows=await Future.wait(variables.keys.map((v)async=>(await request('/api/v1/series?embalse=${Uri.encodeQueryComponent(reservoir.id)}&variable=$v',private:true))['items'] as List));
      final image=m['image'] as Map<String,dynamic>;
      imagePath=safeUri(image['url'] as String,relativeTo:safeUri(manifest)).path;
      boundaryPath=safeUri(m['boundary']['url'] as String,relativeTo:safeUri(manifest)).path;
      data={'reservoir':m['reservoir'],'image':{'bounds':image['bounds'],'fecha':(image['acquired_at'] as String).substring(0,10),'source':image['source']},'observations':rows.expand((r)=>r).toList()};
    }
    if(data['reservoir']['id']!=reservoir.id)throw const FormatException('El paquete no corresponde al embalse seleccionado.');
    data['boundary']=await request(boundaryPath,private:private);
    final rgb=await fetch(imagePath,private:private,limit:12000000);
    if(!(rgb.headers['content-type']??'').startsWith('image/'))throw const FormatException('Imagen de referencia no disponible.');
    return DemoPackage(data,imageBytes:rgb.bodyBytes,local:false);
  }
  Future<List<MonthlyDelivery>> scientificDeliveries(Reservoir reservoir)async {
    final value=await request('/api/v1/procesamiento/entregas?embalse=${Uri.encodeQueryComponent(reservoir.id)}',private:true);
    return (value['items'] as List).map((r)=>MonthlyDelivery.fromJson(r as Map<String,dynamic>)).toList();
  }
  Future<DemoPackage> scientificPackage(Reservoir reservoir,MonthlyDelivery delivery)async {
    final value=await request('/api/v1/procesamiento/paquete?entrega=${delivery.id}',private:true);
    if(value['reservoir']['id']!=reservoir.id||value['id']!=delivery.id||value['periodo']!=delivery.period||value['version']!=delivery.version)throw const FormatException('El producto no corresponde a la entrega seleccionada.');
    final rows=(await request('/api/v1/procesamiento/series?embalse=${Uri.encodeQueryComponent(reservoir.id)}',private:true))['items'] as List;
    final selectedRows=rows.where((r)=>r['fecha']==delivery.period).toList();
    if(selectedRows.isEmpty||selectedRows.any((r)=>r['version']!=value['version']))throw const FormatException('La versión activa cambió durante la consulta. Actualice los productos.');
    final data={...value,'mode':'procesamiento','observations':rows};
    final products=(value['products'] as List).cast<Map<String,dynamic>>().where((p)=>p['calidad']=='valido'&&p['url'] is String).toList();
    final selected=products.where((p)=>p['producto']=='rgb').firstOrNull??products.firstOrNull;
    final package=DemoPackage(data,local:false);
    return selected==null?package:scientificLayer(package,selected['key'] as String);
  }
  Future<DemoPackage> scientificLayer(DemoPackage package,String key)async {
    final product=package.layers.where((p)=>p['key']==key).firstOrNull;
    if(product==null)throw const FormatException('Capa sin calidad válida.');
    final path=product['url'] as String;
    if(path!='/api/v1/procesamiento/archivo/${package.json['id']}/$key')throw const FormatException('La capa no pertenece a la entrega.');
    final response=await fetch(path,private:true,limit:5000000);
    if(!(response.headers['content-type']??'').startsWith('image/png'))throw const FormatException('Vista PNG no disponible.');
    return DemoPackage({...package.json,'selected_layer':key,'image':{'bounds':product['bounds'],'fecha':package.json['periodo'],'source':package.json['source']}},imageBytes:response.bodyBytes,local:false);
  }
  Future<String> exportCsv(String reservoir,String variable,{bool scientific=false}) async {
    if(user?['can_export']!=true)throw ApiException('Su cuenta no tiene permiso de descarga.',403);
    final response=await fetch('/api/v1/${scientific?'procesamiento/':''}exportar?embalse=${Uri.encodeQueryComponent(reservoir)}&variable=${Uri.encodeQueryComponent(variable)}',private:true);
    if(!(response.headers['content-type']??'').startsWith('text/csv'))throw const FormatException('Exportación no válida.');
    return utf8.decode(response.bodyBytes);
  }
  void logout(){_generation++;_token=null;user=null;}
  void dispose(){logout();client.close();}
}
