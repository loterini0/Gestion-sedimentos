import 'package:flutter/material.dart';

String pretty(String s){final t=s.replaceAll('_',' ');return t.isEmpty?t:t[0].toUpperCase()+t.substring(1);}
String _format(dynamic v){
  if(v==null)return '—';
  if(v is bool)return v?'Sí':'No';
  if(v is double)return v.toStringAsFixed(3).replaceAll('.',',');
  if(v is List)return v.map(_format).join(', ');
  if(v is Map)return v.entries.map((e)=>'${pretty('${e.key}')}: ${_format(e.value)}').join('\n');
  return '$v'.replaceAll('_',' ');
}
Color _tone(BuildContext context,String quality){
  final dark=Theme.of(context).brightness==Brightness.dark;
  if(quality=='valido')return Color(dark?0xff6fd39c:0xff1a7a49);
  if(quality=='parcial')return Color(dark?0xfff0b95a:0xff8a5200);
  if(quality=='no_valido')return Color(dark?0xfff08b80:0xffb42318);
  return Theme.of(context).colorScheme.onSurfaceVariant;
}

class RecordCard extends StatelessWidget {
  final Map<String,dynamic> item;
  const RecordCard(this.item,{super.key});
  @override Widget build(BuildContext context){
    final title=item['titulo']??item['fecha']??item['periodo']??item['periodo_id']??item['anio']??item['modelo']??'Detalle';
    final quality=item['calidad']?.toString();
    final value=item['valor']??item['ha'];
    return Padding(padding:const EdgeInsets.only(bottom:8),child:Card(clipBehavior:Clip.antiAlias,child:ExpansionTile(
      shape:const Border(),
      title:Text(_format(title),style:const TextStyle(fontSize:14,fontWeight:FontWeight.w600)),
      subtitle:quality==null&&value==null?null:Wrap(spacing:10,crossAxisAlignment:WrapCrossAlignment.center,children:[
        if(value!=null)Text('${_format(value)} ${item['unidad']??(item['ha']!=null?'ha':'')}',style:const TextStyle(fontSize:16,fontWeight:FontWeight.w700)),
        if(quality!=null)Text('● ${pretty(quality)}',style:TextStyle(fontSize:12,color:_tone(context,quality))),
        if(item['tipo_dato']=='estimado_no_calibrado')Text('Sin calibrar',style:TextStyle(fontSize:12,color:_tone(context,'parcial'))),
      ]),
      childrenPadding:const EdgeInsets.fromLTRB(16,0,16,12),
      children:[for(final e in item.entries)Padding(padding:const EdgeInsets.symmetric(vertical:4),child:Row(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Expanded(flex:2,child:Text(pretty(e.key),style:TextStyle(fontSize:12,color:Theme.of(context).colorScheme.onSurfaceVariant))),
        const SizedBox(width:8),
        Expanded(flex:3,child:Text(_format(e.value),style:const TextStyle(fontSize:12))),
      ]))],
    )));
  }
}

class HeroCard extends StatelessWidget {
  final String name,state,summary,updated;
  const HeroCard({super.key,required this.name,required this.state,required this.summary,required this.updated});
  @override Widget build(BuildContext context)=>Container(
    width:double.infinity,padding:const EdgeInsets.all(20),
    decoration:BoxDecoration(borderRadius:BorderRadius.circular(18),gradient:const LinearGradient(begin:Alignment.topLeft,end:Alignment.bottomRight,colors:[Color(0xff0b3a44),Color(0xff0b6b66)])),
    child:DefaultTextStyle.merge(style:const TextStyle(color:Colors.white,height:1.5),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('Resultados científicos publicados',style:TextStyle(fontSize:12)),
      const SizedBox(height:8),
      Text(name,style:const TextStyle(fontSize:28,fontWeight:FontWeight.w700,height:1.2)),
      const SizedBox(height:10),
      Container(padding:const EdgeInsets.symmetric(horizontal:12,vertical:4),decoration:BoxDecoration(color:Colors.white24,borderRadius:BorderRadius.circular(99)),child:Text(pretty(state),style:const TextStyle(fontSize:12,fontWeight:FontWeight.w600))),
      const SizedBox(height:12),Text(summary),
      const SizedBox(height:12),Text(updated,style:const TextStyle(fontSize:11)),
    ])),
  );
}

