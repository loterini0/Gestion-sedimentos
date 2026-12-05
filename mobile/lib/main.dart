import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'data.dart';

void main() => runApp(const SedimentosApp());
const teal = Color(0xff007f88);
const ink = Color(0xff173d49);
class SedimentosApp extends StatelessWidget {
  final DemoPackage? package;
  const SedimentosApp({super.key, this.package});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Gestión de sedimentos', debugShowCheckedModeBanner: false,
    theme: ThemeData(useMaterial3: true, colorScheme: ColorScheme.fromSeed(seedColor: teal),
      scaffoldBackgroundColor: const Color(0xfff3f7f9),
      appBarTheme: const AppBarTheme(backgroundColor: Colors.white, foregroundColor: ink),
      inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder(), isDense: true)),
    home: ReservoirHome(initialPackage: package));
}

String month(String date) {
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return '${months[int.parse(date.substring(5,7)) - 1]} ${date.substring(0,4)}';
}
String valueLabel(double? value) => value == null ? 'Sin dato válido' : value.toStringAsFixed(3).replaceFirst(RegExp(r'0+$'), '').replaceFirst(RegExp(r'\.$'), '').replaceAll('.', ',');

class ReservoirHome extends StatefulWidget {
  final DemoPackage? initialPackage;
  const ReservoirHome({super.key, this.initialPackage});
  @override State<ReservoirHome> createState() => _ReservoirHomeState();
}
class _ReservoirHomeState extends State<ReservoirHome> {
  DemoPackage? package;
  String? error;
  int tab = 0;
  String variable = 'ndti_mediana', date = '2021-11-01';
  List<Observation>? remoteRows;
  final api = ApiClient();
  bool busy = false;
  @override void initState() { super.initState(); if (widget.initialPackage != null) {package = widget.initialPackage;} else {load();} }
  @override void dispose() { api.dispose(); super.dispose(); }
  Future<void> load() async {
    try { final result = await DemoPackage.load(); if (mounted) setState(() {package = result; error = null;}); }
    catch (_) { if (mounted) setState(() => error = 'No se pudo abrir el paquete de demostración.'); }
  }
  Future<void> login() async {
    final credentials = await showDialog<(String,String)>(context: context, builder: (_) => const LoginDialog());
    if (credentials == null) return;
    setState(() {busy = true; error = null;});
    try {
      await api.login(credentials.$1, credentials.$2);
      final all = await Future.wait(variables.keys.map(api.series));
      if (mounted) setState(() => remoteRows = all.expand((rows) => rows).toList());
    } catch (e) {
      api.logout();
      if (mounted) setState(() => error = e is FormatException ? e.message.toString() : 'No se pudo conectar con el servicio.');
    } finally { if (mounted) setState(() => busy = false); }
  }
  @override Widget build(BuildContext context) {
    final data = package;
    final observations = remoteRows ?? data?.observations ?? <Observation>[];
    final dates = observations.map((row) => row.date).toSet().toList()..sort();
    final series = observations.where((row) => row.variable == variable).toList()..sort((a,b) => a.date.compareTo(b.date));
    return Scaffold(
      appBar: AppBar(title: const Text('Gestión de sedimentos', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w600)),
        actions: [IconButton(tooltip: api.user == null ? 'Acceso del equipo' : 'Cerrar sesión', onPressed: busy ? null : () {
          if (api.user == null) {login();} else {setState(() {api.logout(); remoteRows = null;});}
        }, icon: Icon(api.user == null ? Icons.lock_outline : Icons.logout))]),
      body: data == null ? Center(child: error == null ? const CircularProgressIndicator() : TextButton(onPressed: load, child: Text(error!))) :
      ListView(padding: const EdgeInsets.all(18), children: [
        const Text('AMANÍ · CALDAS, COLOMBIA', style: TextStyle(color: teal, fontSize: 13, fontWeight: FontWeight.bold, letterSpacing: 1)),
        const SizedBox(height: 12),
        Text(['Una vista del embalse', 'Evolución temporal', 'Datos y acceso'][tab], style: const TextStyle(color: ink, fontSize: 28, fontWeight: FontWeight.w600)),
        const SizedBox(height: 18),
        Container(padding: const EdgeInsets.all(16), decoration: BoxDecoration(color: const Color(0xfffff0d7), borderRadius: BorderRadius.circular(8)),
          child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('DATOS DE DEMOSTRACIÓN', style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xff865c20))),
            SizedBox(height: 8), Text('Valores ficticios. NDTI y B04/B03 son indicadores relativos sin calibrar; no expresan mg/L, NTU ni cantidad de sedimentos.', style: TextStyle(fontSize: 15, height: 1.5)),
          ])),
        if (busy) const LinearProgressIndicator(),
        if (api.user != null) Padding(padding: const EdgeInsets.symmetric(vertical: 12), child: Text('${api.user!['email']} · ${api.user!['role']}')),
        if (error != null) Padding(padding: const EdgeInsets.symmetric(vertical: 12), child: Text(error!, style: const TextStyle(color: Colors.red))),
        const SizedBox(height: 22),
        if (tab == 0) ...[
          DropdownButtonFormField<String>(initialValue: date, decoration: const InputDecoration(labelText: 'Mes de la serie'),
            items: dates.map((d) => DropdownMenuItem(value: d, child: Text(month(d)))).toList(), onChanged: (v) => setState(() => date = v!)),
          const SizedBox(height: 18),
          LayoutBuilder(builder: (context, constraints) {
            final largeText = MediaQuery.textScalerOf(context).scale(14) > 19.6;
            final columns = largeText || constraints.maxWidth < 360 ? 1 : constraints.maxWidth >= 900 ? 4 : constraints.maxWidth >= 600 ? 3 : 2;
            return Wrap(spacing: 12, runSpacing: 12, children: variables.entries.map((entry) {
            final match = observations.where((row) => row.variable == entry.key && row.date == date);
            final row = match.isEmpty ? null : match.first;
            return SizedBox(width: (constraints.maxWidth-12*(columns-1))/columns, child: Card(margin: EdgeInsets.zero,
              child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(entry.value.$1, style: const TextStyle(fontSize: 14, color: Color(0xff59727c))), const SizedBox(height: 12),
                Text(valueLabel(row?.value), style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w600, color: ink)),
                const SizedBox(height: 8), Text('${entry.value.$2} · ${row?.quality == 'valido' ? 'Demo' : row?.quality.replaceAll('_', ' ') ?? 'sin registro'}', style: const TextStyle(fontSize: 12)),
              ]))));
          }).toList());
          }),
          const SizedBox(height: 22), MapCard(package: data),
        ],
        if (tab == 1) ...[
          DropdownButtonFormField<String>(initialValue: variable, decoration: const InputDecoration(labelText: 'Variable'),
            items: variables.entries.map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value.$1))).toList(),
            onChanged: (v) => setState(() => variable = v!)),
          const SizedBox(height: 18),
          Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Los registros parciales y no válidos conservan el vacío.', style: TextStyle(fontSize: 15, height: 1.5)),
            const SizedBox(height: 12), Semantics(label: 'Serie temporal con vacíos en septiembre y octubre; consulte la tabla para ver los valores.',
              child: SizedBox(height: 200, width: double.infinity, child: CustomPaint(painter: SeriesPainter(series)))),
            ...series.map((row) => ListTile(contentPadding: EdgeInsets.zero, title: Text(month(row.date)),
              subtitle: Text('${row.quality.replaceAll('_', ' ')} · demo'), trailing: Text(valueLabel(row.value), style: const TextStyle(fontWeight: FontWeight.w600)))),
          ]))),
          const SizedBox(height: 12), const Text('La exportación móvil de archivos se incorporará después de configurar las cuentas y validar el flujo de descargas. Por ahora se consulta la serie.', style: TextStyle(fontSize: 14, height: 1.5)),
        ],
        if (tab == 2) ...[
          infoCard('Imagen RGB', 'Imagen observada Sentinel-2 del 6 de agosto de 2021. Catálogo Earth Search. Incluida en la APK de prueba.'),
          infoCard('Contorno provisional', 'Contorno derivado de NDWI; requiere revisión científica. No representa una validación del espejo de agua.'),
          infoCard('Series de demostración', 'Cinco variables, cuatro meses y 20 registros ficticios. La misma muestra se usa en web y Android.'),
          infoCard('Capa espacial NDTI', 'Pendiente del ráster de Óscar y de una leyenda comparable entre fechas.'),
          infoCard('Permisos', 'Consulta: visualizar. Investigador: exportar con permiso. Administrador: gestionar cuentas y publicar datos. Las cuentas todavía requieren configuración.'),
        ],
        const SizedBox(height: 24), const Text('Universidad Nacional de Colombia · Sede Manizales', style: TextStyle(fontSize: 12, color: Color(0xff59727c))),
      ]),
      bottomNavigationBar: NavigationBar(selectedIndex: tab, onDestinationSelected: (value) => setState(() => tab = value), destinations: const [
        NavigationDestination(icon: Icon(Icons.map_outlined), selectedIcon: Icon(Icons.map), label: 'Mapa'),
        NavigationDestination(icon: Icon(Icons.show_chart), label: 'Evolución'),
        NavigationDestination(icon: Icon(Icons.info_outline), label: 'Datos'),
      ]));
  }
  Widget infoCard(String title, String text) => Card(child: Padding(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start,
    children: [Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600)), const SizedBox(height: 10), Text(text, style: const TextStyle(fontSize: 15, height: 1.5))])));
}

