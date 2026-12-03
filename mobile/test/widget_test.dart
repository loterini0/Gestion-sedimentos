import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_sedimentos/main.dart';
import 'package:gestion_sedimentos/data.dart';

void main() {
  testWidgets('demo loads and navigates to time series and provenance', (tester) async {
    final package = await tester.runAsync(DemoPackage.load);
    expect(package, isNotNull);
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(SedimentosApp(package: package));
    await tester.pumpAndSettle();
    expect(find.text('DATOS DE DEMOSTRACIÓN'), findsOneWidget);
    await tester.tap(find.text('Evolución'));
    await tester.pumpAndSettle();
    expect(find.text('Evolución temporal'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.tap(find.byIcon(Icons.info_outline));
    await tester.pumpAndSettle();
    expect(find.text('Datos y acceso'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
