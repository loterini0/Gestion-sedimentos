import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'hermes_api.dart';
import 'data.dart';
import 'theme.dart';

class HermesDashboardPage extends StatefulWidget {
  const HermesDashboardPage({super.key,this.client,this.networkLayers=true,this.onAccessibility,this.onTheme,this.dark=false});
  final HermesClient? client;
  final bool networkLayers,dark;
  final VoidCallback? onAccessibility,onTheme;
  @override State<HermesDashboardPage> createState()=>_HermesDashboardPageState();
}
class _HermesDashboardPageState extends State<HermesDashboardPage> {
  Map<String,dynamic> _asStringMap(dynamic value)=>value is Map?value.map((key,item)=>MapEntry(key.toString(),item)):<String,dynamic>{};
  late final HermesClient client=widget.client??HermesClient();
  HermesReservoirData? data;
  Map<String,dynamic>? status;
  List<Map<String,dynamic>> reservoirs=[];
  String reservoir='amani',variable='ndti_mediana',sceneVariable='ndti_mediana',layer='ndti',layerDate='',message='',mapBase='sat';
  double layerOpacity=.85;
  bool showWater=true,showDomain=true,showWatershed=false,showDam=true,loading=false;
  @override void initState(){super.initState();refresh();}
  @override void dispose(){client.dispose();super.dispose();}
  Future<void> refresh()async{
    client.lastFetchWasStale=false;
    setState(()=>loading=true);
    try{
      final values=await Future.wait([client.status().catchError((_) => <String,dynamic>{'exito':false}),client.catalog().catchError((_) => <String,dynamic>{'embalses':[]}),client.reservoir(reservoir)]);
      if(!mounted)return;
      setState(()=>status=values[0] as Map<String,dynamic>);
      final catalog=values[1] as Map<String,dynamic>;
      setState(()=>reservoirs=((catalog['embalses'] as List?)??const[]).whereType<Map<String,dynamic>>().toList());
      final next=values[2] as HermesReservoirData;
      setState(()=>data=next);
      if(status?['exito']==false||client.lastFetchWasStale){setState(()=>message='');}
      else setState(()=>message='');
    }catch(e){if(mounted)setState(()=>message='');}
    finally{if(mounted)setState(()=>loading=false);}
  }
  String value(dynamic v)=>v is num?v.toStringAsFixed(3).replaceFirst(RegExp(r'0+$'),'').replaceFirst(RegExp(r'\.$'),'').replaceAll('.',','):'—';
  String date(dynamic v)=>v is String&&v.length>=10?v.substring(0,10):'Sin fecha';
  Widget _allFields(Map<String,dynamic> item){if(item.isEmpty)return const SizedBox.shrink();return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[for(final entry in item.entries)Padding(padding:const EdgeInsets.symmetric(vertical:2),child:Text('${entry.key.replaceAll('_',' ')}: ${entry.value??'—'}',style:const TextStyle(fontSize:11,height:1.45)))]);}
  @override Widget build(BuildContext context){
    final d=data,colors=Theme.of(context).colorScheme;
    final reservoirOptions=reservoirs.isEmpty?const[DropdownMenuItem<String>(value:'amani',child:Text('Amaní · Caldas')),DropdownMenuItem<String>(value:'betania',child:Text('Betania · Huila'))]:reservoirs.map((r)=>DropdownMenuItem<String>(value:r['id'] as String,child:Text('${r['nombre']} · ${r['region']}'))).toList();
    return Scaffold(appBar:AppBar(title:LayoutBuilder(builder:(context,constraints)=>Text(constraints.maxWidth<360?'Sedimentos':'Gestión de sedimentos',maxLines:1,overflow:TextOverflow.ellipsis)),titleSpacing:12,actions:[if(widget.onTheme!=null)IconButton(tooltip:widget.dark?'Activar modo claro':'Activar modo oscuro',onPressed:widget.onTheme,icon:Icon(widget.dark?Icons.light_mode:Icons.dark_mode)),if(widget.onAccessibility!=null)IconButton(tooltip:'Opciones de accesibilidad',onPressed:widget.onAccessibility,icon:const Icon(Icons.accessibility_new)),IconButton(tooltip:'Actualizar datos',onPressed:loading?null:refresh,icon:const Icon(Icons.refresh))]),body:SafeArea(child:d==null?Center(child:loading?const CircularProgressIndicator():const Text('Los resultados publicados no están disponibles temporalmente.')):ListView(padding:const EdgeInsets.all(16),children:[
      const Text('OBSERVACIÓN SATELITAL · API V1',style:TextStyle(fontSize:11,letterSpacing:1.2)),const SizedBox(height:12),
      const Text('Resultados científicos publicados',style:TextStyle(fontSize:25,fontWeight:FontWeight.w600)),const SizedBox(height:16),
      DropdownButtonFormField<String>(initialValue:reservoir,isExpanded:true,decoration:const InputDecoration(labelText:'Embalse'),items:reservoirOptions,onChanged:loading?null:(v){if(v!=null)setState((){reservoir=v;data=null;layerDate='';});refresh();}),
      const SizedBox(height:12),Text(d.summary['embalse']?['nombre'] as String? ?? reservoir,style:const TextStyle(fontSize:18,fontWeight:FontWeight.w600)),
      Text('Estado general: ${d.summary['estado_general']??'sin dato'}',style:const TextStyle(fontSize:12)),
      Text('Datos generados: ${d.generatedUtc} UTC',style:mono.copyWith(fontSize:11,color:colors.onSurfaceVariant)),
      const SizedBox(height:12),_qualityBanner(d),
      const SizedBox(height:12),Text(d.summary['sintesis'] as String? ?? 'Sin síntesis publicada.',style:const TextStyle(fontSize:13,height:1.6)),
      const SizedBox(height:20),const Text('Indicadores',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      for(final item in d.indicators)_indicator(item,d),
      const SizedBox(height:16),const Text('Pronóstico publicado',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:10),_forecast(d),
      const SizedBox(height:20),const Text('Evolución mensual',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _series(d),
      const SizedBox(height:20),const Text('Alertas publicadas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      if(d.activeAlerts.isEmpty)const Text('No hay alertas activas publicadas para este embalse.'),
      for(final alert in d.activeAlerts)Card(child:Padding(padding:const EdgeInsets.all(12),child:_allFields(alert))),
      if(d.historicalAlerts.isNotEmpty)const Padding(padding:EdgeInsets.only(top:12,bottom:6),child:Text('Historial reciente',style:TextStyle(fontWeight:FontWeight.w600))),
      for(final alert in d.historicalAlerts)Card(child:Padding(padding:const EdgeInsets.all(10),child:_allFields(alert))),
      const SizedBox(height:18),_bitacora(d),
      const SizedBox(height:18),_classifier(d),
      const SizedBox(height:18),_forest(d),
      const SizedBox(height:18),_polygonInventory(d),
      const SizedBox(height:18),_sceneRecords(d),
      const SizedBox(height:20),const Text('Capas geográficas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _map(d),
      const SizedBox(height:16),const TechnicalNote('NDTI y la razón B04/B03 son indicadores relativos, no concentraciones medidas. NDWI se usa para delimitar agua, no para estimar sedimentos. Los valores en mg/L o FNU se muestran como estimados, sin calibrar. Los niveles de alerta se toman directamente de HERMES.'),
      const SizedBox(height:20),const Text('Fuente: HERMES API v1 · Los resultados son públicos. La exportación se realiza desde el espacio autorizado.',style:TextStyle(fontSize:12,height:1.6)),
    ])));
  }
  Widget _qualityBanner(HermesReservoirData d){
    final latest=_asStringMap(d.summary['ultima_escena']);
    final valid=_asStringMap(d.summary['ultima_escena_valida']);
    final quality=latest['calidad']??'sin_dato';
    return TechnicalNote('Última escena: ${date(latest['fecha'])} · ${quality.toString().replaceAll('_',' ')} · cobertura ${value(latest['cobertura_pct'])} %. Última escena válida: ${date(valid['fecha'])}. No se presenta una escena parcial o no válida como medición confiable.');
  }
  Widget _indicator(Map<String,dynamic> item,HermesReservoirData d){
    final uncal=item['tipo_dato']=='estimado_no_calibrado';
    final source=d.monthlyRecords.where((r)=>r['variable']==item['variable']&&r['fecha']==item['fecha']).map((r)=>r['fuente'] as String?).firstOrNull??d.monthlyRecords.where((r)=>r['variable']==item['variable']).map((r)=>r['fuente'] as String?).firstOrNull??'Fuente no detallada en el resumen';
    return Card(child:Padding(padding:const EdgeInsets.all(13),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text(item['nombre'] as String? ?? item['variable'] as String? ?? 'Indicador',style:const TextStyle(fontWeight:FontWeight.w600)),
        const SizedBox(height:5),Text('${date(item['fecha'])} · ${item['calidad']??'sin calidad'} · Nivel: ${item['nivel']??'no_aplica'}',style:const TextStyle(fontSize:11)),
        if(uncal)const Text('Estimado, sin calibrar',style:TextStyle(fontSize:11,color:Color(0xffb45309))),
        Text('Fuente: $source',style:const TextStyle(fontSize:10,height:1.5)),
        _allFields(item),
      ]),
      const SizedBox(height:8),Align(alignment:Alignment.centerRight,child:Column(crossAxisAlignment:CrossAxisAlignment.end,children:[Text(value(item['valor']),style:mono.copyWith(fontSize:19)),Text(item['unidad'] as String? ?? '',style:mono.copyWith(fontSize:10))])),
    ])));
  }
  Widget _forecast(HermesReservoirData d){
    final forecast=_asStringMap(d.summary['pronostico']);
    final ranges=_asStringMap(forecast['rangos']);
    if(ranges.isEmpty)return const Text('No hay rangos de pronóstico publicados.');
    return Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Text('Periodo: ${forecast['periodo']??'sin fecha'} · ${forecast['n_referencia']??'—'} observaciones de referencia',style:const TextStyle(fontSize:12)),
      const SizedBox(height:8),for(final entry in ranges.entries)Padding(padding:const EdgeInsets.symmetric(vertical:6),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(entry.key.replaceAll('_',' ')),Text('${value((entry.value as List)[0])} – ${value((entry.value as List)[1])}',style:mono.copyWith(fontSize:12))])),
      const Text('Rangos publicados por HERMES. No son una predicción física ni una garantía.',style:TextStyle(fontSize:11,height:1.5)),
    ])));
  }
  Widget _bitacora(HermesReservoirData d){
    final performance=_asStringMap(d.log['desempeno']);
    final entries=(d.log['entradas'] as List? ?? const[]).whereType<Map<String,dynamic>>();
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      const Text('Verificación del pronóstico',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),const SizedBox(height:8),
      Text('Aciertos: ${performance['aciertos']??'—'} / ${performance['evaluaciones']??'—'} · Tasa: ${performance['tasa']==null?'—':'${((performance['tasa'] as num)*100).toStringAsFixed(1)} %'}',style:mono.copyWith(fontSize:12)),
      _allFields(performance),
      _allFields(Map<String,dynamic>.from(d.log)..remove('entradas')..remove('desempeno')),
      for(final entry in entries)Padding(padding:const EdgeInsets.symmetric(vertical:5),child:_allFields(entry)),
    ]);
  }
  Widget _classifier(HermesReservoirData d){
    final model=d.classifier;if(model.isEmpty)return const Text('No hay métricas de clasificador publicadas.');
    return Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Evaluación del clasificador de agua',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),const SizedBox(height:8),
      Text('${model['modelo']??'Clasificador'} · Estado: ${model['estado']??'sin dato'}'),
      Text('Exactitud: ${model['exactitud_global']==null?'—':'${((model['exactitud_global'] as num)*100).toStringAsFixed(2)} %'} · Kappa: ${value(model['kappa'])} · IoU: ${value(model['iou_rf_ndwi_mediana'])}',style:mono.copyWith(fontSize:11)),
      if(model['limitacion'] is String)Text(model['limitacion'] as String,style:const TextStyle(fontSize:11,height:1.5)),
      Text('Entrenado: ${model['entrenado_utc']??'fecha no informada'} · Fuente: HERMES API v1',style:const TextStyle(fontSize:10,height:1.5)),
      _allFields(model),
    ])));
  }
  Widget _forest(HermesReservoirData d){
    final rows=(d.forest['perdida_anual'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList();
    if(rows.isEmpty)return const SizedBox.shrink();
    final total=rows.fold<double>(0,(sum,r)=>sum+((r['ha'] as num?)?.toDouble()??0));
    return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Cuenca y cobertura forestal',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),
      Text('Pérdida acumulada reportada: ${value(total)} ha · ${d.forest['fuente_perdida']??'Fuente no informada'}',style:const TextStyle(fontSize:11,height:1.5)),
      for(final row in rows.reversed)Padding(padding:const EdgeInsets.symmetric(vertical:3),child:_allFields(row)),
      _allFields(Map<String,dynamic>.from(d.forest)..remove('perdida_anual')),
    ]);
  }
  Widget _polygonInventory(HermesReservoirData d){
    final items=(d.polygons['poligonos'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList()..sort((a,b)=>(b['periodo_id'] as String? ?? '').compareTo(a['periodo_id'] as String? ?? ''));
    return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Inventario de polígonos mensuales',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),
      if(items.isEmpty)const Text('No hay inventario de polígonos publicado para este embalse.'),
      for(final item in items)Padding(padding:const EdgeInsets.symmetric(vertical:4),child:_allFields(item)),
    ]);
  }
  Widget _sceneRecords(HermesReservoirData d){
    final vars=d.sceneRecords.map((r)=>r['variable'] as String? ?? '').where((v)=>v.isNotEmpty).toSet().toList()..sort();
    if(vars.isNotEmpty&&!vars.contains(sceneVariable))sceneVariable=vars.first;
    final rows=d.sceneRecords.where((r)=>r['variable']==sceneVariable).toList()..sort((a,b)=>(b['fecha'] as String).compareTo(a['fecha'] as String));
    return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Observaciones por escena',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),
      if(vars.isNotEmpty)DropdownButtonFormField<String>(key:ValueKey('scene-variable-$sceneVariable'),initialValue:sceneVariable,isExpanded:true,decoration:const InputDecoration(labelText:'Variable de escena'),items:vars.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)setState(()=>sceneVariable=v);}),
      if(rows.isEmpty)const Text('No hay observaciones individuales disponibles para esta variable.'),
      for(final row in rows)Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Wrap(spacing:10,runSpacing:4,children:[Text(date(row['fecha']),style:const TextStyle(fontSize:12)),Text(value(row['valor']),style:mono.copyWith(fontSize:12)),Text(row['calidad'] as String? ?? '',style:const TextStyle(fontSize:10))]),
        if(row['tipo_dato']=='estimado_no_calibrado')const Text('Estimado, sin calibrar',style:TextStyle(fontSize:10,color:Color(0xffb45309))),
        Text('Fuente: ${row['fuente']??'No informada'}',style:const TextStyle(fontSize:10,height:1.4)),
        _allFields(row),
      ])),
    ]);
  }
  Widget _series(HermesReservoirData d){
    final colors=Theme.of(context).colorScheme;
    final vars=(d.monthly['registros'] as List? ?? const[]).whereType<Map<String,dynamic>>().map((r)=>r['variable'] as String).where((v)=>v.isNotEmpty).toSet().toList()..sort();
    if(vars.isEmpty)return const TechnicalNote('No hay una serie mensual publicada para este embalse. Las demás capas y productos disponibles se mantienen visibles.');
    if(!vars.contains(variable))variable=vars.first;
    final records=((d.monthly['registros'] as List?)??const[]).whereType<Map<String,dynamic>>().where((r)=>r['variable']==variable).toList()..sort((a,b)=>(a['fecha'] as String).compareTo(b['fecha'] as String));
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey(variable),initialValue:variable,decoration:const InputDecoration(labelText:'Variable'),items:vars.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)setState(()=>variable=v);}),
      const SizedBox(height:10),Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        SizedBox(height:220,child:CustomPaint(size:const Size(double.infinity,220),painter:_HermesChart(records,colors.primary,colors.outlineVariant))),
        const Text('Los meses no válidos se excluyen; los parciales se muestran con marcador hueco. No se interpolan los vacíos.',style:TextStyle(fontSize:11,height:1.5)),
      ]))),
      const SizedBox(height:8),for(final row in records.reversed)Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Wrap(spacing:10,runSpacing:4,children:[Text(date(row['fecha']),style:const TextStyle(fontSize:12)),Text(value(row['valor']),style:mono.copyWith(fontSize:12)),Text(row['unidad'] as String? ??'',style:const TextStyle(fontSize:11)),Text(row['calidad'] as String? ??'',style:const TextStyle(fontSize:10))]),if(row['tipo_dato']=='estimado_no_calibrado')const Text('Estimado, sin calibrar',style:TextStyle(fontSize:10,color:Color(0xffb45309))),Text('Fuente: ${row['fuente']??'No informada'}',style:const TextStyle(fontSize:10,height:1.4)),_allFields(row)])),
    ]);
  }
  List<MapRing> _safeRings(Map<String,dynamic> geo){try{return parseBoundary(geo);}catch(_){return const [];}}
  List<Polygon> _polygons(List<MapRing> rings,Color color)=>rings.map((ring)=>Polygon(points:ring.outer.map((p)=>LatLng(p[1],p[0])).toList(),holePointsList:ring.holes.map((hole)=>hole.map((p)=>LatLng(p[1],p[0])).toList()).toList(),color:color.withValues(alpha:.045),borderColor:color,borderStrokeWidth:1.5)).toList();
  Future<void> _changeLayerDate(String period) async {
    final requestedReservoir=reservoir;
    setState(()=>layerDate=period);
    try {
      final geo=await client.polygon(requestedReservoir,period);
      if(mounted&&reservoir==requestedReservoir&&layerDate==period&&data!=null)setState(()=>data=data!.withMonthlyPolygon(geo));
    } catch (_) {
      if(mounted&&reservoir==requestedReservoir&&layerDate==period&&data!=null)setState(()=>data=data!.withMonthlyPolygon({}));
    }
  }
  Widget _map(HermesReservoirData d){
    final entries=(d.layers['capas'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList();
    final types=entries.map((e)=>e['capa'] as String? ??'').where((s)=>s.isNotEmpty).toSet().toList()..sort();
    if(!types.contains(layer)&&types.isNotEmpty)layer=types.first;
    final dates=entries.where((e)=>e['capa']==layer).map((e)=>(e['fecha'] as String).substring(0,7)).toSet().toList()..sort((a,b)=>b.compareTo(a));
    final selectedDate=dates.contains(layerDate)?layerDate:(dates.isEmpty?'':dates.first);
    final selected=entries.where((e)=>e['capa']==layer&&e['fecha'].toString().startsWith(selectedDate)).firstOrNull;
    if(selected==null)return const TechnicalNote('No hay capas geográficas publicadas para esta selección.');
    final bounds=selected['limites'] as List;
    final south=(bounds[0][0] as num).toDouble(),west=(bounds[0][1] as num).toDouble(),north=(bounds[1][0] as num).toDouble(),east=(bounds[1][1] as num).toDouble();
    final area=LatLngBounds(LatLng(south,west),LatLng(north,east));
    final domainRings=_safeRings(d.domain),watershedRings=_safeRings(d.watershed),monthlyRings=_safeRings(d.monthlyPolygon);
    final polygons=[if(showDomain)..._polygons(domainRings,Colors.white),if(showWatershed)..._polygons(watershedRings,Colors.deepOrange),if(showWater)..._polygons(monthlyRings,Colors.cyanAccent)];
    final reservoirInfo=reservoirs.where((r)=>r['id']==reservoir).firstOrNull??{};
    final dam=reservoirInfo['presa'] is List?(reservoirInfo['presa'] as List):const[];
    final uri=Uri.parse(client.base).resolve(selected['url'] as String);
    final legend=(d.layers['leyendas'] as Map?)?[layer];
    final palette=(legend is Map?legend['paleta']:null) as List? ?? const[];
    final legendLabel=legend is Map?legend['etiqueta'] as String? ?? layer.toUpperCase():layer.toUpperCase();
    final colors=palette.map((v)=>Color(int.parse(v.toString().replaceFirst('#','ff'),radix:16))).toList();
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey('layer-$layer'),initialValue:layer,isExpanded:true,decoration:const InputDecoration(labelText:'Capa'),items:types.map((v)=>DropdownMenuItem(value:v,child:Text(v.toUpperCase()))).toList(),onChanged:(v){if(v!=null){setState(()=>layer=v);final nextDates=entries.where((e)=>e['capa']==v).map((e)=>(e['fecha'] as String).substring(0,7)).toSet().toList()..sort((a,b)=>b.compareTo(a));if(nextDates.isNotEmpty)_changeLayerDate(nextDates.first);}}),
      if(dates.isNotEmpty)DropdownButtonFormField<String>(key:ValueKey('layer-date-$selectedDate'),initialValue:selectedDate,isExpanded:true,decoration:const InputDecoration(labelText:'Mes de la capa'),items:dates.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)_changeLayerDate(v);}),
      DropdownButtonFormField<String>(key:ValueKey('map-base-$mapBase'),initialValue:mapBase,isExpanded:true,decoration:const InputDecoration(labelText:'Fondo del mapa'),items:const[DropdownMenuItem(value:'sat',child:Text('Satélite de alta resolución')),DropdownMenuItem(value:'mapa',child:Text('Mapa claro'))],onChanged:(v){if(v!=null)setState(()=>mapBase=v);}),
      Wrap(spacing:12,runSpacing:4,children:[
        FilterChip(label:const Text('Contorno del agua'),selected:showWater,onSelected:(v)=>setState(()=>showWater=v)),
        FilterChip(label:const Text('Dominio JRC'),selected:showDomain,onSelected:(v)=>setState(()=>showDomain=v)),
        if(d.watershed.isNotEmpty)FilterChip(label:const Text('Cuenca aportante'),selected:showWatershed,onSelected:(v)=>setState(()=>showWatershed=v)),
        if(dam.length==2)FilterChip(label:const Text('Presa'),selected:showDam,onSelected:(v)=>setState(()=>showDam=v)),
      ]),
      Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[Row(mainAxisAlignment:MainAxisAlignment.spaceBetween,children:[Flexible(child:const Text('Opacidad',style:TextStyle(fontSize:12),overflow:TextOverflow.ellipsis)),Text('${(layerOpacity*100).round()} %',style:mono.copyWith(fontSize:11))]),Slider(value:layerOpacity,min:.2,max:1,divisions:16,label:'${(layerOpacity*100).round()} %',onChanged:(v)=>setState(()=>layerOpacity=v))]),
      SizedBox(height:300,child:FlutterMap(key:ValueKey('${reservoir}-${layer}-${selectedDate}-${mapBase}-${showWater}-${showDomain}-${showWatershed}-${showDam}'),options:MapOptions(initialCameraFit:CameraFit.bounds(bounds:area,padding:const EdgeInsets.all(16)),minZoom:7,maxZoom:18),children:[
        if(widget.networkLayers&&mapBase=='sat')TileLayer(urlTemplate:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',userAgentPackageName:'co.edu.unal.sedimentos.gestion_sedimentos',maxZoom:19),
        if(widget.networkLayers&&mapBase=='mapa')TileLayer(urlTemplate:'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',subdomains:const['a','b','c','d'],userAgentPackageName:'co.edu.unal.sedimentos.gestion_sedimentos',maxZoom:19),
        if(widget.networkLayers)OverlayImageLayer(overlayImages:[OverlayImage(bounds:area,imageProvider:NetworkImage(uri.toString()),opacity:layerOpacity)]),
        if(polygons.isNotEmpty)PolygonLayer(polygons:polygons),
        RichAttributionWidget(attributions:[TextSourceAttribution(mapBase=='sat'?'Fondo: Esri, Maxar, Earthstar Geographics':'© OpenStreetMap · © CARTO')]),
        if(showDam&&dam.length==2)CircleLayer(circles:[CircleMarker(point:LatLng((dam[0] as num).toDouble(),(dam[1] as num).toDouble()),radius:7,color:Colors.red,borderColor:Colors.white,borderStrokeWidth:2)]),
      ])),
      if(layer=='rgb')const Text('Color natural · bandas B04, B03 y B02',style:TextStyle(fontSize:11)),
      if(colors.isNotEmpty)Padding(padding:const EdgeInsets.only(top:8),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(legendLabel,style:const TextStyle(fontSize:11,fontWeight:FontWeight.w600)),Container(height:10,decoration:BoxDecoration(borderRadius:BorderRadius.circular(3),gradient:LinearGradient(colors:colors))),if(legend is Map)Row(mainAxisAlignment:MainAxisAlignment.spaceBetween,children:[Text('${legend['min']??''}',style:mono.copyWith(fontSize:10)),Text('${legend['max']??''}',style:mono.copyWith(fontSize:10))]) ])),
      if(d.monthlyPolygon.isEmpty)const Padding(padding:EdgeInsets.only(top:6),child:Text('No hay un polígono mensual publicado para este periodo.',style:TextStyle(fontSize:11))),
      Text('${layer.toUpperCase()} · ${selected['fecha']} · ${layer=='ndti'?'Indicador relativo, sin calibrar':layer=='sst'?'Estimado, sin calibrar':'Capa publicada por HERMES'} · Fuente HERMES API v1',style:const TextStyle(fontSize:11,height:1.6)),
    ]);
  }
}
class _HermesChart extends CustomPainter {
  final List<Map<String,dynamic>> rows;final Color line,grid;
  _HermesChart(this.rows,this.line,this.grid);
  @override void paint(Canvas canvas,Size size){
    final valid=rows.where((r)=>r['calidad']!='no_valido'&&r['valor'] is num).toList();
    if(valid.isEmpty)return;
    final values=valid.map((r)=>(r['valor'] as num).toDouble()).toList(),lo=values.reduce((a,b)=>a<b?a:b),hi=values.reduce((a,b)=>a>b?a:b),span=(hi-lo)==0?1:hi-lo;
    const left=42.0,top=14.0,bottom=28.0;final width=size.width-left-8,height=size.height-top-bottom;
    for(var i=0;i<3;i++){final y=top+i*height/2;canvas.drawLine(Offset(left,y),Offset(size.width-8,y),Paint()..color=grid);final tp=TextPainter(text:TextSpan(text:(hi-i*span/2).toStringAsFixed(2),style:const TextStyle(fontSize:9)),textDirection:TextDirection.ltr)..layout();tp.paint(canvas,Offset(0,y-6));}
    Offset? previous;
    for(var i=0;i<rows.length;i++){final r=rows[i];final ok=r['calidad']!='no_valido'&&r['valor'] is num;if(!ok){previous=null;continue;}final v=(r['valor'] as num).toDouble();final x=left+(rows.length<2?0:i*width/(rows.length-1));final y=top+(hi-v)*height/span;final point=Offset(x,y);if(r['calidad']=='valido'&&previous!=null)canvas.drawLine(previous,point,Paint()..color=line..strokeWidth=2);if(r['calidad']=='parcial'){canvas.drawCircle(point,3.8,Paint()..color=Colors.orange..style=PaintingStyle.stroke..strokeWidth=1.5);}else{canvas.drawCircle(point,3.8,Paint()..color=line);}previous=point;}
  }
  @override bool shouldRepaint(covariant _HermesChart old)=>old.rows!=rows||old.line!=line||old.grid!=grid;
}