class MapCard extends StatefulWidget {
  final DemoPackage package;
  const MapCard({super.key, required this.package});
  @override State<MapCard> createState() => _MapCardState();
}
class _MapCardState extends State<MapCard> {
  bool rgb = true, polygon = true, online = false;
  double opacity = .9;
  @override Widget build(BuildContext context) {
    final bounds = (widget.package.json['image']['bounds'] as List).cast<num>();
    final area = LatLngBounds(LatLng(bounds[1].toDouble(), bounds[0].toDouble()), LatLng(bounds[3].toDouble(), bounds[2].toDouble()));
    final geometry = widget.package.json['boundary']['features'][0]['geometry'] as Map<String,dynamic>;
    final rings = geometry['coordinates'] as List;
    // Fixture is a Polygon in EPSG:4326; validate/extend the adapter before adding MultiPolygon products.
    final ring = (rings.first as List).map((point) => LatLng((point[1] as num).toDouble(), (point[0] as num).toDouble())).toList();
    return Card(clipBehavior: Clip.antiAlias, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Padding(padding: EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Visor geográfico', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600)), SizedBox(height: 8),
        Text('RGB observado · 6 de agosto de 2021', style: TextStyle(fontSize: 14)),
      ])),
      SizedBox(height: 390, child: FlutterMap(options: MapOptions(initialCameraFit: CameraFit.bounds(bounds: area, padding: const EdgeInsets.all(12)),
        minZoom: 8, maxZoom: 17, backgroundColor: const Color(0xffdce8ed)), children: [
          if (online) TileLayer(urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', userAgentPackageName: 'co.edu.unal.sedimentos.gestion_sedimentos'),
          if (rgb) OverlayImageLayer(overlayImages: [OverlayImage(bounds: area, imageProvider: const AssetImage('assets/demo_rgb.jpg'), opacity: opacity)]),
          if (polygon) PolygonLayer(polygons: [Polygon(points: ring, color: teal.withValues(alpha: .12), borderColor: const Color(0xff5cedd0), borderStrokeWidth: 2)]),
          const Align(alignment: Alignment.bottomLeft, child: ColoredBox(color: Colors.white70, child: Padding(padding: EdgeInsets.all(5),
            child: Text('Copernicus Sentinel-2 · Earth Search', style: TextStyle(fontSize: 10))))),
          if (online) const RichAttributionWidget(attributions: [TextSourceAttribution('OpenStreetMap contributors')]),
        ])),
      CheckboxListTile(dense: true, value: rgb, onChanged: (v) => setState(() => rgb = v!), title: const Text('Imagen RGB')),
      CheckboxListTile(dense: true, value: polygon, onChanged: (v) => setState(() => polygon = v!), title: const Text('Contorno provisional')),
      CheckboxListTile(dense: true, value: online, onChanged: (v) => setState(() => online = v!), title: const Text('Mapa de referencia en línea'), subtitle: const Text('Requiere conexión a internet')),
      const Padding(padding: EdgeInsets.symmetric(horizontal: 18), child: Text('Opacidad de la imagen')),
      Slider(value: opacity, onChanged: (v) => setState(() => opacity = v)),
      const Padding(padding: EdgeInsets.all(18), child: Text('Capa NDTI pendiente de recibir. El contorno es provisional y los indicadores son ficticios.', style: TextStyle(fontSize: 14, height: 1.5))),
    ]));
  }
}

