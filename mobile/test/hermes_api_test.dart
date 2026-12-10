import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../lib/hermes_api.dart';

class QueueClient extends http.BaseClient {
  QueueClient(this.responses);
  final List<http.Response> responses;
  final List<Uri> requests = [];

  @override
  Future<http.StreamedResponse> send(http.BaseRequest request) async {
    requests.add(request.url);
    final response = responses.removeAt(0);
    return http.StreamedResponse(
      Stream.value(utf8.encode(response.body)),
      response.statusCode,
      headers: response.headers,
    );
  }
}

Map<String, dynamic> payload() => {
      'esquema': 'hermes-api/v1',
      'generado_utc': '2026-12-09T10:17:00Z',
      'exito': true,
    };

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
  });

  test('reintenta inmediatamente después de un fallo sin datos guardados', () async {
    final transport = QueueClient([
      http.Response('servicio no disponible', 503),
      http.Response(jsonEncode(payload()), 200),
    ]);
    final client = HermesClient(
      client: transport,
      baseUrl: 'https://example.test',
    );
    addTearDown(client.dispose);

    await expectLater(client.status(), throwsA(isA<HermesException>()));
    final result = await client.status();

    expect(result['exito'], isTrue);
    expect(transport.requests, hasLength(2));
  });

  test('usa caché durante una hora y no duplica solicitudes', () async {
    final transport = QueueClient([
      http.Response(jsonEncode(payload()), 200),
    ]);
    final client = HermesClient(
      client: transport,
      baseUrl: 'https://example.test',
    );
    addTearDown(client.dispose);

    final first = await client.status();
    final second = await client.status();

    expect(first, equals(second));
    expect(transport.requests, hasLength(1));
  });


  test('consulta el GeoJSON mensual por el periodo solicitado', () async {
    final transport = QueueClient([
      http.Response(jsonEncode({'type':'FeatureCollection','features':[]}), 200),
    ]);
    final client = HermesClient(client: transport, baseUrl: 'https://example.test');
    addTearDown(client.dispose);

    final result = await client.polygon('amani', '2026-11');

    expect(result['type'], 'FeatureCollection');
    expect(transport.requests.single.path, '/api/public/v1/hermes/amani/poligono/2026-11.geojson');
  });

  test('rechaza origen no HTTPS', () async {
    final insecure = HermesClient(baseUrl: 'http://example.test');
    addTearDown(insecure.dispose);
    await expectLater(insecure.status(), throwsA(isA<FormatException>()));

  });
}
