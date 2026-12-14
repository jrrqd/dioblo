package xyz.nxtdev.radr.dioblo;

/** Network and byte-range policy. Kept Android-independent for host-side tests. */
final class GameContent {
    static final String HOST = "radr.nxtdev.xyz";
    static final String ROOT = "/gameradr/dioblo/";
    static final String URL = "https://" + HOST + ROOT;
    static final String HOME = URL + "index.html";
    enum Route { BLOCK, LOCAL, NETWORK }

    static Route route(String scheme, String authority, String path, String method, boolean document) {
        if (!"https".equals(scheme) || !HOST.equals(authority) || path == null ||
                !path.startsWith(ROOT) || path.contains("..") || path.contains("%") ||
                path.contains("\\") || path.contains("//")) return Route.BLOCK;
        String file = path.substring(ROOT.length());
        if (document) {
            return "GET".equals(method) && file.equals("index.html") ? Route.LOCAL : Route.BLOCK;
        }
        // Only these JSON requests may leave the device. The WebView retains
        // its normal HTTPS transport, body, abort signals and authorization.
        switch (file) {
            case "api/multi/state":
            case "api/multi/presence":
                return "GET".equals(method) ? Route.NETWORK : Route.BLOCK;
            case "api/multi/join":
            case "api/multi/input":
            case "api/multi/leave":
                return "POST".equals(method) ? Route.NETWORK : Route.BLOCK;
            default:
                return "GET".equals(method) && mime(file) != null ? Route.LOCAL : Route.BLOCK;
        }
    }

    static String mime(String file) {
        if (file.equals("index.html")) return "text/html";
        if (file.endsWith(".js")) return "application/javascript";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".jpg")) return "image/jpeg";
        if (file.endsWith(".webp")) return "image/webp";
        if (file.endsWith(".mp3")) return "audio/mpeg";
        return null;
    }

    // Inclusive offsets for a single media seek. Ignore malformed or multiple
    // ranges and serve the full file instead, as allowed by HTTP.
    static long[] range(String header, long length) {
        if (header == null || !header.startsWith("bytes=") || length < 1) return null;
        String value = header.substring(6);
        int dash = value.indexOf('-');
        if (dash < 0 || dash != value.lastIndexOf('-')) return null;
        try {
            if (dash == 0) {
                long suffix = Long.parseLong(value.substring(1));
                return suffix <= 0 ? null : new long[]{Math.max(0, length - suffix), length - 1};
            }
            long start = Long.parseLong(value.substring(0, dash));
            long end = dash == value.length() - 1 ? length - 1 :
                    Math.min(length - 1, Long.parseLong(value.substring(dash + 1)));
            return start > end ? null : new long[]{start, end};
        } catch (NumberFormatException invalid) { return null; }
    }

    private GameContent() {}
}
