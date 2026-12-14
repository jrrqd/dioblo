package xyz.nxtdev.radr.dioblo;

import android.app.Activity;
import android.webkit.WebView;

/** Unconfigured builds have no analytics dependency or JavaScript bridge. */
final class AnalyticsBridge {
    static void attach(WebView game) {}
    static void resume(Activity activity) {}
    static void pause(Activity activity) {}
}
