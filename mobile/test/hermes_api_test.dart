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

  test('rechaza origen no HTTPS y rutas que intentan salir del proxy', () {
    final insecure = HermesClient(baseUrl: 'http://example.test');
    addTearDown(insecure.dispose);
    expect(insecure.status(), throwsA(isA<FormatException>()));

    final invalid = HermesClient(baseUrl: 'https://example.test');
    addTearDown(invalid.dispose);
    expect(
      () => invalid._testOnlyUri('/api/../private'),
      throwsA(isA<FormatException>()),
    );
  });
}
