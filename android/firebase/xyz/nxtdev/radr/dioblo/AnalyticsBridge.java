package xyz.nxtdev.radr.dioblo;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.google.firebase.FirebaseApp;
import com.google.firebase.analytics.FirebaseAnalytics;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentStatus;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentType;

import java.lang.ref.WeakReference;
import java.util.EnumMap;

/** Only attached to the packaged game. JavaScript cannot grant consent. */
public final class AnalyticsBridge {
    private static final String OPT_IN = "analytics_v1";
    // Activity and dialog references are used on the UI thread only.
    private static WeakReference<Activity> foreground = new WeakReference<>(null);
    private static AlertDialog dialog;

    private final WeakReference<WebView> view;
    private final SharedPreferences preferences;
    private final FirebaseAnalytics analytics;
    private volatile boolean enabled;

    private AnalyticsBridge(WebView game) {
        view = new WeakReference<>(game);
        Context context = game.getContext().getApplicationContext();
        preferences = context.getSharedPreferences("privacy", Context.MODE_PRIVATE);
        analytics = FirebaseAnalytics.getInstance(context);
        // Reconcile persisted SDK state with the local choice on each launch.
        applyConsent(preferences.getBoolean(OPT_IN, false), false);
    }

    static void attach(WebView game) {
        try {
            FirebaseApp.getInstance(); // FirebaseInitProvider initializes the default project.
            game.addJavascriptInterface(new AnalyticsBridge(game), "DiobloAnalytics");
        } catch (RuntimeException | LinkageError unavailable) {
            // An unavailable SDK must not prevent single-player startup.
        }
    }

    static void resume(Activity activity) {
        foreground = new WeakReference<>(activity);
    }

    static void pause(Activity activity) {
        if (foreground.get() == activity) {
            foreground.clear();
            if (dialog != null) dialog.dismiss();
            dialog = null;
        }
    }

    private void applyConsent(boolean allow, boolean reset) {
        enabled = false;
        if (!allow) analytics.setAnalyticsCollectionEnabled(false);
        EnumMap<ConsentType, ConsentStatus> consent = new EnumMap<>(ConsentType.class);
        consent.put(ConsentType.AD_STORAGE, ConsentStatus.DENIED);
        consent.put(ConsentType.AD_USER_DATA, ConsentStatus.DENIED);
        consent.put(ConsentType.AD_PERSONALIZATION, ConsentStatus.DENIED);
        consent.put(ConsentType.ANALYTICS_STORAGE, allow ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
        analytics.setConsent(consent);
        if (reset) analytics.resetAnalyticsData();
        if (allow) analytics.setAnalyticsCollectionEnabled(true);
        enabled = allow;
    }

    private void choose(boolean allow) {
        if (enabled == allow) return;
        preferences.edit().putBoolean(OPT_IN, allow).apply();
        try {
            applyConsent(allow, !allow);
        } catch (RuntimeException | LinkageError unavailable) {
            enabled = false;
            preferences.edit().putBoolean(OPT_IN, false).apply();
        }
    }

    @JavascriptInterface public boolean isEnabled() {
        return enabled;
    }

    @JavascriptInterface public void showSettings(String language) {
        WebView game = view.get();
        if (game == null) return;
        game.post(() -> {
            Activity activity = foreground.get();
            if (activity == null || activity != game.getContext() || activity.isFinishing()
                    || activity.isDestroyed() || !game.isAttachedToWindow() || dialog != null) return;
            boolean en = "en".equals(language);
            String status = enabled ? (en ? "On" : "Aktif") : (en ? "Off" : "Nonaktif");
            String message = en
                    ? "Share sessions, device information, an app instance ID, class, floors, skills and battle outcomes with Google Firebase Analytics to improve game balance. Hero names are excluded. You can turn this off here anytime. Previously sent data stays with Google."
                    : "Bagikan sesi, info perangkat, ID instalasi aplikasi, kelas, lantai, jurus dan hasil pertarungan ke Google Firebase Analytics untuk menyeimbangkan permainan. Nama pahlawan tidak dikirim. Matikan kapan saja di sini. Data yang sudah dikirim tetap tersimpan di Google.";
            dialog = new AlertDialog.Builder(activity)
                    .setTitle((en ? "Game analytics · " : "Analitik permainan · ") + status)
                    .setMessage(message)
                    .setNegativeButton(en ? "Disable" : "Nonaktifkan", (d, i) -> choose(false))
                    .setPositiveButton(en ? "Enable" : "Aktifkan", (d, i) -> choose(true))
                    .setOnDismissListener(d -> { if (dialog == d) dialog = null; })
                    .show();
        });
    }

    // Reject arbitrary strings or structures even if the JS adapter is bypassed.
    @JavascriptInterface public void logEvent(String event, String hero, int depth, int level, int node) {
        if (!enabled || event == null || depth < 1 || depth > 9999 || level < 1 || level > 60) return;
        if (!"satria".equals(hero) && !"pemburu".equals(hero)
                && !"dukun".equals(hero) && !"pesilat".equals(hero)) return;
        Bundle params = new Bundle();
        switch (event) {
            case "skill_learned":
                if (node < 0 || node > 8) return;
                params.putLong("skill_node", node);
                break;
            case "hero_chosen":
            case "floor_entered":
            case "floor_cleared":
            case "giant_encounter":
            case "giant_defeated":
            case "hero_defeated":
                break;
            default:
                return;
        }
        params.putString("hero_class", hero);
        params.putLong("floor_depth", depth);
        params.putLong("level", level);
        try {
            if (enabled) analytics.logEvent(event, params);
        } catch (RuntimeException | LinkageError unavailable) {
            enabled = false;
        }
    }
}
