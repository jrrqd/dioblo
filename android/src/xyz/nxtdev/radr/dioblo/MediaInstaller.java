package xyz.nxtdev.radr.dioblo;

import android.app.Activity;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.util.JsonReader;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.File;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Native launch gate. The web game never starts with partially installed media. */
final class MediaInstaller {
    interface Ready { void open(MediaPack pack); }

    private final Activity activity;
    private final FrameLayout stage;
    private final Ready ready;
    private final ScrollView panel;
    private final TextView detail;
    private final Button action;
    private final ProgressBar bar;
    private final boolean indonesian;

    // Accessed only on the UI thread. A callback from a stopped task cannot
    // start a WebView, replace a newer progress update, or reopen a dialog.
    private Thread worker;
    private boolean requested;

    MediaInstaller(Activity activity, FrameLayout stage, Ready ready) {
        this.activity = activity;
        this.stage = stage;
        this.ready = ready;
        String lang = activity.getResources().getConfiguration().getLocales().get(0).getLanguage();
        indonesian = "id".equals(lang) || "in".equals(lang);

        panel = new ScrollView(activity);
        panel.setFillViewport(true);
        panel.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0xff241510, 0xff100e0d, 0xff080808}));
        LinearLayout content = new LinearLayout(activity);
        content.setGravity(Gravity.CENTER);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(dp(32), dp(12), dp(32), dp(12));
        panel.addView(content);

        TextView title = label(30, 0xffecc68d);
        title.setTypeface(Typeface.SERIF, Typeface.BOLD);
        title.setLetterSpacing(.14f);
        title.setText("DIOBLO");
        content.addView(title);
        TextView subtitle = label(13, 0xffc6996b);
        subtitle.setLetterSpacing(.20f);
        subtitle.setText("LOKA KADHATON");
        content.addView(subtitle);
        detail = label(16, 0xfff6dfb8);
        detail.setMaxWidth(dp(460));
        detail.setPadding(0, dp(18), 0, dp(12));
        content.addView(detail);

        bar = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        bar.setProgressTintList(ColorStateList.valueOf(0xffedad63));
        bar.setMax(100);
        content.addView(bar, dp(256), dp(14));
        action = new Button(activity);
        action.setTextColor(0xffffedd3);
        action.setAllCaps(false);
        action.setTypeface(Typeface.SERIF, Typeface.BOLD);
        action.setPadding(dp(24), 0, dp(24), 0);
        action.setMinHeight(dp(48));
        GradientDrawable plate = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{0xff813e25, 0xff441d13});
        plate.setStroke(dp(1), 0xffd4a35f);
        action.setBackground(plate);
        action.setOnClickListener(view -> {
            requested = true;
            start();
        });
        content.addView(action);
        stage.addView(panel);
    }

    private TextView label(int size, int color) {
        TextView text = new TextView(activity);
        text.setGravity(Gravity.CENTER);
        text.setTextColor(color);
        text.setTextSize(size);
        return text;
    }

    private int dp(int value) { return Math.round(value * activity.getResources().getDisplayMetrics().density); }
    private String tr(String id, String en) { return indonesian ? id : en; }

    void start() {
        if (worker != null) return;
        action.setVisibility(View.GONE);
        bar.setVisibility(View.GONE);
        panel.setKeepScreenOn(requested);
        detail.setText(tr("Memeriksa data permainan…", "Checking game data…"));
        final boolean transfer = requested;
        worker = new Thread(() -> load(transfer), "DiobloMedia");
        worker.start();
    }

    void stop() {
        if (worker != null) worker.interrupt();
        worker = null;
        panel.setKeepScreenOn(false);
    }

    private MediaPack.Spec readSpec() throws IOException {
        String hash = "";
        long bytes = 0;
        Map<String,String> items = new HashMap<>();
        try (JsonReader json = new JsonReader(new InputStreamReader(activity.getAssets().open("ota.json"), "UTF-8"))) {
            json.beginObject();
            while (json.hasNext()) {
                switch (json.nextName()) {
                    case "sha256": hash = json.nextString(); break;
                    case "bytes": bytes = json.nextLong(); break;
                    case "files":
                        json.beginObject();
                        while (json.hasNext()) items.put(json.nextName(), json.nextString());
                        json.endObject();
                        break;
                    default: json.skipValue();
                }
            }
            json.endObject();
        }
        return new MediaPack.Spec(hash, bytes, items);
    }

    private void load(boolean transfer) {
        Thread current = Thread.currentThread();
        File dir = new File(activity.getNoBackupFilesDir(), "media");
        try {
            MediaPack.Spec spec = readSpec();
            MediaPack pack = transfer ? MediaPack.install(dir, spec,
                    (done,total) -> activity.runOnUiThread(() -> {
                        if (current != worker) return;
                        bar.setVisibility(View.VISIBLE);
                        bar.setProgress((int)(done * 100 / total));
                        detail.setText(done == total ? tr("Memverifikasi data…", "Verifying game data…") :
                                tr("Mengunduh ", "Downloading ") + size(done) + " / " + size(total));
                    }), url -> (HttpURLConnection)url.openConnection()) : MediaPack.cached(dir, spec);
            if (pack == null) {
                long left = spec.bytes - spec.partial(dir).length();
                boolean resume = left > 0 && left < spec.bytes;
                String message = tr("Unduh gambar dan suara untuk bermain tanpa internet.",
                        "Download artwork and audio once to play offline.");
                String label = resume ? tr("Lanjutkan", "Resume") : tr("Unduh", "Download");
                prompt(current, message, label + "  ·  " + size(resume ? left : spec.bytes));
                return;
            }
            activity.runOnUiThread(() -> {
                if (current != worker || activity.isFinishing() || activity.isDestroyed()) {
                    try { pack.close(); } catch (IOException ignored) {}
                    return;
                }
                worker = null;
                stage.removeView(panel);
                ready.open(pack);
            });
        } catch (IOException | RuntimeException failure) {
            String reason;
            if (failure instanceof MediaPack.InvalidPack)
                reason = tr("Data tidak cocok. Unduh ulang.", "Game data failed verification. Download again.");
            else if (failure instanceof MediaPack.StorageFull)
                reason = tr("Kosongkan ruang penyimpanan.", "Free some storage space.");
            else
                reason = tr("Periksa koneksi internet dan ruang penyimpanan.",
                        "Check your internet connection and free storage.");
            prompt(current, reason, tr("Coba lagi", "Retry"));
        }
    }

    private static String size(long bytes) {
        return String.format(Locale.getDefault(), "%.1f MB", bytes / 1000000.0);
    }

    private void prompt(Thread task, String message, String label) {
        activity.runOnUiThread(() -> {
            if (worker != task) return;
            worker = null;
            requested = false;
            panel.setKeepScreenOn(false);
            detail.setText(message);
            bar.setVisibility(View.GONE);
            action.setText(label);
            action.setVisibility(View.VISIBLE);
        });
    }
}
