package br.com.tetagov;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.Manifest;
import android.content.pm.PackageManager;
import android.provider.Settings;
import org.json.JSONArray;
import java.util.LinkedHashSet;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.graphics.Color;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private final ExecutorService io = Executors.newFixedThreadPool(3);
    private static final int MAX_BYTES = 4 * 1024 * 1024;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(239,244,243));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return true; }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(fileCallback!=null) fileCallback.onReceiveValue(null);
                fileCallback=callback;
                try { startActivityForResult(params.createIntent(),99); return true; }
                catch(Exception e){fileCallback.onReceiveValue(null);fileCallback=null;return false;}
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);
        NotificationEngine.channel(this);
        web.loadUrl("file:///android_asset/index.html");
    }

    static URL httpsUrl(String raw) throws Exception {
        URI uri = new URI(raw);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost()==null || uri.getUserInfo()!=null)
            throw new IllegalArgumentException("Somente links HTTPS válidos.");
        return uri.toURL();
    }

    static String request(String raw) throws Exception {
        URL url = httpsUrl(raw);
        for (int redirects=0; redirects<4; redirects++) {
            HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
            try {
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(12000);
                connection.setReadTimeout(18000);
                connection.setRequestProperty("Accept", "application/json");
                connection.setRequestProperty("User-Agent", "TetaGov/0.1");
                int code = connection.getResponseCode();
                if (code>=300 && code<400) {
                    String next=connection.getHeaderField("Location");
                    if(next==null) throw new IOException("Redirecionamento inválido.");
                    url=httpsUrl(new URL(url,next).toString()); continue;
                }
                if(code!=200) throw new IOException("HTTP "+code);
                try(InputStream in=connection.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
                    byte[] buf=new byte[8192]; int n;
                    while((n=in.read(buf))!=-1){if(out.size()+n>MAX_BYTES)throw new IOException("Resposta muito grande.");out.write(buf,0,n);}
                    return new String(out.toByteArray(), StandardCharsets.UTF_8);
                }
            } finally { connection.disconnect(); }
        }
        throw new IOException("Muitos redirecionamentos.");
    }

    private void reply(String id, boolean ok, String value) {
        runOnUiThread(() -> {
            if(web!=null) web.evaluateJavascript("window.nativeResponse("+JSONObject.quote(id)+","+ok+","+JSONObject.quote(value)+");", null);
        });
    }
    private void message(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_SHORT).show());}

    private final class Bridge {
        @JavascriptInterface public void fetch(String id,String url) {
            io.execute(()->{try{reply(id,true,request(url));}catch(Exception e){reply(id,false,e.getMessage()!=null?e.getMessage():"Falha de conexão");}});
        }
        @JavascriptInterface public void configureNotifications(boolean enabled,int hours,String url,boolean explicit) {
            runOnUiThread(()->{
                NotificationEngine.configure(MainActivity.this, enabled, hours, url);
                if(enabled && Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) {
                    boolean asked=NotificationEngine.prefs(MainActivity.this).getBoolean("permissionAsked",false);
                    if(explicit||!asked){
                        NotificationEngine.prefs(MainActivity.this).edit().putBoolean("permissionAsked",true).apply();
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},170);
                    }
                }
            });
        }
        @JavascriptInterface public String notificationStatus(){return NotificationEngine.status(MainActivity.this);}
        @JavascriptInterface public void recordPublicFeed(String url,String raw){
            try{
                JSONArray list=new JSONArray(raw);
                LinkedHashSet<String> ids=new LinkedHashSet<>();
                for(int i=0;i<list.length()&&i<6000;i++){String id=list.optString(i,"");if(!id.isEmpty())ids.add(id);}
                NotificationEngine.observe(MainActivity.this,url,ids);
            }catch(Exception ignored){}
        }
        @JavascriptInterface public void openNotificationSettings(){
            runOnUiThread(()->{
                Intent intent;
                if(Build.VERSION.SDK_INT>=26)intent=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName());
                else intent=new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()));
                try{startActivity(intent);}catch(Exception e){message("Abra as configurações de notificações do Android.");}
            });
        }
        @JavascriptInterface public void openUrl(String raw) {
            try { URL url=httpsUrl(raw); runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url.toString())));}catch(Exception e){message("Não há navegador disponível.");}}); }
            catch(Exception e){message("Link inválido.");}
        }
        @JavascriptInterface public void share(String text) {
            runOnUiThread(()->{Intent send=new Intent(Intent.ACTION_SEND);send.setType("text/plain");send.putExtra(Intent.EXTRA_TEXT,text);startActivity(Intent.createChooser(send,"Compartilhar oportunidade"));});
        }
    }

    @Override protected void onResume(){super.onResume();NotificationEngine.schedule(this); if(web!=null)web.evaluateJavascript("window.notificationPermissionsChanged?.()",null);}
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==170){NotificationEngine.schedule(this);if(web!=null)web.evaluateJavascript("window.notificationPermissionsChanged?.()",null);}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==99&&fileCallback!=null){fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));fileCallback=null;}
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("Boolean(window.appBack && window.appBack())", result->{if(!"true".equals(result))super.onBackPressed();});
    }
    @Override protected void onDestroy(){io.shutdownNow();if(web!=null){web.removeJavascriptInterface("AndroidBridge");web.destroy();web=null;}super.onDestroy();}
}
