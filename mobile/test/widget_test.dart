import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_sedimentos/main.dart';

void main() {
  testWidgets('demo loads and navigates to time series and provenance', (tester) async {
    await tester.pumpWidget(const SedimentosApp());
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
