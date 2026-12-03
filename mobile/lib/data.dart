import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;

const variables = <String, (String, String)>{
  'area_agua': ('Área de agua', 'km²'),
  'cobertura_valida': ('Cobertura válida', '%'),
  'ndti_mediana': ('NDTI mediano', 'adimensional'),
  'razon_b04_b03': ('Razón B04/B03', 'adimensional'),
  'b04_mediana': ('B04 mediana', 'adimensional'),
};

class Observation {
  final String reservoir, date, variable, unit, type, source, quality, version;
  final double? rawValue;
  final double coverage;
  double? get value => quality == 'valido' ? rawValue : null;
  Observation.fromJson(Map<String, dynamic> json)
      : reservoir = json['embalse'] as String,
        date = json['fecha'] as String,
        variable = json['variable'] as String,
        unit = json['unidad'] as String,
        type = json['tipo_dato'] as String,
        source = json['fuente'] as String,
        quality = json['calidad'] as String,
        version = json['version'] as String,
        coverage = (json['cobertura_pct'] as num).toDouble(),
        rawValue = (json['valor'] as num?)?.toDouble() {
    final parsed = DateTime.tryParse(date);
    if (parsed == null || parsed.toIso8601String().substring(0, 10) != date ||
        !variables.containsKey(variable) || variables[variable]!.$2 != unit ||
        !['valido', 'parcial', 'no_valido'].contains(quality) ||
        !['observado', 'simulado', 'demo'].contains(type) ||
        !coverage.isFinite || coverage < 0 || coverage > 100 ||
        source.isEmpty || version.isEmpty || (quality == 'valido' && rawValue == null)) {
      throw const FormatException('Registro de serie inválido');
    }
    final v = rawValue;
    if (v != null && (!v.isFinite ||
        (variable == 'ndti_mediana' && (v < -1 || v > 1)) ||
        (variable != 'ndti_mediana' && v < 0) ||
        (variable == 'cobertura_valida' && v > 100))) {
      throw const FormatException('Valor fuera del dominio');
    }
  }
}

class DemoPackage {
  final Map<String, dynamic> json;
  final List<Observation> observations;
  DemoPackage(this.json)
      : observations = (json['observations'] as List)
            .map((value) => Observation.fromJson(value as Map<String, dynamic>)).toList();
  static Future<DemoPackage> load() async {
    final data = jsonDecode(await rootBundle.loadString('assets/amani.json')) as Map<String, dynamic>;
    data['boundary'] = jsonDecode(await rootBundle.loadString('assets/amani_boundary.geojson'));
    return DemoPackage(data);
  }
}

class ApiClient {
  // No privileged key in the APK. Configure only the common API's HTTPS origin.
  static const base = String.fromEnvironment('API_BASE_URL');
  final http.Client client;
  String? _token;
  Map<String, dynamic>? user;
  bool get configured => Uri.tryParse(base)?.scheme == 'https';
  ApiClient({http.Client? client}) : client = client ?? http.Client();
  Future<Map<String, dynamic>> request(String path, {Map<String, String>? body}) async {
    if (!configured) throw const FormatException('El acceso del equipo aún no está configurado. Puede consultar la demostración.');
    final uri = Uri.parse('${base.replaceFirst(RegExp(r'/$'), '')}/api/v1/$path');
    final headers = <String, String>{'Content-Type': 'application/json',
      if (_token != null) 'Authorization': 'Bearer $_token'};
    final response = await (body == null
        ? client.get(uri, headers: headers)
        : client.post(uri, headers: headers, body: jsonEncode(body)))
      .timeout(const Duration(seconds: 15));
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200) {
      if (response.statusCode == 401) logout();
      throw FormatException(data['error'] as String? ?? 'No se pudo consultar el servicio');
    }
    return data;
  }
  Future<void> login(String email, String password) async {
    final data = await request('login', body: {'email': email, 'password': password});
    _token = data['access_token'] as String;
    try { user = (await request('session'))['user'] as Map<String, dynamic>; }
    catch (_) { logout(); rethrow; }
  }
  Future<List<Observation>> series(String variable) async {
    final data = await request('series?embalse=amani&variable=$variable');
    return (data['items'] as List).map((row) => Observation.fromJson(row as Map<String, dynamic>)).toList();
  }
  void logout() { _token = null; user = null; }
  void dispose() { logout(); client.close(); }
}
