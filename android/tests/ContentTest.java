package xyz.nxtdev.radr.dioblo;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.net.HttpURLConnection;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Collections;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import static xyz.nxtdev.radr.dioblo.GameContent.*;
import static xyz.nxtdev.radr.dioblo.GameContent.Route.*;

public final class ContentTest {
    public static void main(String[] args) throws Exception {
        assert route("https", HOST, ROOT+"index.html", "GET", true) == LOCAL;
        assert route("https", HOST, ROOT+"src/main.js", "GET", false) == LOCAL;
        assert route("http", HOST, ROOT+"index.html", "GET", true) == BLOCK;
        assert route("https", HOST+".invalid", ROOT+"index.html", "GET", true) == BLOCK;
        assert route("https", HOST, ROOT+"%2e%2e/key.js", "GET", false) == BLOCK;
        assert route("https", HOST, ROOT+"../key.js", "GET", false) == BLOCK;
        assert route("https", HOST, ROOT+"api/multi/state", "GET", true) == BLOCK;
        assert route("https", HOST, ROOT+"api/multi/join", "GET", false) == BLOCK;
        assert route("https", HOST, ROOT+"api/multi/other", "POST", false) == BLOCK;
        for (String read : new String[]{"presence","state"})
            assert route("https", HOST, ROOT+"api/multi/"+read, "GET", false) == BLOCK;
        for (String write : new String[]{"input","join","leave"})
            assert route("https", HOST, ROOT+"api/multi/"+write, "POST", false) == BLOCK;
        assert route("https", HOST, ROOT+"src/online/game.js", "GET", false) == BLOCK;
        assert route("https", HOST, ROOT+"api/future.js", "GET", false) == BLOCK;
        assert range(null, 30) == null;
        assert range("bytes=0-1,3-9", 30) == null;
        assert range("bytes=35-", 30) == null;
        assert range("bytes=1-0", 30) == null;
        assert Arrays.equals(range("bytes=0-",30), new long[]{0,29});
        assert Arrays.equals(range("bytes=7-8",30), new long[]{7,8});
        assert Arrays.equals(range("bytes=-3",30), new long[]{27,29});
        assert Arrays.equals(range("bytes=10-100",30), new long[]{10,29});
        mediaTests();
        System.out.println("Android routes, signed media inventory, interruption, retry, offline reuse and seeking passed.");
    }

    private static final String TRACK = "assets/narration/test.mp3";

