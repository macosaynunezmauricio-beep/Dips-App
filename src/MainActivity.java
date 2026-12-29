package mx.donaconchy.dips;

import android.app.*;
import android.content.*;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.print.PrintManager;
import android.speech.RecognizerIntent;
import org.json.JSONObject;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private static final int OPEN = 11, SAVE = 12, ORDER = 13, COMMAND = 14;
    private static final String ROOT = "https://appassets.androidplatform.net/";
    private WebView app, printable;
    private ValueCallback<Uri[]> picker;
    private byte[] pending;
    private boolean isBackup;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff601c31);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, wi) -> {
                Insets i = wi.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        app = new WebView(this);
        frame.addView(app);
        setContentView(frame);
        WebSettings s = app.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        app.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(ROOT)) {
                    String file = url.substring(ROOT.length());
                    if (file.matches("[A-Za-z0-9_-]+[.](html|js|css)")) {
                        String mime = file.endsWith(".html") ? "text/html" :
                            file.endsWith(".js") ? "application/javascript" : "text/css";
                        try {
                            return new WebResourceResponse(mime, "UTF-8", getAssets().open(file));
                        } catch (IOException ignored) { }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme()) &&
                    uri.getHost()!=null && !uri.toString().startsWith(ROOT)) openLink(uri);
                return true;
            }
        });
        app.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String accept = java.util.Arrays.toString(params.getAcceptTypes());
                i.setType(accept.contains("image") ? "image/*" : "*/*");
                try { startActivityForResult(i, OPEN); }
                catch (ActivityNotFoundException ex) {
                    picker=null; cb.onReceiveValue(null); notice("No se encontró un selector de archivos");
                }
                return true;
            }
        });
        app.addJavascriptInterface(new Device(), "DipsAndroid");
        app.loadUrl(ROOT + "index.html");
    }

    private void openLink(Uri uri) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (RuntimeException ex) { notice("No se pudo abrir el enlace. Revisa las aplicaciones instaladas."); }
    }
    private void notice(String msg) { Toast.makeText(this, msg, Toast.LENGTH_LONG).show(); }

    private final class Device {
        @JavascriptInterface public void dictate(boolean command) {
            runOnUiThread(() -> {
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-MX")
                    .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                    .putExtra(RecognizerIntent.EXTRA_PROMPT, command ? "Dicta tu comando" : "Dicta el pedido");
                try { startActivityForResult(i, command ? COMMAND : ORDER); }
                catch (RuntimeException e) { notice("Dictado no disponible. Usa el micrófono del teclado."); }
            });
        }
        @JavascriptInterface public void save(String name, String data) {
            if (data == null || data.length() > 16000000 || name == null ||
                !name.matches("[a-zA-Z0-9_-]{1,120}[.](json|csv|png)")) {
                runOnUiThread(() -> notice("Archivo demasiado grande o nombre inválido"));
                return;
            }
            boolean png = name.endsWith(".png");
            final byte[] bytes;
            try { bytes = png ? Base64.decode(data, Base64.DEFAULT) : data.getBytes(StandardCharsets.UTF_8); }
            catch (IllegalArgumentException e) { runOnUiThread(() -> notice("Imagen no válida")); return; }
            runOnUiThread(() -> {
                if (pending != null) { notice("Termina de guardar el archivo anterior"); return; }
                isBackup = name.endsWith(".json");
                pending = bytes;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(png ? "image/png" : isBackup ? "application/json" : "text/csv")
                    .putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); }
                catch (RuntimeException ex) { pending=null; notice("No se pudo abrir el selector"); }
            });
        }
        @JavascriptInterface public void printPage(String html) {
            runOnUiThread(() -> {
                if (html == null || html.isEmpty()) { printView(app); return; }
                if (printable != null) printable.destroy();
                printable = new WebView(MainActivity.this);
                printable.getSettings().setAllowFileAccess(false);
                printable.getSettings().setAllowContentAccess(false);
                printable.getSettings().setBlockNetworkLoads(true);
                printable.setWebViewClient(new WebViewClient(){
                    @Override public void onPageFinished(WebView v, String u) { printView(v); }
                });
                printable.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            });
        }
    }
    private void printView(WebView view) {
        PrintManager pm = (PrintManager)getSystemService(PRINT_SERVICE);
        String title = "Dips Doña Conchy";
        if (pm != null) pm.print(title, view.createPrintDocumentAdapter(title), null);
        else notice("Impresión no disponible");
    }
    @Override protected void onActivityResult(int req, int result, Intent data) {
        super.onActivityResult(req,result,data);
        if (req==ORDER || req==COMMAND) {
            if (result==RESULT_OK && data!=null) {
                java.util.ArrayList<String> words = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (words!=null && !words.isEmpty()) app.evaluateJavascript(
                    "window.dipsSpeech(" + JSONObject.quote(words.get(0)) + "," + (req==COMMAND) + ")",null);
            }
            return;
        }
        Uri uri = result==RESULT_OK && data!=null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (req==OPEN && picker!=null) {
            picker.onReceiveValue(uri==null ? null : new Uri[]{uri});
            picker=null;
        } else if (req==SAVE) {
            final byte[] bytes = pending;
            pending=null;
            if (uri==null || bytes==null) { notice("No se guardó el archivo"); return; }
            final Uri dest=uri;
            final boolean backup=isBackup;
            new Thread(() -> {
                try {
                    try (OutputStream out = getContentResolver().openOutputStream(dest,"wt")) {
                        if (out==null) throw new IOException();
                        out.write(bytes);
                    }
                    runOnUiThread(() -> {
                        if (isDestroyed()) return;
                        if (backup) app.evaluateJavascript("window.backupCompleted()",null);
                        notice("Archivo guardado");
                    });
                } catch (Exception ex) { runOnUiThread(() -> notice("No se pudo guardar. Revisa el espacio disponible.")); }
            }).start();
        }
    }
    @Override public void onBackPressed() {
        app.evaluateJavascript("Boolean(window.dipsBack && window.dipsBack())",
            result -> { if (!"true".equals(result)) moveTaskToBack(true); });
    }
    @Override protected void onDestroy() {
        if (picker!=null) picker.onReceiveValue(null);
        if (printable!=null) printable.destroy();
        app.destroy();
        super.onDestroy();
    }
}
