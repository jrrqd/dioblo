package xyz.nxtdev.radr.dioblo;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

public final class GameActivity extends Activity {
    private FrameLayout stage;
    private WebView game;
    private MediaInstaller installer;
    private MediaPack pack;
    private boolean resumed;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        stage = new FrameLayout(this);
        setContentView(stage);
        if (Build.VERSION.SDK_INT >= 28) {
            stage.setOnApplyWindowInsetsListener((view, insets) -> {
                DisplayCutout cutout = insets.getDisplayCutout();
                int ime = Build.VERSION.SDK_INT >= 30 ?
                        insets.getInsets(WindowInsets.Type.ime()).bottom : 0;
                view.setPadding(cutout == null ? 0 : cutout.getSafeInsetLeft(),
                        cutout == null ? 0 : cutout.getSafeInsetTop(),
                        cutout == null ? 0 : cutout.getSafeInsetRight(),
                        Math.max(ime, cutout == null ? 0 : cutout.getSafeInsetBottom()));
                return insets;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        }
        installer = new MediaInstaller(this, stage, ready -> {
            pack = ready;
            installer = null;
            openGame();
        });
    }

    @Override protected void onStart() {
        super.onStart();
        if (installer != null) installer.start();
    }

    @Override protected void onStop() {
        if (installer != null) installer.stop();
        super.onStop();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openGame() {
        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        game = new WebView(this);
        game.setBackgroundColor(0xff0b080a);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setKeepScreenOn(true);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        CookieManager.getInstance().setAcceptCookie(false);
        game.setWebViewClient(new GameClient(getAssets(), pack, () -> {
            discardGame();
            if (!isFinishing() && !isDestroyed()) openGame();
        }));
        if (!resumed) game.setVisibility(View.INVISIBLE);
        stage.addView(game);
        // Ignore Intent data. The only entry point is the packaged document.
        AnalyticsBridge.attach(game);
        game.loadUrl(GameContent.HOME);
    }

    private void immersive() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController bars = window.getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
                    View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    private void gameBack() {
        if (game == null) { moveTaskToBack(true); return; }
        game.evaluateJavascript("window.diobloBack && window.diobloBack()", result -> {
            if (resumed && !"true".equals(result)) moveTaskToBack(true);
        });
    }

    @Override public void onBackPressed() { gameBack(); }

    @Override protected void onResume() {
        super.onResume();
        AnalyticsBridge.resume(this);
        resumed = true;
        if (game != null) {
            game.setVisibility(View.VISIBLE);
            game.onResume();
        }
        immersive();
    }

    @Override protected void onPause() {
        resumed = false;
        if (game != null) {
            game.evaluateJavascript("window.diobloBackground && window.diobloBackground()", null);
            // Visibility also drives the game's audio, game clock and input hooks.
            game.setVisibility(View.INVISIBLE);
            game.onPause();
        }
        AnalyticsBridge.pause(this);
        super.onPause();
    }

    private void discardGame() {
        stage.removeView(game);
        game.destroy();
        game = null;
    }

    @Override protected void onDestroy() {
        if (installer != null) installer.stop();
        if (game != null) discardGame();
        if (pack != null) {
            try { pack.close(); } catch (java.io.IOException ignored) {}
        }
        super.onDestroy();
    }
}
