import 'dart:io';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_sedimentos/main.dart';
import 'package:gestion_sedimentos/data.dart';

Future<void> fonts()async{
  for(final family in ['IBM Plex Sans','IBM Plex Mono']){
    final loader=FontLoader(family)..addFont(rootBundle.load('assets/fonts/${family=='IBM Plex Sans'?'IBMPlexSans-Regular':'IBMPlexMono-Regular'}.ttf'));
    if(family=='IBM Plex Sans')loader.addFont(rootBundle.load('assets/fonts/IBMPlexSans-SemiBold.ttf'));
    await loader.load();
  }
}
Future<void> capture(WidgetTester tester,String name)async{
  if(!const bool.fromEnvironment('CAPTURE_UI'))return;
  final boundary=tester.renderObject<RenderRepaintBoundary>(find.byKey(const ValueKey('review-frame')));
  await tester.runAsync(()async{
    final image=await boundary.toImage(pixelRatio:1);final data=await image.toByteData(format:ui.ImageByteFormat.png);image.dispose();
    final directory=Directory('build/review')..createSync(recursive:true);File('${directory.path}/$name.png').writeAsBytesSync(data!.buffer.asUint8List());
  });
}
void main(){
  testWidgets('offline public catalog, map, gaps, provenance and themes remain usable',(tester)async{
    final package=await tester.runAsync(DemoPackage.load);await tester.runAsync(fonts);
    tester.view.physicalSize=const Size(390,844);tester.view.devicePixelRatio=1;
    addTearDown(tester.view.resetPhysicalSize);addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(RepaintBoundary(key:const ValueKey('review-frame'),child:SedimentosApp(package:package,connectOnStart:false,networkTiles:false)));
    await tester.pumpAndSettle();expect(find.text('Observación de embalses'),findsOneWidget);expect(find.text('Amaní'),findsOneWidget);await capture(tester,'catalogo-claro');
    await tester.tap(find.text('Explorar este embalse'));await tester.pumpAndSettle();expect(find.text('Visor geográfico'),findsOneWidget);expect(find.textContaining('Demostración:'),findsOneWidget);expect(tester.takeException(),isNull);await capture(tester,'visor-claro');
    await tester.tap(find.text('Evolución'));await tester.pumpAndSettle();expect(find.text('Evolución temporal'),findsOneWidget);expect(find.text('Sin dato válido'),findsNWidgets(2));expect(tester.takeException(),isNull);await capture(tester,'serie-claro');
    await tester.tap(find.byTooltip('Activar modo oscuro'));await tester.pumpAndSettle();await capture(tester,'serie-oscuro');
    await tester.tap(find.text('Datos'));await tester.pumpAndSettle();expect(find.text('Datos y acceso'),findsOneWidget);expect(tester.takeException(),isNull);
  });
  testWidgets('320 px and 200 percent reading options do not overflow',(tester)async{
    final package=await tester.runAsync(DemoPackage.load);
    tester.view.physicalSize=const Size(320,900);tester.view.devicePixelRatio=1;
    addTearDown(tester.view.resetPhysicalSize);addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(SedimentosApp(package:package,connectOnStart:false,networkTiles:false));await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Opciones de accesibilidad'));await tester.pumpAndSettle();
    final slider=tester.widget<Slider>(find.byType(Slider));slider.onChanged!(2);await tester.pumpAndSettle();expect(tester.takeException(),isNull);
    await tester.ensureVisible(find.text('Cerrar opciones'));await tester.tap(find.text('Cerrar opciones'));await tester.pumpAndSettle();
    for(final tab in ['Visor','Evolución','Datos','Embalses']){await tester.tap(find.text(tab));await tester.pumpAndSettle();expect(tester.takeException(),isNull,reason:tab);}
  });
}
