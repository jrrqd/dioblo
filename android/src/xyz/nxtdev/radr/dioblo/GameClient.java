package xyz.nxtdev.radr.dioblo;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

final class GameClient extends WebViewClient {
    private final AssetManager assets;
    private final Runnable onCrash;

    GameClient(AssetManager assets, Runnable onCrash) {
        this.assets = assets;
        this.onCrash = onCrash;
    }

    @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        // The game is a single page. Never follow links, intents or redirects.
        return true;
    }

    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        String path = uri.getEncodedPath();
        GameContent.Route route = GameContent.route(uri.getScheme(), uri.getEncodedAuthority(),
                path, request.getMethod(), request.isForMainFrame());
        if (route == GameContent.Route.NETWORK) return null;
        if (route == GameContent.Route.LOCAL) {
            String file = path.substring(GameContent.ROOT.length());
            try {
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                headers.put("X-Content-Type-Options", "nosniff");
                String type = GameContent.mime(file);
                if (file.equals("index.html")) {
                    headers.put("Content-Security-Policy", "default-src 'none'; base-uri 'none'; " +
                            "form-action 'none'; frame-ancestors 'none'; script-src 'unsafe-inline' " +
                            GameContent.URL + "src/; worker-src " + GameContent.URL + "src/; " +
                            "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; " +
                            "media-src 'self'; connect-src " + GameContent.URL + "api/multi/");
                }
                if (file.endsWith(".mp3")) return narration(file, request, headers);
                String encoding = type.startsWith("image/") ? null : "UTF-8";
                InputStream data = assets.open("web/" + file, AssetManager.ACCESS_STREAMING);
                return new WebResourceResponse(type, encoding, 200, "OK", headers, data);
            } catch (IOException unavailable) {
                // An absent resource never falls back to a different web build.
            }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                null, new ByteArrayInputStream(new byte[0]));
    }

    private WebResourceResponse narration(String file, WebResourceRequest request,
                                         Map<String,String> headers) throws IOException {
        AssetFileDescriptor track = assets.openFd("web/" + file);
        try {
            long length = track.getLength();
            String header = null;
            for (Map.Entry<String,String> entry : request.getRequestHeaders().entrySet()) {
                if (entry.getKey().equalsIgnoreCase("Range")) header = entry.getValue();
            }
            long[] range = GameContent.range(header, length);
            headers.put("Accept-Ranges", "bytes");
            if (range != null) {
                headers.put("Content-Range", "bytes " + range[0] + "-" + range[1] + "/" + length);
                length = range[1] - range[0] + 1;
                // The returned stream owns and closes this file descriptor.
                track = new AssetFileDescriptor(track.getParcelFileDescriptor(),
                        track.getStartOffset() + range[0], length);
            }
            headers.put("Content-Length", Long.toString(length));
            return new WebResourceResponse("audio/mpeg", null, range == null ? 200 : 206,
                    range == null ? "OK" : "Partial Content", headers, track.createInputStream());
        } catch (IOException error) {
            track.close();
            throw error;
        }
    }

    @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
        onCrash.run();
        return true;
    }
}