class LoginDialog extends StatefulWidget {
  const LoginDialog({super.key});
  @override State<LoginDialog> createState() => _LoginDialogState();
}
class _LoginDialogState extends State<LoginDialog> {
  final email = TextEditingController(), password = TextEditingController();
  final form = GlobalKey<FormState>();
  @override void dispose() { email.dispose(); password.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) => AlertDialog(title: const Text('Acceso del equipo'),
    content: Form(key: form, child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
      TextFormField(controller: email, keyboardType: TextInputType.emailAddress, autofillHints: const [AutofillHints.username], decoration: const InputDecoration(labelText: 'Correo'), validator: (v) => v != null && v.contains('@') ? null : 'Ingrese su correo'),
      const SizedBox(height: 16), TextFormField(controller: password, obscureText: true, autofillHints: const [AutofillHints.password], decoration: const InputDecoration(labelText: 'Contraseña'), validator: (v) => v != null && v.isNotEmpty ? null : 'Ingrese su contraseña'),
    ]))), actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancelar')), FilledButton(onPressed: () {if (form.currentState!.validate()) Navigator.pop(context, (email.text.trim(),password.text));}, child: const Text('Iniciar sesión'))]);
}

class SeriesPainter extends CustomPainter {
  final List<Observation> rows;
  SeriesPainter(this.rows);
  @override void paint(Canvas canvas, Size size) {
    final values = rows.map((r) => r.value).whereType<double>().toList();
    if (values.isEmpty) return;
    final low = values.reduce(math.min), high = values.reduce(math.max);
    final span = high == low ? 1.0 : high-low;
    const left = 40.0, top = 24.0;
    final width = size.width-70, height = size.height-65;
    final grid = Paint()..color = const Color(0xffdce7eb)..strokeWidth = 1;
    final line = Paint()..color = teal..strokeWidth = 3..style = PaintingStyle.stroke;
    for (var i=0; i<3; i++) { final y=top+i*height/2;canvas.drawLine(Offset(left,y),Offset(left+width,y),grid); }
    Offset? previous;
    for (var i=0; i<rows.length; i++) {
      final x=left+i*width/math.max(rows.length-1,1);
      final v=rows[i].value;
      if (v==null) {previous=null;} else {
        final point=Offset(x,top+height-(v-low)*height/span);
        if (previous!=null) canvas.drawLine(previous,point,line);
        canvas.drawCircle(point,5,Paint()..color=teal); previous=point;
      }
      final text=TextPainter(text:TextSpan(text:month(rows[i].date),style:const TextStyle(fontSize:10,color:ink)),textDirection:TextDirection.ltr)..layout();
      text.paint(canvas,Offset(x-text.width/2,size.height-24));
    }
  }
  @override bool shouldRepaint(covariant SeriesPainter old) => old.rows != rows;
}
