package com.lscattendance.mobile;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String HOST = "markyyy-lolz.github.io";
    private static final String PATH = "/bulsu-lhs-ams-lhsweek/";
    private static final String BASE = "https://" + HOST + PATH;
    private static final int CAMERA = 41, PICK_FILE = 42;
    private WebView web;
    private LinearLayout root, toolbar;
    private ProgressBar progress;
    private TextView status;
    private FrameLayout frame;
    private PermissionRequest pendingCamera;
    private ValueCallback<Uri[]> pendingFiles;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback fullscreenCallback;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, Math.max(i.bottom, ime.bottom));
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        toolbar = new LinearLayout(this);
        toolbar.setGravity(android.view.Gravity.CENTER_VERTICAL);
        toolbar.setPadding(dp(16), dp(4), dp(8), dp(4));
        toolbar.setBackgroundColor(Color.rgb(25,58,104));
        TextView title = new TextView(this);
        title.setText("LSC Attendance");
        title.setTextSize(19);
        title.setTypeface(null, android.graphics.Typeface.BOLD);
        title.setTextColor(Color.WHITE);
        toolbar.addView(title, new LinearLayout.LayoutParams(0, dp(48), 1));
        title.setGravity(android.view.Gravity.CENTER_VERTICAL);
        Button menu = new Button(this);
        menu.setText("Menu");
        menu.setContentDescription("Attendance app menu");
        menu.setOnClickListener(v -> showMenu(v));
        toolbar.addView(menu, new LinearLayout.LayoutParams(dp(88), dp(48)));
        root.addView(toolbar);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        root.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));
        status = new TextView(this);
        status.setTextColor(Color.rgb(153,35,35));
        status.setPadding(dp(12), dp(8), dp(12), dp(8));
        status.setVisibility(View.GONE);
        root.addView(status);
        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1,-1));
        root.addView(frame, new LinearLayout.LayoutParams(-1,0,1));
        setContentView(root);
        root.requestApplyInsets();

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setSafeBrowsingEnabled(true);
        settings.setUserAgentString(settings.getUserAgentString() + " LSCAttendanceAndroid/1.0");
        android.webkit.CookieManager.getInstance().setAcceptCookie(true);
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        WebView.setWebContentsDebuggingEnabled(false);

        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                Uri uri = request.getUrl();
                if (trustedPage(uri)) return false;
                denyPendingCamera();
                if ("https".equalsIgnoreCase(uri.getScheme())) openBrowser(uri);
                return true;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon) {
                denyPendingCamera();
                status.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError error) {
                if (request.isForMainFrame()) showError("Page could not load. Check your internet connection, then choose Reload in Menu.");
            }
            @Override public void onReceivedHttpError(WebView view,WebResourceRequest request,android.webkit.WebResourceResponse response) {
                if (request.isForMainFrame()) showError("Website returned HTTP " + response.getStatusCode() + ". Try Reload in Menu.");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view,int percent) {
                progress.setProgress(percent);
                progress.setVisibility(percent >= 100 ? View.GONE : View.VISIBLE);
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> {
                    if (!trustedOrigin(request.getOrigin()) || !trustedPage(Uri.parse(web.getUrl()==null?"":web.getUrl())) || isFinishing()) {
                        request.deny(); return;
                    }
                    boolean video=false;
                    for (String resource : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) video=true;
                    }
                    if (!video) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return;
                    }
                    if (pendingCamera!=null) { request.deny(); return; }
                    pendingCamera=request;
                    requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA);
                });
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                runOnUiThread(() -> { if (pendingCamera==request) pendingCamera=null; });
            }
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params) {
                if (pendingFiles!=null) pendingFiles.onReceiveValue(null);
                pendingFiles=null;
                if (!trustedPage(Uri.parse(view.getUrl()==null?"":view.getUrl()))) { callback.onReceiveValue(null); return true; }
                pendingFiles=callback;
                try { startActivityForResult(params.createIntent(),PICK_FILE); }
                catch (ActivityNotFoundException e) { pendingFiles=null;callback.onReceiveValue(null); }
                return true;
            }
            @Override public void onShowCustomView(View view,CustomViewCallback callback) {
                if (fullscreen!=null) { callback.onCustomViewHidden(); return; }
                fullscreen=view; fullscreenCallback=callback;
                toolbar.setVisibility(View.GONE);web.setVisibility(View.GONE);
                frame.addView(view,new FrameLayout.LayoutParams(-1,-1));
                getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
            @Override public void onHideCustomView() { closeFullscreen(); }
        });
        web.setDownloadListener((url,ua,disposition,mime,length) ->
            new AlertDialog.Builder(this).setTitle("Export file")
                .setMessage("For reports and downloads, open the website in your browser and sign in there. The in-app session is separate.")
                .setPositiveButton("Open website",(d,w)->openBrowser(Uri.parse(BASE+"login.html")))
                .setNegativeButton("Cancel",null).show());
        if (saved==null || web.restoreState(saved)==null) web.loadUrl(BASE+"login.html");
    }

    private int dp(int value) { return Math.round(value*getResources().getDisplayMetrics().density); }
    private boolean trustedOrigin(Uri uri) {
        return uri!=null && "https".equalsIgnoreCase(uri.getScheme()) && HOST.equalsIgnoreCase(uri.getHost())
            && uri.getUserInfo()==null && (uri.getPort()==-1 || uri.getPort()==443);
    }
    private boolean trustedPage(Uri uri) {
        return trustedOrigin(uri) && uri.getPath()!=null && uri.getPath().startsWith(PATH)
            && !uri.getPath().contains("/../");
    }
    private void denyPendingCamera() {
        PermissionRequest old=pendingCamera; pendingCamera=null;
        if (old!=null) old.deny();
    }
    private void showError(String message) { status.setText(message);status.setVisibility(View.VISIBLE); }
    private void openBrowser(Uri uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this,"No browser available",Toast.LENGTH_SHORT).show(); }
    }
    private void showMenu(View anchor) {
        PopupMenu popup=new PopupMenu(this,anchor);
        popup.getMenu().add(0,1,0,"Attendance terminal");
        popup.getMenu().add(0,2,1,"Login / dashboard");
        popup.getMenu().add(0,3,2,"Reload");
        popup.getMenu().add(0,4,3,"Open website in browser");
        popup.getMenu().add(0,5,4,"Camera permissions");
        popup.setOnMenuItemClickListener(item -> {
            switch(item.getItemId()) {
                case 1: web.loadUrl(BASE+"student.html"); return true;
                case 2: web.loadUrl(BASE+"login.html"); return true;
                case 3: web.reload(); return true;
                case 4: openBrowser(Uri.parse(BASE+"login.html")); return true;
                case 5: startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()))); return true;
                default: return false;
            }
        });
        popup.show();
    }
    private void closeFullscreen() {
        if (fullscreen==null) return;
        frame.removeView(fullscreen);fullscreen=null;
        web.setVisibility(View.VISIBLE);toolbar.setVisibility(View.VISIBLE);
        getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (fullscreenCallback!=null) fullscreenCallback.onCustomViewHidden();
        fullscreenCallback=null;
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] results) {
        super.onRequestPermissionsResult(requestCode,permissions,results);
        if (requestCode==CAMERA) {
            PermissionRequest request=pendingCamera;pendingCamera=null;
            if (request==null) return;
            if (results.length>0 && results[0]==PackageManager.PERMISSION_GRANTED && trustedOrigin(request.getOrigin())
                && trustedPage(Uri.parse(web.getUrl()==null?"":web.getUrl()))) request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else { request.deny(); Toast.makeText(this,"Camera permission denied. Use manual entry or enable Camera in settings.",Toast.LENGTH_LONG).show(); }
        }
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data) {
        super.onActivityResult(requestCode,resultCode,data);
        if (requestCode==PICK_FILE && pendingFiles!=null) {
            ValueCallback<Uri[]> callback=pendingFiles;pendingFiles=null;
            callback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode,data));
        }
    }
    @Override protected void onSaveInstanceState(Bundle out) { web.saveState(out);super.onSaveInstanceState(out); }
    @Override protected void onPause() { web.onPause();super.onPause(); }
    @Override protected void onResume() { super.onResume();if(web!=null)web.onResume(); }
    @Override public void onBackPressed() {
        if (fullscreen!=null) closeFullscreen();
        else if (web.canGoBack()) web.goBack();
        else new AlertDialog.Builder(this).setTitle("Close attendance app?")
            .setMessage("Closing the app does not record Time OUT. Use Sign Out with Time OUT in the attendance terminal.")
            .setPositiveButton("Close",(d,w)->finish()).setNegativeButton("Stay",null).show();
    }
    @Override protected void onDestroy() {
        denyPendingCamera();
        if (pendingFiles!=null) { pendingFiles.onReceiveValue(null);pendingFiles=null; }
        closeFullscreen();
        if(web!=null) {
            ((ViewGroup)web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}
