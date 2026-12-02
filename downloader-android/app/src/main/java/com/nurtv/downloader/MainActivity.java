package com.nurtv.downloader;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.KeyEvent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.widget.Button;
import android.widget.GridLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    // Set this to the deployed Cloudflare Worker URL before building the customer APK.
    private static final String API = "https://nur-tv-downloader.sverdlovivan87.workers.dev";
    private final StringBuilder pin = new StringBuilder();
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private LinearLayout root;
    private TextView dots, status;
    private String token = "";
    private int blue = Color.rgb(23,101,183);
    private int panel = Color.rgb(26,41,64);

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(9,13,24));
        getWindow().setNavigationBarColor(Color.rgb(9,13,24));
        showGate();
    }

    private TextView text(String value, int size, boolean bold) {
        TextView t = new TextView(this);
        t.setText(value); t.setTextSize(size); t.setTextColor(Color.WHITE);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        t.setGravity(Gravity.CENTER);
        return t;
    }
    private LinearLayout column() {
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER); l.setPadding(26,22,26,22); l.setBackgroundColor(Color.rgb(9,13,24));
        return l;
    }
    private Button button(String label, Runnable action) {
        Button b = new Button(this); b.setText(label); b.setTextSize(18);
        b.setTextColor(Color.WHITE); b.setAllCaps(false); b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(panel));
        b.setOnClickListener(v -> action.run());
        b.setFocusable(true); b.setFocusableInTouchMode(true);
        return b;
    }
    private void showGate() {
        root = column();
        root.addView(text("N U R - T V",15,true), new LinearLayout.LayoutParams(-1,54));
        root.addView(text("Загрузка",32,true), new LinearLayout.LayoutParams(-1,62));
        root.addView(text("Введите код доступа",18,false), new LinearLayout.LayoutParams(-1,42));
        dots = text("○  ○  ○  ○",28,true);
        root.addView(dots,new LinearLayout.LayoutParams(-1,60));
        GridLayout grid = new GridLayout(this); grid.setColumnCount(3);
        String[] keys={"1","2","3","4","5","6","7","8","9","СБРОС","0","←"};
        for(String key:keys) {
            Button b=button(key,()->{
                if(key.equals("СБРОС")) pin.setLength(0);
                else if(key.equals("←")) { if(pin.length()>0) pin.deleteCharAt(pin.length()-1); }
                else if(pin.length()<4) pin.append(key);
                refreshDots();
            });
            GridLayout.LayoutParams p=new GridLayout.LayoutParams();
            p.width=0; p.height=62; p.columnSpec=GridLayout.spec(GridLayout.UNDEFINED,1f);
            p.setMargins(5,5,5,5); grid.addView(b,p);
        }
        root.addView(grid,new LinearLayout.LayoutParams(-1,0,1f));
        status=text("",15,false); root.addView(status,new LinearLayout.LayoutParams(-1,42));
        Button enter=button("ВОЙТИ",this::login); enter.setBackgroundTintList(android.content.res.ColorStateList.valueOf(blue));
        root.addView(enter,new LinearLayout.LayoutParams(-1,60));
        setContentView(root);
        grid.getChildAt(0).requestFocus();
    }
    private void refreshDots() {
        StringBuilder s=new StringBuilder();
        for(int i=0;i<4;i++){ if(i>0)s.append("  "); s.append(i<pin.length()?"●":"○"); }
        dots.setText(s.toString());
    }
    private void login() {
        if(pin.length()!=4){status.setText("Введите 4 цифры");return;}
        final String code=pin.toString(); status.setText("Проверка…");
        io.execute(()->{
            try {
                HttpURLConnection c=(HttpURLConnection)new URL(API+"/api/login").openConnection();
                c.setRequestMethod("POST"); c.setConnectTimeout(15000); c.setReadTimeout(15000);
                c.setDoOutput(true); c.setRequestProperty("Content-Type","application/json");
                JSONObject body=new JSONObject(); body.put("code",code);
                try(OutputStream out=c.getOutputStream()){out.write(body.toString().getBytes(StandardCharsets.UTF_8));}
                int statusCode=c.getResponseCode();
                BufferedReader in=new BufferedReader(new InputStreamReader(statusCode<400?c.getInputStream():c.getErrorStream()));
                StringBuilder response=new StringBuilder(); String line; while((line=in.readLine())!=null)response.append(line);
                JSONObject result=new JSONObject(response.toString());
                if(statusCode>=400) throw new Exception(result.optString("error","Неверный код"));
                token=result.getString("token");
                runOnUiThread(this::showDownloads);
            } catch(Exception e) {
                runOnUiThread(()->{status.setText(e.getMessage()==null?"Ошибка соединения":e.getMessage());pin.setLength(0);refreshDots();});
            }
        });
    }
    private void showDownloads() {
        root=column();
        root.addView(text("N U R - T V",15,true),new LinearLayout.LayoutParams(-1,50));
        root.addView(text("Выберите файл",26,true),new LinearLayout.LayoutParams(-1,70));
        root.addView(text("Нажмите OK на пульте для загрузки",15,false),new LinearLayout.LayoutParams(-1,45));
        addDownload("TELEVIZO · APK","dTelevizo.apk");
        addDownload("НАСТРОЙКИ · BACKUP","zutelevizo.backup");
        addDownload("ПЛЕЙЛИСТ · M3U","playlist.m3u");
        root.addView(text("Samsung / LG не устанавливают Android APK. Для них используйте IPTV-приложение и ссылку на плейлист.",14,false),new LinearLayout.LayoutParams(-1,100));
        setContentView(root);
    }
    private void addDownload(String label,String file) {
        Button b=button(label,()->download(file)); b.setBackgroundTintList(android.content.res.ColorStateList.valueOf(blue));
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,64); p.setMargins(0,8,0,8); root.addView(b,p);
    }
    private void download(String name) {
        try {
            String url=API+"/api/file?name="+URLEncoder.encode(name,"UTF-8")+"&token="+URLEncoder.encode(token,"UTF-8");
            DownloadManager.Request req=new DownloadManager.Request(Uri.parse(url));
            req.setTitle(name); req.setDescription("Nur-TV"); req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setAllowedOverMetered(true); req.setAllowedOverRoaming(true);
            DownloadManager dm=(DownloadManager)getSystemService(Context.DOWNLOAD_SERVICE);
            dm.enqueue(req); Toast.makeText(this,"Загрузка началась",Toast.LENGTH_LONG).show();
        } catch(Exception e) { Toast.makeText(this,"Не удалось начать загрузку",Toast.LENGTH_LONG).show(); }
    }
    @Override public boolean onKeyDown(int keyCode, KeyEvent event) {
        if(token.isEmpty() && keyCode>=KeyEvent.KEYCODE_0 && keyCode<=KeyEvent.KEYCODE_9 && pin.length()<4) {
            pin.append((char)('0'+(keyCode-KeyEvent.KEYCODE_0))); refreshDots(); return true;
        }
        return super.onKeyDown(keyCode,event);
    }
}
