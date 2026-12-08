import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:gestion_sedimentos/data.dart';

void main(){
  final fixture=jsonDecode(File('assets/amani.json').readAsStringSync()) as Map<String,dynamic>;
  Map<String,dynamic> row(String id)=>(Map<String,dynamic>.from((fixture['observations'] as List).first as Map)..['embalse']=id);
  http.Response json(Object value,{int status=200})=>http.Response(jsonEncode(value),status,headers:{'content-type':'application/json; charset=utf-8'});
  test('native login authorizes membership and sends bearer only on private requests',()async{
    final seen=<http.Request>[];
    final api=ApiClient(baseUrl:'https://fixture.example.invalid',client:MockClient((r)async{
      seen.add(r);
      if(r.url.path.endsWith('/login'))return json({'access_token':'synthetic.token','expires_in':3600});
      if(r.url.path.endsWith('/session')){expect(r.headers['Authorization'],'Bearer synthetic.token');return json({'user':{'email':'fixture@example.invalid','role':'consulta','can_export':false,'reservoirs':['test_second']}});}
      if(r.url.path.startsWith('/api/public/')){expect(r.headers.containsKey('Authorization'),false);return json({'items':[{'id':'amani','name':'Amaní','region':'Caldas'}]});}
      return json({'items':[{'id':'test_second','name':'Embalse B','region':'Solo prueba','manifest_url':'/reservoirs/test_second/manifest.json'}]});
    }));
    await api.login('fixture@example.invalid','synthetic password');
    expect(api.signedIn,true);expect((await api.catalog(private:true)).single.id,'test_second');
    expect((await api.catalog(private:false)).single.id,'amani');
    expect(seen.last.headers.containsKey('Authorization'),false);
    await expectLater(api.exportCsv('test_second','area_agua'),throwsA(isA<ApiException>().having((e)=>e.status,'status',403)));
    api.logout();expect(api.user,null);
    await expectLater(api.catalog(private:true),throwsA(isA<ApiException>().having((e)=>e.status,'status',401)));
    api.dispose();
  });
  test('safe resource origins reject token exfiltration, traversal, fragments and userinfo',(){
    final api=ApiClient(baseUrl:'https://fixture.example.invalid');
    for(final path in ['https://other.invalid/image.jpg','//other.invalid/image.jpg','/j2-data/../secret','/a%2fb','/image.jpg#token','https://user@fixture.example.invalid/x']){
      expect(()=>api.safeUri(path),throwsFormatException,reason:path);
    }
    expect(api.safeUri('image.jpg',relativeTo:api.safeUri('/reservoirs/test_second/manifest.json')).path,'/reservoirs/test_second/image.jpg');api.dispose();
  });
  test('private selected reservoir controls all series and rejects an alien manifest',()async{
    var wrong=false;final queried=<String>[];
    final api=ApiClient(baseUrl:'https://fixture.example.invalid',client:MockClient((r)async{
      if(r.url.path.endsWith('/login'))return json({'access_token':'synthetic.token'});
      if(r.url.path.endsWith('/session'))return json({'user':{'reservoirs':['test_second'],'can_export':true}});
      if(r.url.path.endsWith('manifest.json'))return json({'reservoir':{'id':wrong?'amani':'test_second','name':'Embalse B','region':'Prueba'},'image':{'url':'rgb.jpg','bounds':fixture['image']['bounds'],'acquired_at':'2021-08-06T12:00:00Z','source':'Fixture'},'boundary':{'url':'boundary.geojson'}});
      if(r.url.path.endsWith('/series')){queried.add(r.url.queryParameters['embalse']!);return json({'items':[...((fixture['observations'] as List).where((v)=>v['variable']==r.url.queryParameters['variable']).map((v)=>{...v as Map,'embalse':'test_second'}))]});}
      if(r.url.path.endsWith('boundary.geojson'))return http.Response(File('assets/amani_boundary.geojson').readAsStringSync(),200,headers:{'content-type':'application/json'});
      if(r.url.path.endsWith('rgb.jpg'))return http.Response.bytes(File('assets/demo_rgb.jpg').readAsBytesSync(),200,headers:{'content-type':'image/jpeg'});
      return json({'error':'No fixture'},status:404);
    }));
    final reservoir=Reservoir.fromJson({'id':'test_second','name':'Embalse B','region':'Prueba','manifest_url':'/reservoirs/test_second/manifest.json'});
    await api.login('fixture@example.invalid','synthetic');final data=await api.package(reservoir,private:true);
    expect(data.reservoir.id,'test_second');expect(queried.length,5);expect(queried.every((v)=>v=='test_second'),true);expect(data.imageBytes,isNotEmpty);
    wrong=true;await expectLater(api.package(reservoir,private:true),throwsFormatException);api.dispose();
  });
  test('expired access removes session and native redirects are never followed',()async{
    final api=ApiClient(baseUrl:'https://fixture.example.invalid',client:MockClient((r)async{
      expect(r.followRedirects,false);
      if(r.url.path.endsWith('/login'))return json({'access_token':'synthetic.token'});
      if(r.url.path.endsWith('/session'))return json({'user':{'reservoirs':['amani']}});
      return json({'error':'Sesión vencida.'},status:401);
    }));
    await api.login('fixture@example.invalid','synthetic');await expectLater(api.catalog(private:true),throwsA(isA<ApiException>()));expect(api.signedIn,false);api.dispose();
  });
  test('logout while a private response is pending discards the response',()async{
    final response=Completer<http.Response>();
    final api=ApiClient(baseUrl:'https://fixture.example.invalid',client:MockClient((r)async{
      if(r.url.path.endsWith('/login'))return json({'access_token':'synthetic.token'});
      if(r.url.path.endsWith('/session'))return json({'user':{'reservoirs':['amani']}});
      return response.future;
    }));
    await api.login('fixture@example.invalid','synthetic');final future=api.catalog(private:true);
    api.logout();response.complete(json({'items':[{'id':'amani','name':'Amaní','region':'Caldas'}]}));
    await expectLater(future,throwsA(isA<ApiException>()));api.dispose();
  });
  test('geometry adapter supports holes and multipolygons without inventing shapes',(){
    final ring=[[0,0],[1,0],[1,1],[0,0]],hole=[[.2,.2],[.3,.2],[.3,.3],[.2,.2]];
    final parsed=parseBoundary({'type':'FeatureCollection','features':[{'geometry':{'type':'MultiPolygon','coordinates':[[ring,hole],[ring]]}}]});
    expect(parsed.length,2);expect(parsed.first.holes.length,1);
    expect(()=>parseBoundary({'features':[{'geometry':{'type':'Polygon','coordinates':[[[0,0],[1,0],[1,1]]]}}]}),throwsFormatException);
    expect(()=>DemoPackage({...fixture,'observations':[row('other')]}),throwsFormatException);
  });
  test('scientific monthly products never borrow a demo image or polygon when none was delivered',()async{
    final seen=<String>[];var foreign=false;
    const id='00000000-0000-0000-0000-000000000002';
    final reservoir=Reservoir.fromJson({'id':'amani','name':'Amaní','region':'Caldas'});
    final delivery=MonthlyDelivery.fromJson({'id':id,'periodo':'2021-08-01','version':'fixture-1','tipo_dato':'demo'});
    final api=ApiClient(baseUrl:'https://fixture.example.invalid',client:MockClient((r)async{
      seen.add(r.url.path);
      if(r.url.path.endsWith('/login'))return json({'access_token':'synthetic.token'});
      if(r.url.path.endsWith('/session'))return json({'user':{'reservoirs':['amani'],'can_export':true}});
      expect(r.headers['Authorization'],'Bearer synthetic.token');
      if(r.url.path.endsWith('/entregas'))return json({'items':[{'id':id,'periodo':'2021-08-01','version':'fixture-1','tipo_dato':'demo'}]});
      if(r.url.path.endsWith('/paquete'))return json({'id':id,'reservoir':fixture['reservoir'],'periodo':'2021-08-01','version':'demo-1.0','source':'Pruebas sintéticas','products':foreign?[{'key':'rgb_vista','producto':'rgb','calidad':'valido','bounds':fixture['image']['bounds'],'url':'https://outside.invalid/rgb.png'}]:[],'boundary':null,'observations':fixture['observations']});
      if(r.url.path.endsWith('/series'))return json({'items':fixture['observations']});
      if(r.url.path.endsWith('/exportar'))return http.Response('embalse,fecha\namani,2021-08-01',200,headers:{'content-type':'text/csv'});
      return json({'error':'Unexpected fixture request'},status:404);
    }));
    await api.login('fixture@example.invalid','synthetic');
    expect((await api.scientificDeliveries(reservoir)).single.period,'2021-08-01');
    final package=await api.scientificPackage(reservoir,delivery);
    expect(package.processing,true);expect(package.bounds,isEmpty);expect(package.hasImage,false);expect(package.json['boundary'],null);expect(package.imageBytes,null);expect(seen.any((p)=>p.contains('/muestra/')||p.endsWith('.jpg')),false);
    await api.exportCsv('amani','area_agua',scientific:true);expect(seen.last,'/api/v1/procesamiento/exportar');
    foreign=true;await expectLater(api.scientificPackage(reservoir,delivery),throwsFormatException);expect(seen.any((p)=>p.contains('outside')),false);
    api.dispose();
  });

}
