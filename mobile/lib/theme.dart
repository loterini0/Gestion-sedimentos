import 'dart:ui' show FontFeature;
import 'package:flutter/material.dart';
const forest=Color(0xff1b4332),graphite=Color(0xff0f172a),slate=Color(0xff475569);
const mono=TextStyle(fontFamily:'IBM Plex Mono',fontFeatures:[FontFeature.tabularFigures()]);
ThemeData scientificTheme(Brightness brightness,{bool highContrast=false}) {
  final dark=brightness==Brightness.dark;
  final scheme=ColorScheme.fromSeed(seedColor:forest,brightness:brightness).copyWith(
    primary:dark?const Color(0xffb0cfbc):forest,onPrimary:dark?graphite:Colors.white,
    surface:dark?const Color(0xff151f26):Colors.white,
    onSurface:dark?const Color(0xfff1f5f9):graphite,
    onSurfaceVariant:dark?const Color(0xffc0ccd5):slate,
    outline:highContrast?(dark?Colors.white:graphite):(dark?const Color(0xff7e919e):const Color(0xff64748b)),
    outlineVariant:dark?const Color(0xff354651):const Color(0xffe2e8f0));
  return ThemeData(useMaterial3:true,brightness:brightness,colorScheme:scheme,fontFamily:'IBM Plex Sans',
    scaffoldBackgroundColor:dark?const Color(0xff0f171e):const Color(0xfffafafa),
    appBarTheme:AppBarTheme(backgroundColor:scheme.surface,foregroundColor:scheme.onSurface,elevation:0,scrolledUnderElevation:0),
    cardTheme:CardThemeData(elevation:0,margin:EdgeInsets.zero,shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(4),side:BorderSide(color:scheme.outlineVariant)),color:scheme.surface),
    dividerTheme:DividerThemeData(color:scheme.outlineVariant,space:1),
    inputDecorationTheme:InputDecorationTheme(isDense:true,border:OutlineInputBorder(borderRadius:BorderRadius.circular(4))),
    filledButtonTheme:FilledButtonThemeData(style:FilledButton.styleFrom(minimumSize:const Size(44,48),shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(4)))),
    outlinedButtonTheme:OutlinedButtonThemeData(style:OutlinedButton.styleFrom(minimumSize:const Size(44,48),shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(4)))),
    navigationBarTheme:NavigationBarThemeData(backgroundColor:scheme.surface,indicatorColor:scheme.primary.withValues(alpha:.1),labelTextStyle:WidgetStateProperty.all(const TextStyle(fontSize:12))));
}
String month(String date) {
  const months=['ene','feb','mar','abr','may','jun','jul','ago','sept','oct','nov','dic'];
  return date.isEmpty?'Sin fecha':'${months[int.parse(date.substring(5,7))-1]} de ${date.substring(0,4)}';
}
String valueLabel(double? value)=>value==null?'Sin dato válido':value.toStringAsFixed(3).replaceFirst(RegExp(r'0+$'),'').replaceFirst(RegExp(r'\.$'),'').replaceAll('.',',');
class TechnicalNote extends StatelessWidget {
  final String text;const TechnicalNote(this.text,{super.key});
  @override Widget build(BuildContext context){final dark=Theme.of(context).brightness==Brightness.dark;
    return Container(width:double.infinity,padding:const EdgeInsets.all(12),decoration:BoxDecoration(color:dark?const Color(0xff302919):const Color(0xfffffbeb),border:const Border(left:BorderSide(color:Color(0xffb45309),width:3))),child:Text(text,style:TextStyle(fontSize:13,height:1.6,color:dark?const Color(0xffffd8a8):const Color(0xff78350f))));}
}