    private static String hash(byte[] bytes) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
        return String.format("%064x", new java.math.BigInteger(1, digest));
    }

    private static byte[] archive(byte[] track, boolean stored) throws IOException {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(buffer)) {
            ZipEntry entry = new ZipEntry(TRACK);
            if (stored) {
                CRC32 crc = new CRC32();
                crc.update(track);
                entry.setCrc(crc.getValue());
                entry.setSize(track.length);
                entry.setMethod(ZipEntry.STORED);
            }
            zip.putNextEntry(entry);
            zip.write(track);
            zip.closeEntry();
        }
        return buffer.toByteArray();
    }

    // Exercise the actual HttpURLConnection download path without network access.
    private static MediaPack.Source response(int status, byte[] bytes, int offset, int total, int requested) {
        return url -> new HttpURLConnection(url) {
            public void disconnect() {}
            public void connect() {}
            public boolean usingProxy() { return false; }
            public int getResponseCode() {
                assert url.toString().matches("https://radr\\.nxtdev\\.xyz/gameradr/dioblo-ota/[0-9a-f]{64}\\.zip");
                assert !getInstanceFollowRedirects();
                assert "identity".equals(getRequestProperty("Accept-Encoding"));
                assert java.util.Objects.equals(getRequestProperty("Range"),
                        requested > 0 ? "bytes=" + requested + "-" : null);
                return status;
            }
            public String getHeaderField(String key) {
                return "Content-Range".equals(key) ? "bytes " + offset + "-" + (total-1) + "/" + total : null;
            }
            public long getContentLengthLong() { return total-offset; }
            public InputStream getInputStream() { return new ByteArrayInputStream(bytes,offset,bytes.length-offset); }
        };
    }

    private static final MediaPack.Progress QUIET = (read,total) -> {};
    private static final MediaPack.Source OFFLINE = url -> { throw new AssertionError("Unexpected download"); };

    private static void mediaTests() throws Exception {
        File root = Files.createTempDirectory("dioblo-ota-test").toFile();
        try {
            byte[] track = new byte[270000];
            for (int i = 0; i < track.length; i++) track[i] = (byte)i;
            byte[] bytes = archive(track,true);
            int total = bytes.length;
            MediaPack.Spec spec = new MediaPack.Spec(hash(bytes),total,Collections.singletonMap(TRACK,hash(track)));
            assert MediaPack.cached(root,spec) == null;
            try {
                MediaPack.install(root,spec,QUIET,response(200,Arrays.copyOf(bytes,101),0,total,0));
                throw new AssertionError("Truncated pack accepted");
            } catch (IOException expected) {
                assert spec.partial(root).length()==101 && !spec.installed(root).exists();
            }
            try {
                MediaPack.install(root,spec,QUIET,response(206,bytes,100,total,101));
                throw new AssertionError("Incorrect range appended");
            } catch (IOException expected) {
                assert spec.partial(root).length()==101;
            }
            try {
                MediaPack.install(root,spec,(read,size) -> {
                    if (read > 101) Thread.currentThread().interrupt();
                },response(206,bytes,101,total,101));
                throw new AssertionError("Cancellation ignored");
            } catch (InterruptedIOException expected) {
                Thread.interrupted();
            }
            int pos = (int)spec.partial(root).length();
            assert pos > 101 && pos < total;
            try (MediaPack pack = MediaPack.install(root,spec,QUIET,response(206,bytes,pos,total,pos))) {
                assert !spec.partial(root).exists();
                MediaPack.Resource range = pack.open(TRACK,"bytes=200003-200005");
                assert range.length()==3 && range.total==track.length;
                try (InputStream in = range.data) {
                    assert in.read()==(track[200003]&255);
                    byte[] buffer = new byte[20];
                    assert in.read(buffer)==2 && buffer[1]==track[200005] && in.read()==-1;
                }
            }
            MediaPack destroyed = MediaPack.cached(root,spec);
            destroyed.close();
            try {
                destroyed.open(TRACK,null);
                throw new AssertionError("Late request accepted after shutdown");
            } catch (IOException expected) {}
            try (MediaPack pack = MediaPack.install(root,spec,QUIET,OFFLINE);
                 InputStream in = pack.open(TRACK,"bytes=-1").data) {
                assert in.read()==(track[track.length-1]&255) && in.read()==-1;
            }
            for (String path : new String[]{"src/main.js","assets/../secret.mp3","assets/bad.js"}) {
                try {
                    new MediaPack.Spec(hash(bytes),total,Collections.singletonMap(path,hash(track)));
                    throw new AssertionError("Invalid type accepted");
                } catch (IOException expected) {}
            }
            track[0] = 1;
            byte[] upgrade = archive(track,true);
            MediaPack.Spec newer = new MediaPack.Spec(hash(upgrade),upgrade.length,Collections.singletonMap(TRACK,hash(track)));
            try {
                MediaPack.install(root,newer,QUIET,response(200,bytes,0,total,0));
                throw new AssertionError("Changed content accepted");
            } catch (MediaPack.InvalidPack expected) {
                assert spec.installed(root).exists() && !newer.partial(root).exists();
            }
            for (byte[] bad : new byte[][]{upgrade,archive(track,false)}) {
                MediaPack.Spec invalid = new MediaPack.Spec(hash(bad),bad.length,
                        Collections.singletonMap(TRACK,bad==upgrade?hash(bytes):hash(track)));
                Files.write(invalid.partial(root).toPath(),bad);
                try {
                    MediaPack.cached(root,invalid);
                    throw new AssertionError("Wrong entry digest or compressed file accepted");
                } catch (MediaPack.InvalidPack expected) {
                    assert spec.installed(root).exists() && !invalid.partial(root).exists();
                }
            }
            // Servers ignoring Range respond with HTTP 200. Restart, never concatenate.
            Files.write(newer.partial(root).toPath(),Arrays.copyOf(upgrade,7));
            try (MediaPack pack=MediaPack.install(root,newer,QUIET,response(200,upgrade,0,upgrade.length,7));
                 InputStream in=pack.open(TRACK,null).data) {
                assert in.read()==1 && !spec.installed(root).exists();
            }
        } finally {
            for (File f : root.listFiles()) Files.deleteIfExists(f.toPath());
            Files.delete(root.toPath());
        }
    }
}
