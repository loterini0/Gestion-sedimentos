import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'data.dart';
import 'theme.dart';
class SeriesPanel extends StatelessWidget {
  final List<Observation> rows;final String variable;final ValueChanged<String> onVariable;
  final bool canExport,busy;final VoidCallback onExport;
  const SeriesPanel({super.key,required this.rows,required this.variable,required this.onVariable,required this.canExport,required this.busy,required this.onExport});
  @override Widget build(BuildContext context){
    final selected=rows.where((r)=>r.variable==variable).toList()..sort((a,b)=>a.date.compareTo(b.date));
    final colors=Theme.of(context).colorScheme;
    return Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      const Text('Evolución temporal',style:TextStyle(fontSize:24,fontWeight:FontWeight.w600)),const SizedBox(height:16),
      DropdownButtonFormField<String>(key:ValueKey(variable),initialValue:variable,isExpanded:true,decoration:const InputDecoration(labelText:'Variable'),items:variables.entries.map((e)=>DropdownMenuItem(value:e.key,child:Text(e.value.$1))).toList(),onChanged:(v){if(v!=null)onVariable(v);}),
      const SizedBox(height:12),Text('${variables[variable]!.$1} · ${variables[variable]!.$2}',style:mono.copyWith(fontSize:12)),const SizedBox(height:12),
      Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        SingleChildScrollView(scrollDirection:Axis.horizontal,child:SizedBox(width:math.max(560,MediaQuery.sizeOf(context).width-64),height:230,child:Semantics(image:true,label:'Serie de ${variables[variable]!.$1}. Los vacíos no se interpolan. Valores disponibles en la tabla.',child:CustomPaint(painter:SeriesPainter(selected,colors.primary,colors.outlineVariant,colors.onSurface))))),
        const Text('Sin dato válido: registros parciales o no válidos. No se unen los vacíos. Desplace la gráfica o consulte la tabla.',style:TextStyle(fontSize:12,height:1.6)),
      ]))),const SizedBox(height:16),
      SingleChildScrollView(scrollDirection:Axis.horizontal,child:DataTable(headingRowHeight:40,dataRowMinHeight:44,dataRowMaxHeight:80,columnSpacing:20,
        columns:const [DataColumn(label:Text('MES')),DataColumn(label:Text('VALOR'),numeric:true),DataColumn(label:Text('UNIDAD')),DataColumn(label:Text('CALIDAD'))],
        rows:selected.map((r)=>DataRow(cells:[DataCell(Text(month(r.date),style:mono.copyWith(fontSize:12))),DataCell(Text(valueLabel(r.value),style:mono.copyWith(fontSize:12))),DataCell(Text(r.unit,style:mono.copyWith(fontSize:12))),DataCell(Row(mainAxisSize:MainAxisSize.min,children:[Icon(Icons.circle,size:7,color:r.quality=='valido'?colors.primary:r.quality=='parcial'?const Color(0xffb45309):colors.error),const SizedBox(width:6),Text(r.quality.replaceAll('_',' '),style:mono.copyWith(fontSize:12))]))])).toList())),
      const SizedBox(height:20),OutlinedButton.icon(onPressed:canExport&&!busy?onExport:null,icon:const Icon(Icons.download_outlined,size:18),label:Text(busy?'Preparando CSV…':'Descargar CSV autorizado')),
      const SizedBox(height:8),Text(canExport?'Máximo 5 exportaciones al día. Android le permite elegir dónde guardar el archivo.':'Requiere una cuenta del equipo con permiso de exportación.',style:const TextStyle(fontSize:12,height:1.6)),
    ]);
  }
}
class SeriesPainter extends CustomPainter {
  final List<Observation> rows;final Color accent,gridColor,ink;
  SeriesPainter(this.rows,this.accent,this.gridColor,this.ink);
  @override void paint(Canvas canvas,Size size){
    final values=rows.map((r)=>r.value).whereType<double>().toList();if(values.isEmpty)return;
    final low=values.reduce(math.min),high=values.reduce(math.max),span=high==low?1.0:high-low;
    const left=62.0,top=30.0;final width=size.width-105,height=size.height-85;
    void text(String text,Offset point,{bool center=false}){final p=TextPainter(text:TextSpan(text:text,style:TextStyle(fontFamily:'IBM Plex Mono',fontSize:11,color:ink)),textDirection:TextDirection.ltr)..layout();p.paint(canvas,Offset(center?point.dx-p.width/2:point.dx,point.dy));}
    for(var i=0;i<3;i++){final y=top+i*height/2;canvas.drawLine(Offset(left,y),Offset(left+width,y),Paint()..color=gridColor..strokeWidth=1);text(valueLabel(high-i*span/2),Offset(4,y-7));}
    Offset? previous;
    for(var i=0;i<rows.length;i++){
      final x=left+i*width/math.max(rows.length-1,1),v=rows[i].value;
      if(v==null){previous=null;text('Sin dato válido',Offset(x,top+height/2),center:true);}
      else{final point=Offset(x,top+height-(v-low)*height/span);if(previous!=null)canvas.drawLine(previous,point,Paint()..color=accent..strokeWidth=2);canvas.drawCircle(point,4,Paint()..color=accent);previous=point;}
      text(month(rows[i].date),Offset(x,size.height-26),center:true);
    }
  }
  @override bool shouldRepaint(covariant SeriesPainter old)=>old.rows!=rows||old.accent!=accent||old.gridColor!=gridColor||old.ink!=ink;
}