class SeriesChart extends StatefulWidget {
  final List<Map<String,dynamic>> rows;
  const SeriesChart(this.rows,{super.key});
  @override State<SeriesChart> createState()=>_SeriesChartState();
}
class _SeriesChartState extends State<SeriesChart> {
  int? selected;
  @override Widget build(BuildContext context){
    final rows=widget.rows,colors=Theme.of(context).colorScheme;
    final row=rows.isEmpty?null:rows[(selected??rows.length-1).clamp(0,rows.length-1)];
    return Card(child:Padding(padding:const EdgeInsets.all(14),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      if(row!=null)Text('${row['fecha']}: ${row['calidad']=='no_valido'?'sin dato válido':_format(row['valor'])}',style:const TextStyle(fontSize:16,fontWeight:FontWeight.w700)),
      const SizedBox(height:8),
      LayoutBuilder(builder:(context,box){
        void pick(double x){if(rows.length<2)return;setState(()=>selected=((x-42)/(box.maxWidth-50)*(rows.length-1)).round().clamp(0,rows.length-1));}
        return GestureDetector(onTapDown:(d)=>pick(d.localPosition.dx),onHorizontalDragUpdate:(d)=>pick(d.localPosition.dx),
          child:CustomPaint(size:Size(box.maxWidth,220),painter:_ChartPainter(rows,selected,colors.primary,colors.outlineVariant,colors.onSurfaceVariant)));
      }),
      const Text('Toque o deslice para ver cada mes. Los vacíos no se interpolan.',style:TextStyle(fontSize:11)),
    ])));
  }
}
class _ChartPainter extends CustomPainter {
  final List<Map<String,dynamic>> rows;final int? selected;final Color line,grid,label;
  _ChartPainter(this.rows,this.selected,this.line,this.grid,this.label);
  @override void paint(Canvas canvas,Size size){
    bool ok(Map<String,dynamic> r)=>r['calidad']!='no_valido'&&r['valor'] is num;
    final values=rows.where(ok).map((r)=>(r['valor'] as num).toDouble()).toList();
    if(values.isEmpty)return;
    final lo=values.reduce((a,b)=>a<b?a:b),hi=values.reduce((a,b)=>a>b?a:b),span=hi==lo?1.0:hi-lo;
    const left=42.0,top=10.0;final width=size.width-50,height=size.height-24;
    double xOf(int i)=>left+(rows.length<2?0:i*width/(rows.length-1));
    for(var i=0;i<3;i++){
      final y=top+i*height/2;
      canvas.drawLine(Offset(left,y),Offset(size.width-8,y),Paint()..color=grid);
      (TextPainter(text:TextSpan(text:(hi-i*span/2).toStringAsFixed(2),style:TextStyle(fontSize:10,color:label)),textDirection:TextDirection.ltr)..layout()).paint(canvas,Offset(0,y-6));
    }
    if(selected!=null&&selected!<rows.length)canvas.drawLine(Offset(xOf(selected!),top),Offset(xOf(selected!),top+height),Paint()..color=label);
    Offset? previous;
    for(var i=0;i<rows.length;i++){
      if(!ok(rows[i])){previous=null;continue;}
      final point=Offset(xOf(i),top+(hi-(rows[i]['valor'] as num))*height/span);
      final partial=rows[i]['calidad']=='parcial';
      if(!partial&&previous!=null)canvas.drawLine(previous,point,Paint()..color=line..strokeWidth=2.5);
      canvas.drawCircle(point,i==selected?6:3.5,Paint()..color=partial?Colors.orange:line..style=partial?PaintingStyle.stroke:PaintingStyle.fill..strokeWidth=1.5);
      previous=point;
    }
  }
  @override bool shouldRepaint(_ChartPainter old)=>old.rows!=rows||old.selected!=selected||old.line!=line;
}
