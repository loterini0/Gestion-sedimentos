import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'data.dart';
import 'theme.dart';

class MapPanel extends StatefulWidget {
  final DemoPackage package;final bool networkTiles;
  const MapPanel({super.key,required this.package,this.networkTiles=true});
  @override State<MapPanel> createState()=>_MapPanelState();
}
class _MapPanelState extends State<MapPanel> {
  final controller=MapController();
  bool rgb=true,contour=true,online=true,baseFailed=false;
  double opacity=.95;
  String coordinates='Toque el mapa para consultar coordenadas · WGS 84';
  @override void dispose(){controller.dispose();super.dispose();}
  @override Widget build(BuildContext context) {
    final data=widget.package,b=data.bounds,colors=Theme.of(context).colorScheme;
    final area=LatLngBounds(LatLng(b[1],b[0]),LatLng(b[3],b[2]));
    final rings=parseBoundary(data.json['boundary'] as Map<String,dynamic>);
    List<LatLng> points(List<List<double>> ring)=>ring.map((p)=>LatLng(p[1],p[0])).toList();
    final provider=data.imageBytes==null?const AssetImage('assets/demo_rgb.jpg') as ImageProvider:MemoryImage(data.imageBytes!);
    void center()=>controller.fitCamera(CameraFit.bounds(bounds:area,padding:const EdgeInsets.all(24)));
    return Card(clipBehavior:Clip.antiAlias,child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      Padding(padding:const EdgeInsets.all(12),child:Wrap(spacing:12,runSpacing:6,children:[const Text('Imagen observada',style:TextStyle(fontWeight:FontWeight.w600)),Text(data.imageDate,style:mono.copyWith(fontSize:12))])),
      const Divider(),
      SizedBox(height:MediaQuery.sizeOf(context).height*.65<430?430:MediaQuery.sizeOf(context).height*.65,
        child:Stack(children:[
          Semantics(label:'Mapa de ${data.reservoir.name}. La imagen conserva su fecha de adquisición.',child:FlutterMap(mapController:controller,
            options:MapOptions(initialCameraFit:CameraFit.bounds(bounds:area,padding:const EdgeInsets.all(24)),minZoom:8,maxZoom:17,backgroundColor:colors.surfaceContainerHighest,
              onTap:(_,p)=>setState(()=>coordinates='${p.latitude.toStringAsFixed(5)}°, ${p.longitude.toStringAsFixed(5)}° · WGS 84')),
            children:[
              if(online&&widget.networkTiles&&!baseFailed)TileLayer(urlTemplate:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',userAgentPackageName:'co.edu.unal.sedimentos.gestion_sedimentos',
                errorTileCallback:(_,error,stack){if(!baseFailed)WidgetsBinding.instance.addPostFrameCallback((_){if(mounted)setState(()=>baseFailed=true);});}),
              if(rgb)OverlayImageLayer(overlayImages:[OverlayImage(bounds:area,imageProvider:provider,opacity:opacity)]),
              if(contour)PolygonLayer(polygons:rings.map((r)=>Polygon(points:points(r.outer),holePointsList:r.holes.map(points).toList(),color:const Color(0xff28b9b3).withValues(alpha:.1),borderColor:const Color(0xff5cedd0),borderStrokeWidth:2)).toList()),
            ])),
          Positioned(left:8,top:8,child:Column(children:[
            IconButton.filledTonal(tooltip:'Acercar mapa',onPressed:()=>controller.move(controller.camera.center,(controller.camera.zoom+1).clamp(8,17).toDouble()),icon:const Icon(Icons.add)),
            const SizedBox(height:6),IconButton.filledTonal(tooltip:'Alejar mapa',onPressed:()=>controller.move(controller.camera.center,(controller.camera.zoom-1).clamp(8,17).toDouble()),icon:const Icon(Icons.remove)),
          ])),
          Positioned(right:8,top:8,child:Column(crossAxisAlignment:CrossAxisAlignment.end,children:[
            FilledButton.tonalIcon(onPressed:()=>layers(),icon:const Icon(Icons.layers_outlined,size:18),label:const Text('Capas')),
            const SizedBox(height:6),IconButton.filledTonal(tooltip:'Centrar embalse',onPressed:center,icon:const Icon(Icons.center_focus_strong)),
          ])),
        ])),
      const Divider(),Padding(padding:const EdgeInsets.all(10),child:Text(coordinates,style:mono.copyWith(fontSize:11))),
      Padding(padding:const EdgeInsets.fromLTRB(10,0,10,10),child:Text('${data.source}${online&&widget.networkTiles&&!baseFailed?' · © OpenStreetMap contributors':''}',style:const TextStyle(fontSize:11))),
      if(baseFailed)const Padding(padding:EdgeInsets.all(10),child:Text('Mapa base no disponible. La imagen, el contorno y las series siguen disponibles.',style:TextStyle(fontSize:12))),
      const Divider(),const Padding(padding:EdgeInsets.all(12),child:Text('El mes corresponde a la serie. La imagen mantiene su propia fecha; el contorno es provisional. Capa NDTI pendiente de integración.',style:TextStyle(fontSize:12,height:1.6))),
    ]));
  }
  void layers(){showModalBottomSheet<void>(context:context,isScrollControlled:true,showDragHandle:true,builder:(context)=>StatefulBuilder(builder:(context,update){
    void change(VoidCallback fn){setState(fn);update((){});}
    return SafeArea(child:SingleChildScrollView(padding:const EdgeInsets.fromLTRB(12,0,12,24),child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      const Padding(padding:EdgeInsets.all(12),child:Text('Capas del visor',style:TextStyle(fontSize:20,fontWeight:FontWeight.w600))),
      CheckboxListTile(value:online&&!baseFailed,title:const Text('Mapa base · OpenStreetMap'),subtitle:Text(baseFailed?'No disponible en esta conexión':'Requiere internet. No se descarga para uso sin conexión.'),onChanged:baseFailed?null:(v)=>change(()=>online=v!)),
      CheckboxListTile(value:rgb,title:const Text('Imagen RGB'),onChanged:(v)=>change(()=>rgb=v!)),
      CheckboxListTile(value:contour,title:const Text('Contorno de agua'),onChanged:(v)=>change(()=>contour=v!)),
      Padding(padding:const EdgeInsets.all(12),child:Text('Opacidad RGB · ${(opacity*100).round()} %',style:mono)),
      Slider(value:opacity,label:'${(opacity*100).round()} por ciento',divisions:20,onChanged:(v)=>change(()=>opacity=v)),
      OutlinedButton(onPressed:()=>Navigator.pop(context),child:const Text('Cerrar capas')),
    ])));
  }));}
}
