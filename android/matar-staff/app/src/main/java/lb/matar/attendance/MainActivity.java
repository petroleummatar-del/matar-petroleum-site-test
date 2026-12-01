package lb.matar.attendance;

import android.Manifest;
import android.app.Activity;
import android.app.Service;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.net.Uri;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONObject;
import java.net.URL;
import java.net.HttpURLConnection;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
 static final String API="https://zvxotwnwdkywttdjojpx.supabase.co/functions/v1/matar-attendance";
 static final String KEY="sb_publishable__-ImiWyhptaElvhhvon7MQ_vffPtuFV";
 static final String ORIGIN="https://qr.matarpetroleumlb.com";
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private TextView status;
 private EditText input;
 private Button start;
 private boolean busy=false;
 private String pending=null;
 static JSONObject post(JSONObject body) throws Exception {
  HttpURLConnection c=(HttpURLConnection)new URL(API).openConnection();
  try {
   c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setRequestMethod("POST"); c.setDoOutput(true);
   c.setRequestProperty("Content-Type","application/json"); c.setRequestProperty("apikey",KEY); c.setRequestProperty("Origin",ORIGIN);
   try(OutputStream o=c.getOutputStream()){o.write(body.toString().getBytes(StandardCharsets.UTF_8));}
   int s=c.getResponseCode();
   InputStream i=s<400?c.getInputStream():c.getErrorStream();
   if(i==null)throw new IllegalStateException("Server unreachable: "+s);
   ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[4096];int n;
   while((n=i.read(b))!=-1){out.write(b,0,n);if(out.size()>16000)throw new IllegalStateException("Response too large");}
   JSONObject result=new JSONObject(out.toString("UTF-8"));
   if(s>=400||!result.optBoolean("ok"))throw new IllegalStateException(result.optString("error","Server error"));
   return result;
  } finally {c.disconnect();}
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setPadding(30,55,30,40);l.setBackgroundColor(Color.rgb(7,23,49));
  TextView title=label("MATAR STAFF — حضور العمال",23);l.addView(title);
  l.addView(label("اضغط تسجيل الحضور، أكّد هويتك على صفحة مطر الرسمية، ثم افتح التطبيق بزر الربط المباشر. ما في داعي تنسخ الرمز.\n\nمتابعة الموقع خلال الدوام فقط مع إشعار واضح، وبتقدر توقفها بأي وقت.",16));
  Button attendance=new Button(this);attendance.setText("تسجيل الحضور بالبصمة / تسجيل الجهاز");l.addView(attendance);attendance.setOnClickListener(v->openAttendance());
  l.addView(label("الربط اليدوي (اختياري إذا لم يعمل الربط المباشر)",14));
  input=new EditText(this);input.setSingleLine(true);input.setTextColor(Color.WHITE);input.setHintTextColor(Color.LTGRAY);input.setHint("رمز الربط من صفحة العامل (40 خانة)");l.addView(input);
  start=new Button(this);start.setText("ربط التطبيق وبدء متابعة GPS");l.addView(start);start.setOnClickListener(v->pair());
  Button stop=new Button(this);stop.setText("إيقاف المتابعة / انتهاء الدوام");l.addView(stop);stop.setOnClickListener(v->{
   Intent x=new Intent(this,TrackingService.class).setAction(TrackingService.STOP);
   startService(x);status.setText("تم إرسال طلب إيقاف المتابعة.");
  });
  status=label("ما في متابعة موقع شغالة حالياً.",16);l.addView(status);
  l.addView(label("الرجاء السماح بالموقع الدقيق أثناء الاستخدام وبالإشعارات. انقطاع GPS مش دليل غياب. التطبيق ما بيخزّن بصمة الأصبع أو خطّ حركة العامل.",14));
  ScrollView scroll=new ScrollView(this);scroll.addView(l);setContentView(scroll);
  receiveHandoff(getIntent());
 }
 private void openAttendance(){
  Intent browser=new Intent(Intent.ACTION_VIEW,Uri.parse(ORIGIN+"/club/attendance/"));browser.setPackage("com.android.chrome");
  try{startActivity(browser);}catch(Exception ignored){browser.setPackage(null);try{startActivity(browser);}catch(Exception e){status.setText("ثبّت Chrome لفتح صفحة الحضور.");}}
 }
 @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);receiveHandoff(intent);}
 private void receiveHandoff(Intent intent){
  if(intent==null||!Intent.ACTION_VIEW.equals(intent.getAction()))return;
  Uri uri=intent.getData();if(uri==null||!"matarstaff".equals(uri.getScheme())||!"pair".equals(uri.getHost()))return;
  String code=intent.getStringExtra("code");intent.removeExtra("code");
  if(code==null||!code.matches("[0-9a-f]{40}")){status.setText("رمز الربط غير صالح. ارجع لصفحة الحضور واطلب ربطاً جديداً.");return;}
  if(busy)return;
  input.setText(code);status.setText("تم استلام رمز الربط من الصفحة. اضغط بدء متابعة GPS لتأكيد بداية المتابعة.");
 }
 private TextView label(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(Color.WHITE);t.setPadding(0,0,0,26);return t;}
 private void pair(){
  if(busy)return;
  String code=input.getText().toString().trim().toLowerCase();
  if(!code.matches("[0-9a-f]{40}")){status.setText("انسخ رمز الاقتران المؤقت من صفحة الحضور.");return;}
  pending=code;
  if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED || (Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)){
   if(Build.VERSION.SDK_INT>=33)requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.POST_NOTIFICATIONS},41);
   else requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},41);
   return;
  }
  connect();
 }
 @Override public void onRequestPermissionsResult(int requestCode,String[] p,int[] grants){
  super.onRequestPermissionsResult(requestCode,p,grants);
  if(requestCode==41){
   if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED && (Build.VERSION.SDK_INT<33||checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED))connect();
   else status.setText("اسمح بالموقع الدقيق والإشعارات حتى تتابع دوامك بوضوح.");
  }
 }
 private void connect(){
  if(busy||pending==null)return;
  busy=true;start.setEnabled(false);status.setText("عم نربط التطبيق بجلسة الحضور...");
  String code=pending;
  io.execute(()->{
   try{
    JSONObject result=post(new JSONObject().put("action","android-claim").put("code",code));
    String token=result.getString("tracking_token");
    String worker=result.optString("worker_name","العامل");
    runOnUiThread(()->{
     try{
      Intent i=new Intent(this,TrackingService.class).setAction(TrackingService.START).putExtra("token",token);
      startForegroundService(i);
      pending=null;input.setText("");
      status.setText("أهلاً "+worker+"! تابع إشعار MATAR أثناء الدوام.");
     }catch(Exception e){status.setText("تعذّر بدء خدمة الموقع. افتح إعدادات التطبيق وتأكد من السماح بالموقع أثناء الاستخدام.");}
     busy=false;start.setEnabled(true);
    });
   }catch(Exception e){runOnUiThread(()->{status.setText("الاقتران ما اكتمل: "+e.getMessage());busy=false;start.setEnabled(true);});}
  });
 }
 @Override public void onDestroy(){io.shutdown();super.onDestroy();}

 public static class TrackingService extends Service implements LocationListener {
  static final String START="lb.matar.attendance.START";
  static final String STOP="lb.matar.attendance.STOP";
  static final String CHANNEL="matar_attendance_active";
  private final ExecutorService requests=Executors.newSingleThreadExecutor();
  private final Handler main=new Handler(Looper.getMainLooper());
  private LocationManager gps;
  private String token;
  private long lastAt=0;
  private boolean active=false;
  @Override public void onCreate(){
   super.onCreate();gps=(LocationManager)getSystemService(LOCATION_SERVICE);
   ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(
    new NotificationChannel(CHANNEL,"MATAR — متابعة الموقع أثناء الدوام",NotificationManager.IMPORTANCE_LOW));
  }
  private Notification notification(String message){
   PendingIntent open=PendingIntent.getActivity(this,1,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   PendingIntent stop=PendingIntent.getService(this,2,new Intent(this,TrackingService.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
   return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_mylocation)
    .setContentTitle("MATAR — متابعة الموقع خلال الدوام").setContentText(message).setOnlyAlertOnce(true)
    .setOngoing(true).setContentIntent(open).addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"إيقاف المتابعة",stop).build()).build();
  }
  @Override public int onStartCommand(Intent intent,int flags,int startId){
   if(intent==null){stopSelf();return START_NOT_STICKY;}
   if(STOP.equals(intent.getAction())){finish(true);return START_NOT_STICKY;}
   if(!START.equals(intent.getAction())||intent.getStringExtra("token")==null||!intent.getStringExtra("token").matches("[0-9a-f]{64}")){stopSelf();return START_NOT_STICKY;}
   token=intent.getStringExtra("token");
   if(Build.VERSION.SDK_INT>=29)startForeground(42,notification("متابعة الموقع مفعّلة"),ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
   else startForeground(42,notification("متابعة الموقع مفعّلة"));
   if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){finish(false);return START_NOT_STICKY;}
   try{
    active=true;
    if(gps.isProviderEnabled(LocationManager.GPS_PROVIDER))gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,30000,0f,this,Looper.getMainLooper());
    if(gps.isProviderEnabled(LocationManager.NETWORK_PROVIDER))gps.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,30000,0f,this,Looper.getMainLooper());
    update("عم ننتظر أول قراءة GPS دقيقة");
   }catch(Exception e){finish(false);}
   return START_NOT_STICKY;
  }
  private void update(String msg){
   if(active)((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(42,notification(msg));
   getSharedPreferences("matar_attendance",MODE_PRIVATE).edit().putString("last",msg).apply();
  }
  @Override public void onLocationChanged(Location loc){
   if(!active||token==null||!loc.hasAccuracy()||loc.getAccuracy()>75)return;
   long age=(SystemClock.elapsedRealtimeNanos()-loc.getElapsedRealtimeNanos())/1000000;
   if(age>30000)return;
   long now=System.currentTimeMillis();if(now-lastAt<45000)return;lastAt=now;
   String t=token;double lat=loc.getLatitude(),lon=loc.getLongitude();float acc=loc.getAccuracy();
   requests.execute(()->{
    try{
     JSONObject coordinates=new JSONObject().put("latitude",lat).put("longitude",lon).put("accuracy",acc).put("timestamp",System.currentTimeMillis());
     JSONObject r=post(new JSONObject().put("action","live-heartbeat").put("tracking_token",t).put("location",coordinates));
     String state=r.optString("state","uncertain");
     update(state.equals("inside")?"🟢 داخل نطاق المحطة":state.equals("outside")?"🔴 خارج نطاق المحطة":"🟠 GPS غير حاسم");
    }catch(Exception e){
     if(e.getMessage()!=null&&e.getMessage().contains("monitoring_not_active"))main.post(()->finish(false));
     else update("انقطع تحديث GPS؛ راجع اتصال الإنترنت");
    }
   });
  }
  @Override public void onProviderDisabled(String provider){update("خدمة الموقع متوقفة");}
  private void finish(boolean inform){
   String t=token;active=false;token=null;
   try{gps.removeUpdates(this);}catch(Exception ignored){}
   if(inform&&t!=null)requests.execute(()->{try{post(new JSONObject().put("action","live-stop").put("tracking_token",t));}catch(Exception ignored){}});
   stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
  }
  @Override public IBinder onBind(Intent i){return null;}
  @Override public void onDestroy(){active=false;try{gps.removeUpdates(this);}catch(Exception ignored){}requests.shutdown();super.onDestroy();}
 }
}
