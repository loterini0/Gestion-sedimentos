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
  int activeTab=0;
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
    final d=data;
    final colors=Theme.of(context).colorScheme;
    return Scaffold(
      appBar:AppBar(
        title:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
          const Text('Gestión de sedimentos',maxLines:1,overflow:TextOverflow.ellipsis),
          Text('UNAL Manizales · Observación de embalses',style:Theme.of(context).textTheme.labelSmall?.copyWith(color:colors.onSurfaceVariant)),
        ]),
        titleSpacing:16,
        actions:[
          if(widget.onTheme!=null)IconButton(tooltip:widget.dark?'Activar modo claro':'Activar modo oscuro',onPressed:widget.onTheme,icon:Icon(widget.dark?Icons.light_mode_outlined:Icons.dark_mode_outlined)),
          if(widget.onAccessibility!=null)IconButton(tooltip:'Opciones de accesibilidad',onPressed:widget.onAccessibility,icon:const Icon(Icons.accessibility_new)),
          IconButton(tooltip:'Actualizar datos',onPressed:loading?null:refresh,icon:const Icon(Icons.refresh)),
        ],
      ),
      body:SafeArea(child:d==null
        ?Center(child:loading?const CircularProgressIndicator():Column(mainAxisSize:MainAxisSize.min,children:[
          const Icon(Icons.satellite_alt_outlined,size:42),const SizedBox(height:12),
          const Text('Resultados publicados no disponibles'),const SizedBox(height:8),
          OutlinedButton.icon(onPressed:loading?null:refresh,icon:const Icon(Icons.refresh),label:const Text('Reintentar')),
        ]))
        :Column(children:[
          _reservoirHeader(d),
          Expanded(child:_tabContent(d)),
        ]),
      ),
      bottomNavigationBar:d==null?null:NavigationBar(
        selectedIndex:activeTab,
        onDestinationSelected:(index)=>setState(()=>activeTab=index),
        labelBehavior:NavigationDestinationLabelBehavior.alwaysShow,
        destinations:const[
          NavigationDestination(icon:Icon(Icons.dashboard_outlined),selectedIcon:Icon(Icons.dashboard),label:'Inicio'),
          NavigationDestination(icon:Icon(Icons.analytics_outlined),selectedIcon:Icon(Icons.analytics),label:'Indicadores'),
          NavigationDestination(icon:Icon(Icons.show_chart),selectedIcon:Icon(Icons.insights),label:'Series'),
          NavigationDestination(icon:Icon(Icons.map_outlined),selectedIcon:Icon(Icons.map),label:'Mapa'),
          NavigationDestination(icon:Icon(Icons.more_horiz),selectedIcon:Icon(Icons.more_horiz),label:'Más'),
        ],
      ),
    );
  }
  Widget _reservoirHeader(HermesReservoirData d){
    final options=reservoirs.isEmpty
      ?const[DropdownMenuItem<String>(value:'amani',child:Text('Amaní · Caldas')),DropdownMenuItem<String>(value:'betania',child:Text('Betania · Huila'))]
      :reservoirs.map((r)=>DropdownMenuItem<String>(value:r['id'] as String,child:Text('${r['nombre']} · ${r['region']}'))).toList();
    return Container(
      width:double.infinity,
      padding:const EdgeInsets.fromLTRB(16,10,16,12),
      decoration:BoxDecoration(color:Theme.of(context).colorScheme.surfaceContainerLow,border:Border(bottom:BorderSide(color:Theme.of(context).colorScheme.outlineVariant))),
      child:Row(children:[
        Icon(Icons.water_outlined,color:Theme.of(context).colorScheme.primary),
        const SizedBox(width:10),
        Expanded(child:DropdownButtonFormField<String>(
          key:ValueKey('reservoir-$reservoir'),
          initialValue:reservoir,
          isExpanded:true,
          decoration:const InputDecoration(labelText:'Embalse',isDense:true,contentPadding:EdgeInsets.symmetric(horizontal:12,vertical:10)),
          items:options,
          onChanged:loading?null:(v){if(v!=null&&v!=reservoir){setState((){reservoir=v;data=null;layerDate='';activeTab=0;});refresh();}},
        )),
        const SizedBox(width:8),
        if(loading)const SizedBox(width:18,height:18,child:CircularProgressIndicator(strokeWidth:2)),
      ]),
    );
  }
  Widget _tabContent(HermesReservoirData d){
    switch(activeTab){
      case 1:return _indicatorsTab(d);
      case 2:return _seriesTab(d);
      case 3:return _mapTab(d);
      case 4:return _moreTab(d);
      default:return _homeTab(d);
    }
  }
  Widget _page(List<Widget> children)=>ListView(padding:const EdgeInsets.fromLTRB(16,16,16,28),children:children);
  Widget _sectionTitle(String title,String subtitle,{IconData? icon}){
    return Padding(padding:const EdgeInsets.only(bottom:12),child:Row(children:[
      if(icon!=null)Padding(padding:const EdgeInsets.only(right:9),child:Icon(icon,size:21,color:Theme.of(context).colorScheme.primary)),
      Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text(title,style:Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight:FontWeight.w700)),
        if(subtitle.isNotEmpty)Text(subtitle,style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant)),
      ])),
    ]));
  }
  Widget _homeTab(HermesReservoirData d){
    final name=d.summary['embalse']?['nombre'] as String? ?? reservoir;
    final state=(d.summary['estado_general']??'Sin estado publicado').toString().replaceAll('_',' ');
    return _page([
      Card(
        clipBehavior:Clip.antiAlias,
        child:Container(
          decoration:BoxDecoration(gradient:LinearGradient(begin:Alignment.topLeft,end:Alignment.bottomRight,colors:[Theme.of(context).colorScheme.primaryContainer,Theme.of(context).colorScheme.surfaceContainerHighest])),
          padding:const EdgeInsets.all(18),
          child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
            Row(children:[
              const Icon(Icons.satellite_alt,size:18),const SizedBox(width:8),
              Text('OBSERVACIÓN SATELITAL · HERMES API V1',style:Theme.of(context).textTheme.labelSmall?.copyWith(letterSpacing:1,fontWeight:FontWeight.w700)),
            ]),
            const SizedBox(height:14),
            Text(name,style:Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight:FontWeight.w700)),
            const SizedBox(height:5),
            Text(state,style:Theme.of(context).textTheme.titleSmall),
            const SizedBox(height:10),
            Text(d.summary['sintesis'] as String? ?? 'Consulta de resultados científicos publicados para este embalse.',style:Theme.of(context).textTheme.bodyMedium?.copyWith(height:1.5)),
            const SizedBox(height:12),
            Row(children:[
              const Icon(Icons.schedule,size:14),const SizedBox(width:5),
              Expanded(child:Text('Actualizado: ${d.generatedUtc} UTC',style:Theme.of(context).textTheme.labelSmall)),
              const Icon(Icons.cloud_done_outlined,size:16),const SizedBox(width:4),
              const Text('Fuente conectada',style:TextStyle(fontSize:11,fontWeight:FontWeight.w600)),
            ]),
          ]),
        ),
      ),
      const SizedBox(height:18),
      _qualityBanner(d),
      const SizedBox(height:18),
      _sectionTitle('Indicadores recientes','Valores publicados por la fuente',icon:Icons.monitor_heart_outlined),
      if(d.indicators.isEmpty)const TechnicalNote('No hay indicadores publicados para esta consulta.')
      else LayoutBuilder(builder:(context,constraints){
        final width=(constraints.maxWidth-10)/2;
        return Wrap(spacing:10,runSpacing:10,children:d.indicators.take(4).map((item)=>SizedBox(width:width,child:_metricTile(item))).toList());
      }),
      const SizedBox(height:20),
      _sectionTitle('Alertas activas','Estado reportado por HERMES',icon:Icons.notifications_active_outlined),
      if(d.activeAlerts.isEmpty)const Card(child:ListTile(leading:Icon(Icons.check_circle_outline),title:Text('Sin alertas activas publicadas'),subtitle:Text('No se encontraron alertas activas en la respuesta de la API.')))
      else ...d.activeAlerts.take(3).map((a)=>Card(child:ListTile(leading:const Icon(Icons.warning_amber_rounded),title:Text((a['titulo']??a['nombre']??a['tipo']??'Alerta publicada').toString()),subtitle:Text((a['descripcion']??a['mensaje']??a['nivel']??'Consulte el detalle en Más.').toString()),isThreeLine:false))),
      const SizedBox(height:12),
      OutlinedButton.icon(onPressed:()=>setState(()=>activeTab=3),icon:const Icon(Icons.map_outlined),label:const Text('Explorar capas geográficas')),
      const SizedBox(height:8),
      Text('Los indicadores relativos no equivalen a concentraciones calibradas. Consulta la nota científica en Más.',style:Theme.of(context).textTheme.bodySmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant)),
    ]);
  }
  Widget _metricTile(Map<String,dynamic> item){
    final uncal=item['tipo_dato']=='estimado_no_calibrado';
    return Card(child:Padding(padding:const EdgeInsets.all(13),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Text(item['nombre'] as String? ?? item['variable'] as String? ?? 'Indicador',maxLines:2,overflow:TextOverflow.ellipsis,style:Theme.of(context).textTheme.labelLarge?.copyWith(fontWeight:FontWeight.w600)),
      const SizedBox(height:9),
      Text(value(item['valor']),style:mono.copyWith(fontSize:24,fontWeight:FontWeight.w700,color:Theme.of(context).colorScheme.primary)),
      Text(item['unidad'] as String? ?? '',style:Theme.of(context).textTheme.labelSmall),
      const SizedBox(height:8),
      Text(date(item['fecha']),style:Theme.of(context).textTheme.labelSmall?.copyWith(color:Theme.of(context).colorScheme.onSurfaceVariant)),
      if(uncal)const Padding(padding:EdgeInsets.only(top:4),child:Text('Sin calibrar',style:TextStyle(fontSize:10,color:Color(0xffb45309),fontWeight:FontWeight.w600))),
    ])));
  }
  Widget _indicatorsTab(HermesReservoirData d)=>_page([
    _sectionTitle('Indicadores','Consulta valores, fecha, calidad y procedencia',icon:Icons.analytics_outlined),
    if(d.indicators.isEmpty)const TechnicalNote('No hay indicadores publicados para este embalse.')
    else ...d.indicators.map((item)=>_indicator(item,d)),
    const SizedBox(height:16),
    _sectionTitle('Pronóstico publicado','Rangos disponibles en la API',icon:Icons.insights),
    _forecast(d),
  ]);
  Widget _seriesTab(HermesReservoirData d)=>_page([
    _sectionTitle('Evolución temporal','Series mensuales y observaciones por escena',icon:Icons.show_chart),
    _series(d),
    const SizedBox(height:20),
    _sectionTitle('Observaciones por escena','Registros individuales publicados',icon:Icons.calendar_month_outlined),
    _sceneRecords(d),
    const SizedBox(height:20),
    _sectionTitle('Verificación del pronóstico','Bitácora y desempeño reportado',icon:Icons.fact_check_outlined),
    _bitacora(d),
  ]);
  Widget _mapTab(HermesReservoirData d)=>_page([
    _sectionTitle('Explorador geográfico','Capas satelitales y polígonos publicados',icon:Icons.map_outlined),
    _map(d),
    const SizedBox(height:16),
    const TechnicalNote('Las capas se muestran tal como fueron publicadas por HERMES. La visualización no recalcula los indicadores ni reemplaza productos ausentes.'),
  ]);
  Widget _moreTab(HermesReservoirData d)=>_page([
    _sectionTitle('Alertas e información técnica','Detalle de resultados y metadatos',icon:Icons.info_outline),
    if(d.activeAlerts.isEmpty)const Card(child:ListTile(leading:Icon(Icons.check_circle_outline),title:Text('Sin alertas activas publicadas')))
    else ...d.activeAlerts.map((a)=>Card(child:Padding(padding:const EdgeInsets.all(13),child:_allFields(a)))),
    if(d.historicalAlerts.isNotEmpty)...[
      const SizedBox(height:14),const Text('Historial de alertas',style:TextStyle(fontWeight:FontWeight.w700)),
      ...d.historicalAlerts.map((a)=>Card(child:Padding(padding:const EdgeInsets.all(12),child:_allFields(a)))),
    ],
    const SizedBox(height:18),_classifier(d),
    const SizedBox(height:18),_forest(d),
    const SizedBox(height:18),_polygonInventory(d),
    const SizedBox(height:18),
    const TechnicalNote('NDTI y NDCI son indicadores relativos sin calibrar; no representan concentraciones en mg/L ni NTU. NDWI apoya la delimitación del agua. SST se presenta como estimado sin calibrar. Los niveles de alerta se toman directamente de HERMES.'),
    const SizedBox(height:14),
    Text('Fuente: HERMES API v1 · Datos generados: ${d.generatedUtc} UTC. Las exportaciones se realizan desde el espacio autorizado.',style:Theme.of(context).textTheme.bodySmall),
  ]);
  Widget _qualityBanner(HermesReservoirData d){
    final latest=_asStringMap(d.summary['ultima_escena']);
    final valid=_asStringMap(d.summary['ultima_escena_valida']);
    final quality=latest['calidad']??'sin_dato';
    return TechnicalNote('Última escena: ${date(latest['fecha'])} · ${quality.toString().replaceAll('_',' ')} · cobertura ${value(latest['cobertura_pct'])} %. Última escena válida: ${date(valid['fecha'])}. No se presenta una escena parcial o no válida como medición confiable.');
  }
  Widget _indicator(Map<String,dynamic> item,HermesReservoirData d){
    final uncal=item['tipo_dato']=='estimado_no_calibrado';
    final source=d.monthlyRecords.where((r)=>r['variable']==item['variable']&&r['fecha']==item['fecha']).map((r)=>r['fuente'] as String?).firstOrNull
      ??d.monthlyRecords.where((r)=>r['variable']==item['variable']).map((r)=>r['fuente'] as String?).firstOrNull
      ??'Fuente no detallada en el resumen';
    final colors=Theme.of(context).colorScheme;
    return Card(child:Padding(padding:const EdgeInsets.all(15),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Expanded(child:Text(item['nombre'] as String? ?? item['variable'] as String? ?? 'Indicador',style:Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight:FontWeight.w700))),
        if(uncal)const Chip(label:Text('Sin calibrar',style:TextStyle(fontSize:10)),visualDensity:VisualDensity.compact,padding:EdgeInsets.zero),
      ]),
      const SizedBox(height:8),
      Row(crossAxisAlignment:CrossAxisAlignment.end,children:[
        Text(value(item['valor']),style:mono.copyWith(fontSize:27,fontWeight:FontWeight.w700,color:colors.primary)),
        const SizedBox(width:7),
        Padding(padding:const EdgeInsets.only(bottom:4),child:Text(item['unidad'] as String? ?? '',style:Theme.of(context).textTheme.bodySmall)),
      ]),
      const SizedBox(height:8),
      Wrap(spacing:12,runSpacing:5,children:[
        _meta(Icons.calendar_today_outlined,date(item['fecha'])),
        _meta(Icons.verified_outlined,(item['calidad']??'sin calidad').toString().replaceAll('_',' ')),
        _meta(Icons.flag_outlined,(item['nivel']??'no aplica').toString().replaceAll('_',' ')),
      ]),
      const SizedBox(height:8),
      Text('Fuente: $source',style:Theme.of(context).textTheme.bodySmall?.copyWith(color:colors.onSurfaceVariant)),
    ])));
  }
  Widget _meta(IconData icon,String label)=>Row(mainAxisSize:MainAxisSize.min,children:[
    Icon(icon,size:13,color:Theme.of(context).colorScheme.onSurfaceVariant),const SizedBox(width:4),
    Text(label,style:Theme.of(context).textTheme.labelSmall),
  ]);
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
