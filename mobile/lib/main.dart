import 'package:flutter/material.dart';
import 'data.dart';
import 'export.dart';
import 'map_panel.dart';
import 'series_panel.dart';
import 'theme.dart';

void main()=>runApp(const SedimentosApp());
class SedimentosApp extends StatefulWidget {
  final DemoPackage? package;final ApiClient? api;final bool connectOnStart,networkTiles;
  const SedimentosApp({super.key,this.package,this.api,this.connectOnStart=true,this.networkTiles=true});
  @override State<SedimentosApp> createState()=>_SedimentosAppState();
}
class _SedimentosAppState extends State<SedimentosApp> {
  bool dark=false,contrast=false,reducedMotion=false;double textScale=1;
  @override Widget build(BuildContext context)=>MaterialApp(title:'Gestión de sedimentos',debugShowCheckedModeBanner:false,
    theme:scientificTheme(Brightness.light,highContrast:contrast),darkTheme:scientificTheme(Brightness.dark,highContrast:contrast),themeMode:dark?ThemeMode.dark:ThemeMode.light,
    builder:(context,child){final media=MediaQuery.of(context),system=media.textScaler.scale(1);return MediaQuery(data:media.copyWith(textScaler:TextScaler.linear(system>textScale?system:textScale),disableAnimations:media.disableAnimations||reducedMotion,accessibleNavigation:media.accessibleNavigation||reducedMotion),child:child!);},
    home:ReservoirHome(initialPackage:widget.package,api:widget.api,connectOnStart:widget.connectOnStart,networkTiles:widget.networkTiles,
      onTheme:()=>setState(()=>dark=!dark),dark:dark,onAccessibility:(context)=>readingOptions(context)));
  void readingOptions(BuildContext context){showModalBottomSheet<void>(context:context,isScrollControlled:true,showDragHandle:true,builder:(context)=>StatefulBuilder(builder:(context,update){
    void change(VoidCallback fn){setState(fn);update((){});}
    return SafeArea(child:SingleChildScrollView(padding:const EdgeInsets.fromLTRB(16,0,16,24),child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      const Text('Opciones de accesibilidad',style:TextStyle(fontSize:22,fontWeight:FontWeight.w600)),const SizedBox(height:12),
      const Text('Los colores de las imágenes y capas científicas se conservan. También se respeta el tamaño de texto de Android.',style:TextStyle(fontSize:13,height:1.6)),const SizedBox(height:16),
      Text('Tamaño del texto · ${(textScale*100).round()} %',style:mono),Slider(value:textScale,min:1,max:2,divisions:10,label:'${(textScale*100).round()} por ciento',semanticFormatterCallback:(v)=>'${(v*100).round()} por ciento',onChanged:(v)=>change(()=>textScale=v)),
      SwitchListTile(contentPadding:EdgeInsets.zero,title:const Text('Modo oscuro'),value:dark,onChanged:(v)=>change(()=>dark=v)),
      SwitchListTile(contentPadding:EdgeInsets.zero,title:const Text('Mayor contraste en la interfaz'),value:contrast,onChanged:(v)=>change(()=>contrast=v)),
      SwitchListTile(contentPadding:EdgeInsets.zero,title:const Text('Reducir movimiento'),value:reducedMotion,onChanged:(v)=>change(()=>reducedMotion=v)),
      const Text('Estos ajustes se conservan durante esta sesión de la aplicación.',style:TextStyle(fontSize:12)),const SizedBox(height:16),
      OutlinedButton(onPressed:()=>change((){textScale=1;contrast=false;reducedMotion=false;dark=false;}),child:const Text('Restablecer ajustes de lectura')),
      TextButton(onPressed:()=>Navigator.pop(context),child:const Text('Cerrar opciones')),
    ])));
  }));}
}
class ReservoirHome extends StatefulWidget {
  final DemoPackage? initialPackage;final ApiClient? api;final bool connectOnStart,networkTiles,dark;
  final VoidCallback onTheme;final ValueChanged<BuildContext> onAccessibility;
  const ReservoirHome({super.key,this.initialPackage,this.api,required this.connectOnStart,required this.networkTiles,required this.dark,required this.onTheme,required this.onAccessibility});
  @override State<ReservoirHome> createState()=>_ReservoirHomeState();
}
class _ReservoirHomeState extends State<ReservoirHome> {
  late final ApiClient api=widget.api??ApiClient();
  DemoPackage? localPackage,package;
  List<Reservoir> catalog=[];
  String variable='ndti_mediana',date='',search='',message='';
  int tab=0,epoch=0;bool busy=false,exporting=false,team=false;
  @override void initState(){super.initState();load();}
  @override void dispose(){epoch++;api.dispose();super.dispose();}
  Future<void> load()async{
    try{final local=widget.initialPackage??await DemoPackage.load();if(!mounted)return;setState((){localPackage=local;package=local;catalog=[local.reservoir];date=datesFor(local).last;});if(widget.connectOnStart)refreshCatalog();}
    catch(_){if(mounted)setState(()=>message='No se pudo abrir la muestra local. Reinicie la aplicación.');}
  }
  List<String> datesFor(DemoPackage p)=>p.observations.map((r)=>r.date).toSet().toList()..sort();
  void guest(){epoch++;api.logout();setState((){team=false;busy=false;package=localPackage;catalog=localPackage==null?[]:[localPackage!.reservoir];date=localPackage==null?'':datesFor(localPackage!).last;message='Sesión cerrada. Se muestra la demostración local.';tab=0;});}
  Future<void> refreshCatalog()async{
    final current=++epoch;setState(()=>busy=true);
    try{final items=await api.catalog(private:team);if(!mounted||current!=epoch)return;setState((){catalog=items;message=items.isEmpty?'No hay embalses publicados para esta consulta.':'';});}
    catch(e){if(mounted&&current==epoch){if(team&&e is ApiException&&[401,403].contains(e.status)){guest();return;}setState(()=>message=team?'No se pudo actualizar el catálogo autorizado. Intente de nuevo.':'Sin conexión con el catálogo. Puede explorar la muestra local de Amaní.');}}
    finally{if(mounted&&current==epoch)setState(()=>busy=false);}
  }
  Future<void> open(Reservoir reservoir)async{
    final current=++epoch;setState((){busy=true;message='';});
    try{
      final next=!team&&localPackage?.reservoir.id==reservoir.id&&!widget.connectOnStart?localPackage!:await api.package(reservoir,private:team);
      if(!mounted||current!=epoch)return;
      final dates=datesFor(next);
      setState((){package=next;date=dates.contains(date)?date:dates.lastOrNull??'';tab=1;});
    }catch(e){if(mounted&&current==epoch){if(team&&e is ApiException&&[401,403].contains(e.status)){guest();return;}setState(()=>message=e is FormatException?e.message.toString():e is ApiException?e.message:'No se pudo cargar el embalse. Se conserva la consulta anterior.');}}
    finally{if(mounted&&current==epoch)setState(()=>busy=false);}
  }
  Future<void> signIn()async{
    final credentials=await showDialog<(String,String)>(context:context,builder:(_)=>const LoginDialog());if(credentials==null||!mounted)return;
    final current=++epoch;setState((){busy=true;message='';});
    try{
      await api.login(credentials.$1,credentials.$2);
      final items=await api.catalog(private:true);if(items.isEmpty)throw ApiException('Su cuenta no tiene embalses disponibles.',403);
      final preferred=items.where((r)=>r.id==package?.reservoir.id).firstOrNull??items.first;
      final next=await api.package(preferred,private:true);
      if(!mounted||current!=epoch){api.logout();return;}
      setState((){team=true;catalog=items;package=next;date=datesFor(next).lastOrNull??'';tab=1;message='Acceso del equipo habilitado para los embalses autorizados.';});
    }catch(e){api.logout();if(mounted&&current==epoch)setState(()=>message=e is ApiException?e.message:e is FormatException?e.message.toString():'No se pudo conectar. Revise su conexión e intente de nuevo.');}
    finally{if(mounted&&current==epoch)setState(()=>busy=false);}
  }
  Future<void> download()async{
    if(!team||api.user?['can_export']!=true||package==null)return;
    setState(()=>exporting=true);
    try{final id=package!.reservoir.id,csv=await api.exportCsv(id,variable);final saved=await CsvSaver.save('$id-$variable.csv',csv);if(mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(saved?'CSV guardado en la ubicación seleccionada.':'Guardado cancelado. La consulta ya se contabilizó en la cuota.')));}
    catch(e){if(mounted){if(!api.signedIn){guest();}ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e is ApiException?e.message:'No se pudo guardar el CSV. Intente de nuevo.')));}}
    finally{if(mounted)setState(()=>exporting=false);}
  }
  @override Widget build(BuildContext context){
    final data=package,colors=Theme.of(context).colorScheme;
    return Scaffold(appBar:AppBar(title:const Text('Gestión de sedimentos',style:TextStyle(fontSize:17,fontWeight:FontWeight.w600)),actions:[
      IconButton(tooltip:widget.dark?'Activar modo claro':'Activar modo oscuro',onPressed:widget.onTheme,icon:Icon(widget.dark?Icons.light_mode_outlined:Icons.dark_mode_outlined)),
      IconButton(tooltip:'Opciones de accesibilidad',onPressed:()=>widget.onAccessibility(context),icon:const Icon(Icons.accessibility_new)),
      IconButton(tooltip:team?'Cerrar sesión':'Acceso del equipo',onPressed:busy?null:team?guest:signIn,icon:Icon(team?Icons.logout:Icons.person_outline)),
    ]),body:data==null?Center(child:message.isEmpty?const CircularProgressIndicator():Text(message)):SafeArea(child:ListView(key:ValueKey(tab),padding:const EdgeInsets.all(16),children:[
      const Text('UNAL · SEDE MANIZALES',style:TextStyle(fontSize:11,letterSpacing:1.2)),const SizedBox(height:16),
      if(team)Padding(padding:const EdgeInsets.only(bottom:12),child:Text('${api.user?['email']} · ${api.user?['role']}',style:const TextStyle(fontSize:12))),
      if(message.isNotEmpty)Padding(padding:const EdgeInsets.only(bottom:12),child:Semantics(liveRegion:true,child:Text(message,style:TextStyle(color:colors.onSurfaceVariant,fontSize:13,height:1.6)))),
      if(busy)...[const LinearProgressIndicator(),const Padding(padding:EdgeInsets.symmetric(vertical:12),child:Text('Consultando el servicio…'))],
      if(tab==0)...catalogView(data),
      if(tab!=0)...[
        Text('${data.reservoir.name} · ${data.reservoir.region}',style:const TextStyle(fontSize:18,fontWeight:FontWeight.w600)),const SizedBox(height:12),
        if(data.isDemo)const TechnicalNote('Demostración: imagen observada y contorno provisional; indicadores y series ficticios. No son resultados del modelo.'),const SizedBox(height:16),
      ],
      if(tab==1&&!busy)...[
        Row(children:[const Expanded(child:Text('Visor geográfico',style:TextStyle(fontSize:24,fontWeight:FontWeight.w600))),TextButton(onPressed:()=>setState(()=>tab=0),child:const Text('Cambiar'))]),const SizedBox(height:16),
        if(datesFor(data).isNotEmpty)DropdownButtonFormField<String>(key:ValueKey('${data.reservoir.id}/$date'),initialValue:date,isExpanded:true,decoration:const InputDecoration(labelText:'Mes de la serie'),items:datesFor(data).map((d)=>DropdownMenuItem(value:d,child:Text(month(d),style:mono.copyWith(fontSize:13)))).toList(),onChanged:(v){if(v!=null)setState(()=>date=v);}),
        const SizedBox(height:16),metrics(data),const SizedBox(height:20),MapPanel(key:ValueKey('${data.reservoir.id}/${data.local}'),package:data,networkTiles:widget.networkTiles),
      ],
      if(tab==2&&!busy)SeriesPanel(rows:data.observations,variable:variable,onVariable:(v)=>setState(()=>variable=v),canExport:team&&api.user?['can_export']==true,busy:exporting,onExport:download),
      if(tab==3)...information(data),
      const SizedBox(height:28),const Divider(),const Padding(padding:EdgeInsets.only(top:14),child:Text('Universidad Nacional de Colombia · Sede Manizales\nDatos reales de procesamiento: pendientes de integración.',style:TextStyle(fontSize:11,height:1.7))),
    ])),bottomNavigationBar:NavigationBar(selectedIndex:tab,onDestinationSelected:(i)=>setState(()=>tab=i),destinations:const[
      NavigationDestination(icon:Icon(Icons.explore_outlined),selectedIcon:Icon(Icons.explore),label:'Embalses'),
      NavigationDestination(icon:Icon(Icons.map_outlined),selectedIcon:Icon(Icons.map),label:'Visor'),
      NavigationDestination(icon:Icon(Icons.show_chart),label:'Evolución'),
      NavigationDestination(icon:Icon(Icons.info_outline),label:'Datos'),
    ]));
  }
  List<Widget> catalogView(DemoPackage data){
    final filtered=catalog.where((r)=>'${r.name} ${r.region}'.toLowerCase().contains(search.toLowerCase())).toList();
    return [const Text('Observación de embalses',style:TextStyle(fontSize:28,fontWeight:FontWeight.w600,height:1.2)),const SizedBox(height:12),
      const Text('Seleccione un embalse para explorar sus imágenes e indicadores con contexto espacial y temporal.',style:TextStyle(fontSize:14,height:1.7)),const SizedBox(height:20),
      TextField(decoration:const InputDecoration(labelText:'Buscar embalse',hintText:'Nombre o región',prefixIcon:Icon(Icons.search)),onChanged:(v)=>setState(()=>search=v)),const SizedBox(height:12),
      Row(children:[Expanded(child:Text('${filtered.length} ${filtered.length==1?'embalse disponible':'embalses disponibles'}',style:mono.copyWith(fontSize:11))),IconButton(tooltip:'Actualizar catálogo',onPressed:busy?null:refreshCatalog,icon:const Icon(Icons.refresh))]),const SizedBox(height:12),
      if(filtered.isEmpty)const Text('No hay embalses con esa búsqueda.'),
      for(final r in filtered)...[
        Card(clipBehavior:Clip.antiAlias,child:InkWell(onTap:busy?null:()=>open(r),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
          if(r.id==localPackage?.reservoir.id)SizedBox(height:180,child:Image.asset('assets/demo_rgb.jpg',fit:BoxFit.cover,alignment:const Alignment(0,-.6),semanticLabel:'Imagen de referencia de ${r.name}')),
          Padding(padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
            Text(team?'CONSULTA AUTORIZADA':'MUESTRA DISPONIBLE',style:mono.copyWith(fontSize:10)),const SizedBox(height:8),Text(r.name,style:const TextStyle(fontSize:22,fontWeight:FontWeight.w600)),const SizedBox(height:4),Text(r.region),const SizedBox(height:16),const Divider(),const SizedBox(height:12),const Row(children:[Expanded(child:Text('Explorar este embalse')),Icon(Icons.arrow_forward,size:18)]),
          ])),
        ]))),const SizedBox(height:16),
      ],
      const TechnicalNote('Amaní es la primera muestra. Los próximos embalses se incorporarán cuando sus productos hayan sido recibidos y validados.'),const SizedBox(height:16),
      if(!team)OutlinedButton.icon(onPressed:busy?null:signIn,icon:const Icon(Icons.lock_outline,size:18),label:const Text('Acceso del equipo')),
      if(!team&&localPackage!=null)TextButton.icon(onPressed:busy?null:(){epoch++;setState((){package=localPackage;date=datesFor(localPackage!).last;tab=1;message='Muestra local de demostración. No contiene resultados privados.';});},icon:const Icon(Icons.offline_pin_outlined,size:18),label:const Text('Consultar muestra local sin conexión')),
      const SizedBox(height:8),Text(data.local?'La muestra local está incluida en la APK. No contiene resultados privados.':'Catálogo consultado desde el servicio del proyecto.',style:const TextStyle(fontSize:12,height:1.6)),
    ];
  }
  Widget metrics(DemoPackage data)=>Card(child:LayoutBuilder(builder:(context,c){final large=MediaQuery.textScalerOf(context).scale(14)>20,columns=large||c.maxWidth<340?1:2;return Wrap(children:variables.entries.map((entry){final row=data.observations.where((r)=>r.variable==entry.key&&r.date==date).firstOrNull;final colors=Theme.of(context).colorScheme;return Container(width:c.maxWidth/columns,padding:const EdgeInsets.all(14),decoration:BoxDecoration(border:Border(bottom:BorderSide(color:colors.outlineVariant),right:BorderSide(color:colors.outlineVariant))),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(entry.value.$1,style:TextStyle(fontSize:12,color:colors.onSurfaceVariant)),const SizedBox(height:8),Text(valueLabel(row?.value),style:mono.copyWith(fontSize:23)),Text(entry.value.$2,style:mono.copyWith(fontSize:11)),if(row?.quality!='valido')Text(row?.quality.replaceAll('_',' ')??'sin registro',style:mono.copyWith(fontSize:11))]));}).toList());}));
  List<Widget> information(DemoPackage data)=>[
    const Text('Datos y acceso',style:TextStyle(fontSize:24,fontWeight:FontWeight.w600)),const SizedBox(height:16),
    info('Qué se está mostrando','Imagen observada del ${data.imageDate}, obtenida de ${data.source}. El contorno es provisional y no equivale a una validación científica.'),
    info('Indicadores y calidad','NDTI y B04/B03 son indicadores relativos de turbidez sin calibrar. No son mg/L, NTU ni cantidad de sedimentos. NDWI solo delimita agua. Los registros parciales y no válidos se muestran sin valor.'),
    info('Cómo se conecta','La app consulta la API HTTPS del proyecto en Cloudflare. El servicio valida cuentas y permisos con Supabase. La app no procesa imágenes ni ejecuta el modelo científico.'),
    info('Procedencia de esta consulta',data.local?'Paquete local incluido en la APK: 20 registros ficticios de Amaní.':'Paquete descargado del servicio. Fuentes y versiones acompañan los registros; los datos actuales siguen siendo de demostración.'),
    info('Permisos del equipo','Consulta: visualizar embalses autorizados. Investigador y administrador: exportar solo con permiso. La cuota se controla en el servidor. La gestión de usuarios y publicación aún no tiene consola.'),
    info('Sesión y privacidad','La sesión se mantiene en memoria. Al cerrar sesión se eliminan sus resultados privados de la vista. Al reiniciar la aplicación debe ingresar de nuevo. Las credenciales no se guardan en la APK ni en archivos locales.'),
    info('Productos pendientes','Datos mensuales de Óscar, ráster NDTI, leyenda y validación científica. El mes de la serie no modifica la fecha de la imagen de referencia.'),
  ];
  Widget info(String title,String text)=>Padding(padding:const EdgeInsets.only(bottom:18),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text(title,style:const TextStyle(fontWeight:FontWeight.w600,fontSize:16)),const SizedBox(height:8),Text(text,style:const TextStyle(fontSize:14,height:1.7)),const SizedBox(height:16),const Divider()]));
}
class LoginDialog extends StatefulWidget {
  const LoginDialog({super.key});@override State<LoginDialog> createState()=>_LoginDialogState();
}
class _LoginDialogState extends State<LoginDialog> {
  final email=TextEditingController(),password=TextEditingController(),form=GlobalKey<FormState>();bool visible=false;
  @override void dispose(){email.dispose();password.dispose();super.dispose();}
  @override Widget build(BuildContext context)=>AlertDialog(title:const Text('Acceso del equipo'),shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(4)),content:Form(key:form,child:SingleChildScrollView(child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.start,children:[
    const Text('Use una cuenta autorizada del proyecto. Puede explorar las muestras sin iniciar sesión.',style:TextStyle(fontSize:13,height:1.6)),const SizedBox(height:20),
    TextFormField(controller:email,keyboardType:TextInputType.emailAddress,autocorrect:false,autofillHints:const[AutofillHints.username],decoration:const InputDecoration(labelText:'Correo'),validator:(v)=>v!=null&&RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v.trim())?null:'Ingrese un correo válido.'),const SizedBox(height:16),
    TextFormField(controller:password,obscureText:!visible,autocorrect:false,enableSuggestions:false,autofillHints:const[AutofillHints.password],decoration:InputDecoration(labelText:'Contraseña',suffixIcon:IconButton(tooltip:visible?'Ocultar contraseña':'Mostrar contraseña',onPressed:()=>setState(()=>visible=!visible),icon:Icon(visible?Icons.visibility_off_outlined:Icons.visibility_outlined))),validator:(v)=>v!=null&&v.isNotEmpty?null:'Ingrese su contraseña.'),const SizedBox(height:12),
    const Text('Para recuperar su contraseña utilice el acceso del equipo en la web del proyecto.',style:TextStyle(fontSize:12,height:1.6)),
  ]))),actions:[TextButton(onPressed:()=>Navigator.pop(context),child:const Text('Cancelar')),FilledButton(onPressed:(){if(form.currentState!.validate())Navigator.pop(context,(email.text.trim(),password.text));},child:const Text('Iniciar sesión'))]);
}
