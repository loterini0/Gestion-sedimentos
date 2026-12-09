import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

/// Native Flutter client for the public HERMES v1 feed.
/// Reads through this project's same-origin proxy, not the third-party host.
class HermesClient {
  static const _defaultBase = String.fromEnvironment('API_BASE_URL', defaultValue: 'https://gesti-n-sedimentos.jloteror.workers.dev');
  static const _ttl = Duration(hours: 1);
  final String base;
  final http.Client _http;
  final Map<String, _CacheEntry> _cache = {};
  final Map<String, Future<Map<String, dynamic>>> _pending = {};
  bool lastFetchWasStale = false;
  HermesClient({http.Client? client, String? baseUrl}) : _http = client ?? http.Client(), base = baseUrl ?? _defaultBase;
  Uri _uri(String path) {
    final origin = Uri.parse(base);
    if (origin.scheme != 'https' || origin.host.isEmpty || origin.userInfo.isNotEmpty || origin.hasQuery || origin.hasFragment) throw const FormatException('Origen de API HERMES no válido.');
    if (!path.startsWith('/') || path.contains('..') || path.contains('\\\\') || path.contains('%')) throw const FormatException('Ruta HERMES no permitida.');
    final uri = origin.resolve(path);
    if (uri.origin != origin.origin) throw const FormatException('La consulta HERMES debe ser del mismo origen.');
    return uri;
  }
  bool _validPayload(String path, dynamic value) {
    if (value is! Map<String, dynamic>) return false;
    final geo = path.endsWith('.geojson') || (path.endsWith('/poligonos.json') && value['type'] == 'FeatureCollection');
    if (geo) return value['type'] == 'FeatureCollection';
    if (value.containsKey('esquema') && value['esquema'] != 'hermes-api/v1') return false;
    if (path.endsWith('/resumen.json')) return value['embalse'] is Map<String, dynamic>;
    if (path.endsWith('/serie_mensual.json') || path.endsWith('/serie_escena.json')) return value['registros'] is List;
    if (path.endsWith('/capas.json')) return value['capas'] is List;
    return true;
  }
  Future<Map<String, dynamic>> _json(String path) async {
    final now = DateTime.now();
    final cached = _cache[path];
    if (cached != null && now.isBefore(cached.expires)) return cached.value;
    final existing = _pending[path];
    if (existing != null) return existing;
    final Future<Map<String, dynamic>> task = (() async {
      SharedPreferences? prefs;
      try { prefs = await SharedPreferences.getInstance(); } catch (_) {}
      final storageKey = 'hermes.v1:$path';
      final attemptKey = '$storageKey:attempt';
      Map<String, dynamic>? fallback = cached?.value;
      final storedAt = prefs?.getInt('$storageKey:savedAt') ?? 0;
      final stored = prefs?.getString(storageKey);
      if (fallback == null && stored != null) {
        try {
          final value = jsonDecode(stored);
          if (_validPayload(path, value)) {
            fallback = value;
            final expiry = DateTime.fromMillisecondsSinceEpoch(storedAt).add(_ttl);
            _cache[path] = _CacheEntry(value, expiry);
            if (now.isBefore(expiry)) return value as Map<String, dynamic>;
          }
        } catch (_) {}
      }
      final lastAttempt = prefs?.getInt(attemptKey) ?? 0;
      // A recent failed attempt may suppress repeated network traffic only when
      // usable stale data exists. With no fallback, let the user retry immediately.
      if (lastAttempt > 0 &&
          now.difference(DateTime.fromMillisecondsSinceEpoch(lastAttempt)) < _ttl &&
          fallback != null) {
        lastFetchWasStale = true;
        return fallback;
      }
      if (prefs != null) { try { await prefs.setInt(attemptKey, now.millisecondsSinceEpoch); } catch (_) {} }
      try {
        final response = await _http.get(_uri(path), headers: const {'Accept': 'application/json'}).timeout(const Duration(seconds: 20));
        if (response.statusCode != 200) throw HermesException('No fue posible consultar HERMES (' + response.statusCode.toString() + ').');
        final decoded = jsonDecode(utf8.decode(response.bodyBytes));
        if (!_validPayload(path, decoded)) throw const FormatException('La respuesta no cumple el contrato de datos HERMES.');
        _cache[path] = _CacheEntry(decoded, DateTime.now().add(_ttl));
        if (prefs != null) { try { await prefs.setString(storageKey, jsonEncode(decoded)); await prefs.setInt('$storageKey:savedAt', now.millisecondsSinceEpoch); } catch (_) {} }
        return decoded as Map<String, dynamic>;
      } catch (_) {
        if (fallback != null) {
          lastFetchWasStale = true;
          return fallback;
        }
        rethrow;
      }
    })();
    _pending[path] = task;
    try { return await task; } finally { _pending.remove(path); }
  }
  Future<Map<String, dynamic>> status() => _json('/api/public/v1/hermes/estado');
  Future<Map<String, dynamic>> catalog() => _json('/api/public/v1/hermes/catalogo');
  Future<Map<String,dynamic>> polygon(String id,String period) {
    if(!const {'amani','betania'}.contains(id)||!RegExp(r'^\\d{4}-\\d{2}
    if (!const {'amani', 'betania'}.contains(id)) throw const FormatException('Embalse HERMES no reconocido.');
    final values = await Future.wait([_json('/api/public/v1/hermes/' + id + '/resumen.json'), _json('/api/public/v1/hermes/' + id + '/serie_mensual.json').catchError((_) => <String,dynamic>{'registros': <dynamic>[]}), _json('/api/public/v1/hermes/' + id + '/alertas.json').catchError((_) => <String,dynamic>{'activas': <dynamic>[], 'historico': <dynamic>[]}), _json('/api/public/v1/hermes/' + id + '/capas.json').catchError((_) => <String,dynamic>{'capas': <dynamic>[]})]);
    Future<Map<String,dynamic>> optional(String name) async { try { return await _json('/api/public/v1/hermes/' + id + '/' + name); } catch (_) { return <String,dynamic>{}; } }
    final extra = await Future.wait([optional('serie_escena.json'), optional('bitacora.json'), optional('clasificador.json'), optional('cuenca_bosque.json'), optional('dominio.geojson'), optional('cuenca.geojson'), optional('poligonos.json')]);
    final polygonEntries=((extra[6]['poligonos'] as List?)??const[]).whereType<Map<String,dynamic>>().where((item)=>item['calidad']!='no_valido'&&item['periodo_id'] is String).toList()..sort((a,b)=>(b['periodo_id'] as String).compareTo(a['periodo_id'] as String));
    Map<String,dynamic> monthlyPolygon={};
    if(polygonEntries.isNotEmpty){try{monthlyPolygon=await polygon(id,polygonEntries.first['periodo_id'] as String);}catch(_){}}
    return HermesReservoirData(summary: values[0], monthly: values[1], alerts: values[2], layers: values[3], scenes: extra[0], log: extra[1], classifier: extra[2], forest: extra[3], domain: extra[4], watershed: extra[5], polygons: extra[6], monthlyPolygon: monthlyPolygon);
  }
  void clearCache() => _cache.clear();
  void dispose() => _http.close();
}
class _CacheEntry { final Map<String, dynamic> value; final DateTime expires; const _CacheEntry(this.value, this.expires); }
class HermesException implements Exception { final String message; const HermesException(this.message); @override String toString() => message; }
class HermesReservoirData {
  final Map<String, dynamic> summary, monthly, alerts, layers, scenes, log, classifier, forest, domain, watershed, polygons, monthlyPolygon;
  const HermesReservoirData({required this.summary, required this.monthly, required this.alerts, required this.layers, required this.scenes, required this.log, required this.classifier, required this.forest, required this.domain, required this.watershed, required this.polygons, required this.monthlyPolygon});
  HermesReservoirData withMonthlyPolygon(Map<String,dynamic> value)=>HermesReservoirData(summary:summary,monthly:monthly,alerts:alerts,layers:layers,scenes:scenes,log:log,classifier:classifier,forest:forest,domain:domain,watershed:watershed,polygons:polygons,monthlyPolygon:value);
  String get reservoirId => summary['embalse']?['id'] as String? ?? '';
  String get generatedUtc => summary['generado_utc'] as String? ?? '';
  String get latestSceneDate => summary['ultima_escena']?['fecha'] as String? ?? '';
  String get latestSceneQuality => summary['ultima_escena']?['calidad'] as String? ?? '';
  String get latestValidDate => summary['ultima_escena_valida']?['fecha'] as String? ?? '';
  String get overallStatus => summary['estado_general'] as String? ?? 'sin_datos';
  List<Map<String, dynamic>> get indicators => ((summary['indicadores'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get validMonthlyRecords => ((monthly['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().where((row) => row['calidad'] != 'no_valido').toList(growable: false);
  List<Map<String, dynamic>> get activeAlerts => ((alerts['activas'] as List?) ?? (alerts['alertas'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get historicalAlerts => ((alerts['historico'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get sceneRecords => ((scenes['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get monthlyRecords => ((monthly['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  bool isUncalibrated(Map<String, dynamic> value) => value['tipo_dato'] == 'estimado_no_calibrado';
}).hasMatch(period)) throw const FormatException('Periodo de polígono no válido.');
    return _json('/api/public/v1/hermes/'+id+'/poligono/'+period+'.geojson');
  }
  Future<HermesReservoirData> reservoir(String id) async {
    if (!const {'amani', 'betania'}.contains(id)) throw const FormatException('Embalse HERMES no reconocido.');
    final values = await Future.wait([_json('/api/public/v1/hermes/' + id + '/resumen.json'), _json('/api/public/v1/hermes/' + id + '/serie_mensual.json').catchError((_) => <String,dynamic>{'registros': <dynamic>[]}), _json('/api/public/v1/hermes/' + id + '/alertas.json').catchError((_) => <String,dynamic>{'activas': <dynamic>[], 'historico': <dynamic>[]}), _json('/api/public/v1/hermes/' + id + '/capas.json').catchError((_) => <String,dynamic>{'capas': <dynamic>[]})]);
    Future<Map<String,dynamic>> optional(String name) async { try { return await _json('/api/public/v1/hermes/' + id + '/' + name); } catch (_) { return <String,dynamic>{}; } }
    final extra = await Future.wait([optional('serie_escena.json'), optional('bitacora.json'), optional('clasificador.json'), optional('cuenca_bosque.json'), optional('dominio.geojson'), optional('cuenca.geojson'), optional('poligonos.json')]);
    return HermesReservoirData(summary: values[0], monthly: values[1], alerts: values[2], layers: values[3], scenes: extra[0], log: extra[1], classifier: extra[2], forest: extra[3], domain: extra[4], watershed: extra[5], polygons: extra[6]);
  }
  void clearCache() => _cache.clear();
  void dispose() => _http.close();
}
class _CacheEntry { final Map<String, dynamic> value; final DateTime expires; const _CacheEntry(this.value, this.expires); }
class HermesException implements Exception { final String message; const HermesException(this.message); @override String toString() => message; }
class HermesReservoirData {
  final Map<String, dynamic> summary, monthly, alerts, layers, scenes, log, classifier, forest, domain, watershed, polygons;
  const HermesReservoirData({required this.summary, required this.monthly, required this.alerts, required this.layers, required this.scenes, required this.log, required this.classifier, required this.forest, required this.domain, required this.watershed, required this.polygons});
  String get reservoirId => summary['embalse']?['id'] as String? ?? '';
  String get generatedUtc => summary['generado_utc'] as String? ?? '';
  String get latestSceneDate => summary['ultima_escena']?['fecha'] as String? ?? '';
  String get latestSceneQuality => summary['ultima_escena']?['calidad'] as String? ?? '';
  String get latestValidDate => summary['ultima_escena_valida']?['fecha'] as String? ?? '';
  String get overallStatus => summary['estado_general'] as String? ?? 'sin_datos';
  List<Map<String, dynamic>> get indicators => ((summary['indicadores'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get validMonthlyRecords => ((monthly['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().where((row) => row['calidad'] != 'no_valido').toList(growable: false);
  List<Map<String, dynamic>> get activeAlerts => ((alerts['activas'] as List?) ?? (alerts['alertas'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get historicalAlerts => ((alerts['historico'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get sceneRecords => ((scenes['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  List<Map<String, dynamic>> get monthlyRecords => ((monthly['registros'] as List?) ?? const []).whereType<Map<String, dynamic>>().toList(growable: false);
  bool isUncalibrated(Map<String, dynamic> value) => value['tipo_dato'] == 'estimado_no_calibrado';
}