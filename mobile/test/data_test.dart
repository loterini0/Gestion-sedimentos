import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_sedimentos/data.dart';
import 'package:gestion_sedimentos/series_panel.dart';

void main() {
  final fixture = jsonDecode(File('assets/amani.json').readAsStringSync()) as Map<String,dynamic>;
  final package = DemoPackage(fixture);
  test('shared fixture has 20 synthetic observations and five variables', () {
    expect(package.observations.length, 20);
    expect(package.observations.map((r) => r.variable).toSet().length, 5);
    expect(package.observations.every((r) => r.type == 'demo'), true);
  });
  test('partial/invalid values never become usable numbers', () {
    final rows = package.observations.where((r) => r.variable == 'ndti_mediana').toList();
    expect(rows.map((r) => r.value).toList(), [0.12, null, null, 0.21]);
  });
  test('reject NDWI-like out-of-domain NDTI and impossible dates', () {
    final row = Map<String,dynamic>.from((fixture['observations'] as List).first as Map);
    expect(() => Observation.fromJson({...row, 'variable':'ndti_mediana', 'unidad':'adimensional', 'valor':1.5018}), throwsFormatException);
    expect(() => Observation.fromJson({...row, 'fecha':'2021-02-30'}), throwsFormatException);
  });
  test('mg/L is not an accepted unit for uncalibrated NDTI', () {
    final row = Map<String,dynamic>.from((fixture['observations'] as List).first as Map);
    expect(() => Observation.fromJson({...row, 'variable':'ndti_mediana', 'unidad':'mg/L'}), throwsFormatException);
  });
  test('missing calendar months remain gaps without synthetic observations',(){
    final first=Observation.fromJson({'embalse':'fixture','fecha':'2021-08-01','variable':'area_agua','valor':1,'unidad':'km²','tipo_dato':'demo','fuente':'Fixture','calidad':'valido','cobertura_pct':90,'version':'test-1'});
    final last=Observation.fromJson({'embalse':'fixture','fecha':'2021-11-01','variable':'area_agua','valor':2,'unidad':'km²','tipo_dato':'demo','fuente':'Fixture','calidad':'valido','cobertura_pct':90,'version':'test-1'});
    final points=calendarPoints([last,first]);expect(points.length,4);expect(points[1].row,null);expect(points[2].row,null);expect(points.last.row,last);
  });

}
