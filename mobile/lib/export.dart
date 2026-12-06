import 'package:flutter/services.dart';
class CsvSaver {
  static const channel=MethodChannel('co.edu.unal.sedimentos/export');
  static Future<bool> save(String name,String csv)async=>await channel.invokeMethod<bool>('saveCsv',{'name':name,'csv':csv})??false;
}
