import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'hermes_api.dart';
import 'theme.dart';

class HermesDashboardPage extends StatefulWidget {
  const HermesDashboardPage({super.key});
  @override State<HermesDashboardPage> createState()=>_HermesDashboardPageState();
}
class _HermesDashboardPageState extends State<HermesDashboardPage> {
  late final HermesClient client=HermesClient();
  HermesReservoirData? data;
  Map<String,dynamic>? status;
  String reservoir='amani',variable='ndti_mediana',layer='rgb',message='';
  bool loading=false;
  @override void initState(){super.initState();refresh();}
  @override void dispose(){client.dispose();super.dispose();}
  Future<void> refresh()async{
    setState(()=>loading=true);
    try{
      final values=await Future.wait([client.status(),client.reservoir(reservoir)]);
      if(!mounted)return;
      setState(()=>status=values[0] as Map<String,dynamic>);
      final next=values[1] as HermesReservoirData;
      setState(()=>data=next);
      if(status?['exito']==false){setState(()=>message='Actualización pendiente. Se muestran los últimos datos disponibles.');}
      else setState(()=>message='');
    }catch(e){if(mounted)setState(()=>message=data==null?'No se pudo consultar HERMES. Compruebe su conexión e intente de nuevo.':'No fue posible actualizar. Se conserva la última consulta cargada.');}
    finally{if(mounted)setState(()=>loading=false);}
  }
  String value(dynamic v)=>v is num?v.toStringAsFixed(3).replaceFirst(RegExp(r'0+$'),'').replaceFirst(RegExp(r'\.$'),'').replaceAll('.',','):'—';
  String date(dynamic v)=>v is String&&v.length>=10?v.substring(0,10):'Sin fecha';
  @override Widget build(BuildContext context){
    final d=data,colors=Theme.of(context).colorScheme;
    return Scaffold(appBar:AppBar(title:const Text('Resultados HERMES'),actions:[IconButton(tooltip:'Actualizar datos',onPressed:loading?null:refresh,icon:const Icon(Icons.refresh))]),body:SafeArea(child:d==null?Center(child:loading?const CircularProgressIndicator():Text(message)):ListView(padding:const EdgeInsets.all(16),children:[
      const Text('OBSERVACIÓN SATELITAL · API V1',style:TextStyle(fontSize:11,letterSpacing:1.2)),const SizedBox(height:12),
      const Text('Resultados científicos publicados',style:TextStyle(fontSize:25,fontWeight:FontWeight.w600)),const SizedBox(height:16),
      DropdownButtonFormField<String>(initialValue:reservoir,isExpanded:true,decoration:const InputDecoration(labelText:'Embalse'),items:const[DropdownMenuItem(value:'amani',child:Text('Amaní · Caldas')),DropdownMenuItem(value:'betania',child:Text('Betania · Huila'))],onChanged:loading?null:(v){if(v!=null)setState((){reservoir=v;data=null;});refresh();}),
      if(message.isNotEmpty)Padding(padding:const EdgeInsets.symmetric(vertical:12),child:TechnicalNote(message)),
      const SizedBox(height:12),Text(d.summary['embalse']?['nombre'] as String? ?? reservoir,style:const TextStyle(fontSize:18,fontWeight:FontWeight.w600)),
      Text('Datos generados: ${d.generatedUtc} UTC',style:mono.copyWith(fontSize:11,color:colors.onSurfaceVariant)),
      const SizedBox(height:12),_qualityBanner(d),
      const SizedBox(height:20),const Text('Indicadores',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      for(final item in d.indicators.where((x)=>x['calidad']!='no_valido'))_indicator(item,d),
      const SizedBox(height:16),const Text('Pronóstico publicado',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:10),_forecast(d),
      const SizedBox(height:20),const Text('Evolución mensual',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _series(d),
      const SizedBox(height:20),const Text('Alertas publicadas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      if(d.activeAlerts.isEmpty)const Text('No hay alertas activas publicadas para este embalse.'),
      for(final alert in d.activeAlerts)Card(child:Padding(padding:const EdgeInsets.all(12),child:Text('${alert['nivel']??'Aviso'} · ${alert['mensaje']??alert['motivo']??alert['variable']??''}'))),
      const SizedBox(height:18),_bitacora(d),
      const SizedBox(height:18),_classifier(d),
      const SizedBox(height:18),_forest(d),
      const SizedBox(height:18),_sceneRecords(d),
      const SizedBox(height:20),const Text('Capas geográficas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _map(d),
      const SizedBox(height:16),const TechnicalNote('NDTI es un indicador relativo de turbidez, no una concentración de sedimentos. Los valores en mg/L o FNU se muestran como estimados, sin calibrar. Los niveles de alerta se toman directamente de HERMES.'),
      const SizedBox(height:20),const Text('Fuente: HERMES API v1 · Los resultados son públicos. La exportación se realiza desde el espacio autorizado.',style:TextStyle(fontSize:12,height:1.6)),
    ]))));
  }
  Widget _qualityBanner(HermesReservoirData d){
    final latest=d.summary['ultima_escena'] as Map<String,dynamic>? ?? {};
    final valid=d.summary['ultima_escena_valida'] as Map<String,dynamic>? ??{};
    final quality=latest['calidad']??'sin_dato';
    return TechnicalNote('Última escena: ${date(latest['fecha'])} · ${quality.toString().replaceAll('_',' ')}. Última escena válida: ${date(valid['fecha'])}. No se presenta una escena parcial o no válida como medición confiable.');
  }
  Widget _indicator(Map<String,dynamic> item,HermesReservoirData d){
    final uncal=item['tipo_dato']=='estimado_no_calibrado';
    final source=d.monthlyRecords.where((r)=>r['variable']==item['variable']&&r['fecha']==item['fecha']).map((r)=>r['fuente'] as String?).firstOrNull??'Fuente no detallada en el resumen';
    return Card(child:Padding(padding:const EdgeInsets.all(13),child:Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text(item['nombre'] as String? ?? item['variable'] as String? ?? 'Indicador',style:const TextStyle(fontWeight:FontWeight.w600)),
        const SizedBox(height:5),Text('${date(item['fecha'])} · ${item['calidad']??'sin calidad'} · Nivel: ${item['nivel']??'no_aplica'}',style:const TextStyle(fontSize:11)),
        if(uncal)const Text('Estimado, sin calibrar',style:TextStyle(fontSize:11,color:Color(0xffb45309))),
        Text('Fuente: $source',style:const TextStyle(fontSize:10,height:1.5)),
      ])),
      const SizedBox(width:12),Column(crossAxisAlignment:CrossAxisAlignment.end,children:[Text(value(item['valor']),style:mono.copyWith(fontSize:19)),Text(item['unidad'] as String? ?? '',style:mono.copyWith(fontSize:10))]),
    ]))));
  }
  Widget _forecast(HermesReservoirData d){
    final forecast=d.summary['pronostico'] as Map<String,dynamic>? ?? {};
    final ranges=forecast['rangos'] as Map<String,dynamic>? ?? {};
    if(ranges.isEmpty)return const Text('No hay rangos de pronóstico publicados.');
    return Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Text('Periodo: ${forecast['periodo']??'sin fecha'} · ${forecast['n_referencia']??'—'} observaciones de referencia',style:const TextStyle(fontSize:12)),
      const SizedBox(height:8),for(final entry in ranges.entries)Padding(padding:const EdgeInsets.symmetric(vertical:6),child:Row(children:[Expanded(child:Text(entry.key.replaceAll('_',' '))),Text('${value((entry.value as List)[0])} – ${value((entry.value as List)[1])}',style:mono.copyWith(fontSize:12))])),
      const Text('Rangos publicados por HERMES. No son una predicción física ni una garantía.',style:TextStyle(fontSize:11,height:1.5)),
    ])));
  }
  Widget _bitacora(HermesReservoirData d){
    final performance=d.log['desempeno'] as Map<String,dynamic>? ?? {};
    final entries=(d.log['entradas'] as List? ?? const[]).whereType<Map<String,dynamic>>().take(3);
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      const Text('Verificación del pronóstico',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),const SizedBox(height:8),
      Text('Aciertos: ${performance['aciertos']??'—'} / ${performance['evaluaciones']??'—'} · Tasa: ${performance['tasa']==null?'—':'${((performance['tasa'] as num)*100).toStringAsFixed(1)} %'}',style:mono.copyWith(fontSize:12)),
      for(final entry in entries)Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Text('${date(entry['fecha'])}: ${entry['texto']??''}',style:const TextStyle(fontSize:12,height:1.5))),
    ]);
  }
  Widget _classifier(HermesReservoirData d){
    final model=d.classifier;if(model.isEmpty)return const Text('No hay métricas de clasificador publicadas.');
    return Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Evaluación del clasificador de agua',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),const SizedBox(height:8),
      Text('${model['modelo']??'Clasificador'} · Estado: ${model['estado']??'sin dato'}'),
      Text('Exactitud: ${model['exactitud_global']==null?'—':'${((model['exactitud_global'] as num)*100).toStringAsFixed(2)} %'} · Kappa: ${value(model['kappa'])} · IoU: ${value(model['iou_rf_ndwi_mediana'])}',style:mono.copyWith(fontSize:11)),
      if(model['limitacion'] is String)Text(model['limitacion'] as String,style:const TextStyle(fontSize:11,height:1.5)),
    ])));
  }
  Widget _forest(HermesReservoirData d){
    final rows=(d.forest['perdida_anual'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList();
    if(rows.isEmpty)return const SizedBox.shrink();
    final total=rows.fold<double>(0,(sum,r)=>sum+((r['ha'] as num?)?.toDouble()??0));
    return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Cuenca y cobertura forestal',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),
      Text('Pérdida acumulada reportada: ${value(total)} ha · ${d.forest['fuente_perdida']??'Fuente no informada'}',style:const TextStyle(fontSize:11,height:1.5)),
      for(final row in rows.reversed.take(4))Text('${row['anio']}: ${value(row['ha'])} ha',style:mono.copyWith(fontSize:11)),
    ]);
  }
  Widget _sceneRecords(HermesReservoirData d){
    final rows=d.sceneRecords.where((r)=>r['variable']==variable).toList()..sort((a,b)=>(b['fecha'] as String).compareTo(a['fecha'] as String));
    return Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Últimas observaciones por escena',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600)),
      if(rows.isEmpty)const Text('No hay observaciones individuales disponibles para esta variable.'),
      for(final row in rows.take(6))Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(children:[Expanded(child:Text(date(row['fecha']),style:const TextStyle(fontSize:12))),Text(value(row['valor']),style:mono.copyWith(fontSize:12)),const SizedBox(width:8),Text(row['calidad'] as String? ?? '',style:const TextStyle(fontSize:10))]),
        Text('Fuente: ${row['fuente']??'No informada'}',style:const TextStyle(fontSize:10,height:1.4)),
      ])),
    ]);
  }
  Widget _series(HermesReservoirData d){
    final colors=Theme.of(context).colorScheme;
    final records=((d.monthly['registros'] as List?)??const[]).whereType<Map<String,dynamic>>().where((r)=>r['variable']==variable).toList()..sort((a,b)=>(a['fecha'] as String).compareTo(b['fecha'] as String));
    final vars=(d.monthly['registros'] as List? ?? const[]).whereType<Map<String,dynamic>>().map((r)=>r['variable'] as String).toSet().toList()..sort();
    if(!vars.contains(variable)&&vars.isNotEmpty)variable=vars.first;
    final rows=records.where((r)=>r['calidad']!='no_valido'&&r['valor'] is num).toList();
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey(variable),initialValue:variable,decoration:const InputDecoration(labelText:'Variable'),items:vars.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)setState(()=>variable=v);}),
      const SizedBox(height:10),Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        SizedBox(height:220,child:CustomPaint(size:const Size(double.infinity,220),painter:_HermesChart(records,colors.primary,colors.outlineVariant))),
        const Text('Los meses no válidos se excluyen; los parciales se muestran con marcador hueco. No se interpolan los vacíos.',style:TextStyle(fontSize:11,height:1.5)),
      ]))),
      const SizedBox(height:8),for(final row in rows.reversed.take(12))Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Row(children:[Expanded(child:Text(date(row['fecha']),style:const TextStyle(fontSize:12))),Text(value(row['valor']),style:mono.copyWith(fontSize:12)),const SizedBox(width:8),Text(row['unidad'] as String? ??'',style:const TextStyle(fontSize:11)),const SizedBox(width:8),Text(row['calidad'] as String? ??'',style:const TextStyle(fontSize:10))])),
    ]);
  }
  Widget _map(HermesReservoirData d){
    final entries=(d.layers['capas'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList();
    final types=entries.map((e)=>e['capa'] as String? ??'').where((s)=>s.isNotEmpty).toSet().toList()..sort();
    if(!types.contains(layer)&&types.isNotEmpty)layer=types.first;
    final dates=entries.where((e)=>e['capa']==layer).map((e)=>(e['fecha'] as String).substring(0,7)).toSet().toList()..sort((a,b)=>b.compareTo(a));
    final selected=entries.where((e)=>e['capa']==layer&&e['fecha'].toString().startsWith(dates.isEmpty?'':dates.first)).firstOrNull;
    if(selected==null)return const Text('No hay capas geográficas publicadas para esta selección.');
    final bounds=selected['limites'] as List;
    final south=(bounds[0][0] as num).toDouble(),west=(bounds[0][1] as num).toDouble(),north=(bounds[1][0] as num).toDouble(),east=(bounds[1][1] as num).toDouble();
    final area=LatLngBounds(LatLng(south,west),LatLng(north,east));
    final uri=Uri.parse(client.base).resolve(selected['url'] as String);
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey('layer-$layer'),initialValue:layer,decoration:const InputDecoration(labelText:'Capa'),items:types.map((v)=>DropdownMenuItem(value:v,child:Text(v.toUpperCase()))).toList(),onChanged:(v){if(v!=null)setState(()=>layer=v);}),
      const SizedBox(height:8),SizedBox(height:300,child:FlutterMap(options:MapOptions(initialCameraFit:CameraFit.bounds(bounds:area,padding:const EdgeInsets.all(16)),minZoom:7,maxZoom:18),children:[
        TileLayer(urlTemplate:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',userAgentPackageName:'co.edu.unal.sedimentos.gestion_sedimentos'),
        OverlayImageLayer(overlayImages:[OverlayImage(bounds:area,imageProvider:NetworkImage(uri.toString()),opacity:.86)]),
      ])),
      Text('${layer.toUpperCase()} · ${selected['fecha']} · ${layer=='ndti'?'Indicador relativo, sin calibrar':layer=='sst'?'Estimado, sin calibrar':'Capa publicada por HERMES'}',style:const TextStyle(fontSize:11,height:1.6)),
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
),'').replaceAll('.',','):'—';
  String date(dynamic v)=>v is String&&v.length>=10?v.substring(0,10):'Sin fecha';
  @override Widget build(BuildContext context){
    final d=data,colors=Theme.of(context).colorScheme;
    return Scaffold(appBar:AppBar(title:const Text('Resultados HERMES'),actions:[IconButton(tooltip:'Actualizar datos',onPressed:loading?null:refresh,icon:const Icon(Icons.refresh))]),body:SafeArea(child:d==null?Center(child:loading?const CircularProgressIndicator():Text(message)):ListView(padding:const EdgeInsets.all(16),children:[
      const Text('OBSERVACIÓN SATELITAL · API V1',style:TextStyle(fontSize:11,letterSpacing:1.2)),const SizedBox(height:12),
      const Text('Resultados científicos publicados',style:TextStyle(fontSize:25,fontWeight:FontWeight.w600)),const SizedBox(height:16),
      DropdownButtonFormField<String>(initialValue:reservoir,isExpanded:true,decoration:const InputDecoration(labelText:'Embalse'),items:const[DropdownMenuItem(value:'amani',child:Text('Amaní · Caldas')),DropdownMenuItem(value:'betania',child:Text('Betania · Huila'))],onChanged:loading?null:(v){if(v!=null)setState((){reservoir=v;data=null;});refresh();}),
      if(message.isNotEmpty)Padding(padding:const EdgeInsets.symmetric(vertical:12),child:TechnicalNote(message)),
      const SizedBox(height:12),Text(d.summary['embalse']?['nombre'] as String? ?? reservoir,style:const TextStyle(fontSize:18,fontWeight:FontWeight.w600)),
      Text('Datos generados: ${d.generatedUtc} UTC',style:mono.copyWith(fontSize:11,color:colors.onSurfaceVariant)),
      const SizedBox(height:12),_qualityBanner(d),
      const SizedBox(height:20),const Text('Indicadores',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      for(final item in d.indicators.where((x)=>x['calidad']!='no_valido'))_indicator(item),
      const SizedBox(height:20),const Text('Evolución mensual',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _series(d),
      const SizedBox(height:20),const Text('Alertas publicadas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      if(d.activeAlerts.isEmpty)const Text('No hay alertas activas publicadas para este embalse.'),
      for(final alert in d.activeAlerts)Card(child:Padding(padding:const EdgeInsets.all(12),child:Text('${alert['nivel']??'Aviso'} · ${alert['mensaje']??alert['motivo']??alert['variable']??''}'))),
      const SizedBox(height:20),const Text('Capas geográficas',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      _map(d),
      const SizedBox(height:16),const TechnicalNote('NDTI es un indicador relativo de turbidez, no una concentración de sedimentos. Los valores en mg/L o FNU se muestran como estimados, sin calibrar. Los niveles de alerta se toman directamente de HERMES.'),
      const SizedBox(height:20),const Text('Fuente: HERMES API v1 · Los resultados son públicos. La exportación se realiza desde el espacio autorizado.',style:TextStyle(fontSize:12,height:1.6)),
    ]))));
  }
  Widget _qualityBanner(HermesReservoirData d){
    final latest=d.summary['ultima_escena'] as Map<String,dynamic>? ?? {};
    final valid=d.summary['ultima_escena_valida'] as Map<String,dynamic>? ??{};
    final quality=latest['calidad']??'sin_dato';
    return TechnicalNote('Última escena: ${date(latest['fecha'])} · ${quality.toString().replaceAll('_',' ')}. Última escena válida: ${date(valid['fecha'])}. No se presenta una escena parcial o no válida como medición confiable.');
  }
  Widget _indicator(Map<String,dynamic> item){
    final uncal=item['tipo_dato']=='estimado_no_calibrado';
    return Card(child:Padding(padding:const EdgeInsets.all(13),child:Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text(item['nombre'] as String? ?? item['variable'] as String? ?? 'Indicador',style:const TextStyle(fontWeight:FontWeight.w600)),
        const SizedBox(height:5),Text('${date(item['fecha'])} · ${item['calidad']??'sin calidad'} · Nivel: ${item['nivel']??'no_aplica'}',style:const TextStyle(fontSize:11)),
        if(uncal)const Text('Estimado, sin calibrar',style:TextStyle(fontSize:11,color:Color(0xffb45309))),
      ])),
      const SizedBox(width:12),Column(crossAxisAlignment:CrossAxisAlignment.end,children:[Text(value(item['valor']),style:mono.copyWith(fontSize:19)),Text(item['unidad'] as String? ?? '',style:mono.copyWith(fontSize:10))]),
    ]))));
  }
  Widget _series(HermesReservoirData d){
    final colors=Theme.of(context).colorScheme;
    final records=((d.monthly['registros'] as List?)??const[]).whereType<Map<String,dynamic>>().where((r)=>r['variable']==variable).toList()..sort((a,b)=>(a['fecha'] as String).compareTo(b['fecha'] as String));
    final vars=(d.monthly['registros'] as List? ?? const[]).whereType<Map<String,dynamic>>().map((r)=>r['variable'] as String).toSet().toList()..sort();
    if(!vars.contains(variable)&&vars.isNotEmpty)variable=vars.first;
    final rows=records.where((r)=>r['calidad']!='no_valido'&&r['valor'] is num).toList();
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey(variable),initialValue:variable,decoration:const InputDecoration(labelText:'Variable'),items:vars.map((v)=>DropdownMenuItem(value:v,child:Text(v))).toList(),onChanged:(v){if(v!=null)setState(()=>variable=v);}),
      const SizedBox(height:10),Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        SizedBox(height:220,child:CustomPaint(size:const Size(double.infinity,220),painter:_HermesChart(records,colors.primary,colors.outlineVariant))),
        const Text('Los meses no válidos se excluyen; los parciales se muestran con marcador hueco. No se interpolan los vacíos.',style:TextStyle(fontSize:11,height:1.5)),
      ]))),
      const SizedBox(height:8),for(final row in rows.reversed.take(12))Padding(padding:const EdgeInsets.symmetric(vertical:5),child:Row(children:[Expanded(child:Text(date(row['fecha']),style:const TextStyle(fontSize:12))),Text(value(row['valor']),style:mono.copyWith(fontSize:12)),const SizedBox(width:8),Text(row['unidad'] as String? ??'',style:const TextStyle(fontSize:11)),const SizedBox(width:8),Text(row['calidad'] as String? ??'',style:const TextStyle(fontSize:10))])),
    ]);
  }
  Widget _map(HermesReservoirData d){
    final entries=(d.layers['capas'] as List? ?? const[]).whereType<Map<String,dynamic>>().toList();
    final types=entries.map((e)=>e['capa'] as String? ??'').where((s)=>s.isNotEmpty).toSet().toList()..sort();
    if(!types.contains(layer)&&types.isNotEmpty)layer=types.first;
    final dates=entries.where((e)=>e['capa']==layer).map((e)=>(e['fecha'] as String).substring(0,7)).toSet().toList()..sort((a,b)=>b.compareTo(a));
    final selected=entries.where((e)=>e['capa']==layer&&e['fecha'].toString().startsWith(dates.isEmpty?'':dates.first)).firstOrNull;
    if(selected==null)return const Text('No hay capas geográficas publicadas para esta selección.');
    final bounds=selected['limites'] as List;
    final south=(bounds[0][0] as num).toDouble(),west=(bounds[0][1] as num).toDouble(),north=(bounds[1][0] as num).toDouble(),east=(bounds[1][1] as num).toDouble();
    final area=LatLngBounds(LatLng(south,west),LatLng(north,east));
    final uri=Uri.parse(client.base).resolve(selected['url'] as String);
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      DropdownButtonFormField<String>(key:ValueKey('layer-$layer'),initialValue:layer,decoration:const InputDecoration(labelText:'Capa'),items:types.map((v)=>DropdownMenuItem(value:v,child:Text(v.toUpperCase()))).toList(),onChanged:(v){if(v!=null)setState(()=>layer=v);}),
      const SizedBox(height:8),SizedBox(height:300,child:FlutterMap(options:MapOptions(initialCameraFit:CameraFit.bounds(bounds:area,padding:const EdgeInsets.all(16)),minZoom:7,maxZoom:18),children:[
        TileLayer(urlTemplate:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',userAgentPackageName:'co.edu.unal.sedimentos.gestion_sedimentos'),
        OverlayImageLayer(overlayImages:[OverlayImage(bounds:area,imageProvider:NetworkImage(uri.toString()),opacity:.86)]),
      ])),
      Text('${layer.toUpperCase()} · ${selected['fecha']} · ${layer=='ndti'?'Indicador relativo, sin calibrar':layer=='sst'?'Estimado, sin calibrar':'Capa publicada por HERMES'}',style:const TextStyle(fontSize:11,height:1.6)),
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
