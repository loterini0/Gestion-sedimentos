import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_sedimentos/hermes_api.dart';
import 'package:gestion_sedimentos/hermes_dashboard.dart';

class FakeHermesClient extends HermesClient {
  FakeHermesClient():super(baseUrl:'https://example.test');
  static const _emptyGeo={'type':'FeatureCollection','features':<dynamic>[]};
  static const _types=['rgb','ndwi','ndti','ndci','sst','rf'];
  @override Future<Map<String,dynamic>> status() async=>{'exito':true};
  @override Future<Map<String,dynamic>> catalog() async=>{'embalses':[{'id':'amani','nombre':'Amaní','region':'Caldas','presa':[5.56056,-74.88667]}]};
  @override Future<Map<String,dynamic>> polygon(String id,String period) async=>_emptyGeo;
  @override Future<HermesReservoirData> reservoir(String id) async {
    final bounds=[[5.4,-74.96],[5.58,-74.88]];
    final layers=_types.map((type)=>{'fecha':'2026-11-01','periodo':'mensual','capa':type,'url':'/api/public/v1/hermes/amani/asset?path=amani/capas/2026-11_$type.png','limites':bounds}).toList();
    return HermesReservoirData(
      summary:{'embalse':{'id':'amani','nombre':'Embalse Amaní','region':'Caldas','presa':[5.56056,-74.88667],'limites':bounds},'estado_general':'normal','ultima_escena':{'fecha':'2026-12-08','calidad':'no_valido','cobertura_pct':0},'ultima_escena_valida':{'fecha':'2026-11-13'},'indicadores':[],'pronostico':{'periodo':'2026-12','n_referencia':4,'rangos':{'ndti_mediana':[-0.2,0.1]}}},
      monthly:{'registros':[]},alerts:{'activas':[],'historico':[]},
      layers:{'capas':layers,'leyendas':{
        'rgb':{'etiqueta':'Color natural','bandas':['B04','B03','B02']},
        'ndwi':{'min':-1,'max':1,'paleta':['#8c510a','#f6e8c3','#c7eae5','#01665e'],'etiqueta':'NDWI'},
        'ndti':{'min':-.5,'max':-.02,'paleta':['#ffffd4','#fed98e','#fe9929','#d95f0e','#993404'],'etiqueta':'NDTI'},
        'ndci':{'min':-.3,'max':.1,'paleta':['#f7fcf5','#c7e9c0','#74c476','#238b45','#00441b'],'etiqueta':'NDCI'},
        'sst':{'min':1,'max':15,'paleta':['#fff7ec','#fdd49e','#fc8d59','#d7301f','#7f0000'],'etiqueta':'SST estimado'},
        'rf':{'min':0,'max':1,'paleta':['#d9d9d9','#08519c'],'etiqueta':'Clasificador de agua'},
      }},
      scenes:{'registros':[]},log:{},classifier:{},forest:{},domain:_emptyGeo,watershed:_emptyGeo,polygons:{'poligonos':[]},monthlyPolygon:_emptyGeo,
    );
  }
  @override void dispose(){}
}

void main(){
  testWidgets('visor HERMES expone las seis capas, selector temporal y controles cartográficos',(tester)async{
    tester.view.physicalSize=const Size(390,844);
    await tester.pumpWidget(MaterialApp(home:HermesDashboardPage(client:FakeHermesClient(),networkLayers:false)));
    await tester.pump();
    await tester.pump(const Duration(milliseconds:250));
    expect(find.text('Resultados científicos publicados'),findsOneWidget);
    await tester.scrollUntilVisible(find.text('Capas geográficas'),400,scrollable:find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    expect(find.text('Capas geográficas'),findsOneWidget);
    expect(find.textContaining('Indicador relativo, sin calibrar'),findsOneWidget);
    final layer=find.byKey(const ValueKey('layer-ndti'));
    final dropdown=tester.widget<DropdownButton<String>>(find.descendant(of:layer,matching:find.byType(DropdownButton<String>)));
    expect(dropdown.items!.map((item)=>item.value).toSet(),containsAll(['rgb','ndwi','ndti','ndci','sst','rf']));
    await tester.ensureVisible(layer);
    await tester.tap(layer);
    await tester.pumpAndSettle();
    await tester.tap(find.text('NDWI').last);
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('layer-ndwi')),findsOneWidget);
    expect(find.text('Fondo del mapa'),findsOneWidget);
    expect(find.text('Contorno del agua'),findsOneWidget);
    expect(find.text('Dominio JRC'),findsOneWidget);
    expect(find.text('Cuenca aportante'),findsOneWidget);
    expect(find.text('Presa'),findsOneWidget);
    expect(tester.takeException(),isNull);
  });

  testWidgets('visor HERMES se adapta a pantallas estrechas',(tester)async{
    tester.view.physicalSize=const Size(320,900);
    await tester.pumpWidget(MaterialApp(home:MediaQuery(data:const MediaQueryData(size:Size(320,900),textScaler:TextScaler.linear(1.5)),child:HermesDashboardPage(client:FakeHermesClient(),networkLayers:false))));
    await tester.pump();
    await tester.pump(const Duration(milliseconds:250));
    await tester.scrollUntilVisible(find.text('Capas geográficas'),400,scrollable:find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    expect(find.text('Capas geográficas'),findsOneWidget);
    expect(tester.takeException(),isNull);
  });
}
