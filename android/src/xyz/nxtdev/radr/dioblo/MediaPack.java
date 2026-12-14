package xyz.nxtdev.radr.dioblo;

import java.io.Closeable;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InterruptedIOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** The APK pins the only archive we accept. No executable code, no extracted files. */
final class MediaPack implements Closeable {
    private static final String BASE = "https://radr.nxtdev.xyz/gameradr/dioblo-ota/";
    private static final int BUFFER = 128 * 1024;
    private final ZipFile zip;
    private boolean closed;

    static final class Spec {
        private static final Pattern SHA256 = Pattern.compile("[a-f0-9]{64}");
        private static final Pattern PATH = Pattern.compile("assets/[A-Za-z0-9_./-]+\\.(jpg|webp|mp3)");
        final String hash;
        final long bytes;
        final Map<String, String> files;

        Spec(String hash, long bytes, Map<String, String> files) throws IOException {
            if (!SHA256.matcher(hash).matches() || bytes <= 0 || files.isEmpty())
                throw new IOException("Invalid media inventory");
            for (Map.Entry<String,String> entry : files.entrySet()) {
                String name = entry.getKey();
                if (!PATH.matcher(name).matches() ||
                        name.contains("..") || name.contains("//") ||
                        !SHA256.matcher(entry.getValue()).matches())
                    throw new IOException("Invalid media item");
            }
            this.hash = hash;
            this.bytes = bytes;
            this.files = Collections.unmodifiableMap(new HashMap<>(files));
        }

        File partial(File dir) { return new File(dir, hash + ".part"); }
        File installed(File dir) { return new File(dir, hash + ".zip"); }
    }

    interface Progress {
        // Called on the installer thread. bytes == total indicates local verification.
        void update(long bytes, long total);
    }

    interface Source {
        HttpURLConnection connect(URL url) throws IOException;
    }

    static final class InvalidPack extends IOException {}
    static final class StorageFull extends IOException {}

    private MediaPack(ZipFile zip) { this.zip = zip; }

    // A verified archive is published by atomic rename in private, non-backup
    // storage. Normal launches only open the ZIP directory, never re-read 65 MB.
    static synchronized MediaPack cached(File dir, Spec spec) throws IOException {
        File file = spec.installed(dir);
        if (file.isFile()) {
            if (file.length() == spec.bytes) {
                try {
                    return new MediaPack(new ZipFile(file));
                } catch (java.util.zip.ZipException damaged) {
                    // Recover from a broken directory by offering a fresh install.
                }
            }
            Files.delete(file.toPath());
        }
        // The process may have stopped between finishing the transfer and publishing it.
        if (spec.partial(dir).length() == spec.bytes) return publish(dir, spec);
        return null;
    }

    static synchronized MediaPack install(File dir, Spec spec, Progress listener, Source source)
            throws IOException {
        checkRunning();
        MediaPack ready = cached(dir, spec);
        if (ready != null) return ready;
        Files.createDirectories(dir.toPath());
        File part = spec.partial(dir);
        if (part.length() > spec.bytes) Files.delete(part.toPath());
        long offset = part.length();
        if (dir.getUsableSpace() < spec.bytes - offset) throw new StorageFull();
        listener.update(offset, spec.bytes);
        if (!download(part, spec, offset, source, listener)) {
            // A server unable to satisfy the saved range can still send a full copy.
            if (!download(part, spec, 0, source, listener)) throw new IOException("No media response");
        }
        checkRunning();
        return publish(dir, spec);
    }

    private static boolean download(File part, Spec spec, long offset, Source source,
                                    Progress progress) throws IOException {
        HttpURLConnection request = source.connect(new URL(BASE + spec.hash + ".zip"));
        try {
            request.setConnectTimeout(12000);
            request.setReadTimeout(20000);
            request.setInstanceFollowRedirects(false);
            request.setUseCaches(false);
            request.setRequestProperty("Accept-Encoding", "identity");
            if (offset > 0) request.setRequestProperty("Range", "bytes=" + offset + "-");
            int status = request.getResponseCode();
            if (status == 416 && offset > 0) return false;
            if (status == 200) offset = 0;
            else if (status == 206) {
                String expected = "bytes " + offset + "-" + (spec.bytes - 1) + "/" + spec.bytes;
                if (!expected.equals(request.getHeaderField("Content-Range")))
                    throw new IOException("Unexpected media range");
            } else throw new IOException("Media response " + status);
            long length = request.getContentLengthLong();
            if (length >= 0 && length != spec.bytes - offset) throw new IOException("Invalid media size");
            checkRunning();
            byte[] buffer = new byte[BUFFER];
            try (InputStream input = request.getInputStream();
                 FileOutputStream out = new FileOutputStream(part, offset != 0)) {
                int previous = -1;
                while (offset < spec.bytes) {
                    checkRunning();
                    int n = input.read(buffer, 0, (int)Math.min(buffer.length, spec.bytes - offset));
                    if (n <= 0) throw new IOException("Incomplete download");
                    out.write(buffer, 0, n);
                    offset += n;
                    int percent = (int)(offset * 100 / spec.bytes);
                    if (percent != previous) {
                        progress.update(offset, spec.bytes);
                        previous = percent;
                    }
                }
                out.getFD().sync();
            }
            return true;
        } finally {
            request.disconnect();
        }
    }

    private static MediaPack publish(File dir, Spec spec) throws IOException {
        File part = spec.partial(dir);
        try {
            verify(part, spec);
        } catch (InvalidPack | java.util.zip.ZipException invalid) {
            Files.deleteIfExists(part.toPath());
            throw new InvalidPack();
        }
        checkRunning();
        File ready = spec.installed(dir);
        Files.move(part.toPath(), ready.toPath(), StandardCopyOption.ATOMIC_MOVE);
        MediaPack pack = new MediaPack(new ZipFile(ready));
        // Retain the last good pack until its replacement is fully installed.
        File[] old = dir.listFiles();
        if (old != null) for (File file : old) {
            if (!file.equals(ready) && file.getName().matches("[0-9a-f]{64}\\.(part|zip)"))
                file.delete();
        }
        return pack;
    }

    private static void verify(File file, Spec spec) throws IOException {
        byte[] buffer = new byte[BUFFER];
        try (InputStream input = new FileInputStream(file)) {
            if (file.length() != spec.bytes || !spec.hash.equals(sha(input, buffer)))
                throw new InvalidPack();
        }
        Map<String,String> remaining = new HashMap<>(spec.files);
        try (ZipFile zip = new ZipFile(file)) {
            Enumeration<? extends ZipEntry> entries = zip.entries();
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                String expected = remaining.remove(entry.getName());
                if (expected == null || entry.getMethod() != ZipEntry.STORED || entry.getSize() <= 0)
                    throw new InvalidPack();
                try (InputStream input = zip.getInputStream(entry)) {
                    if (!expected.equals(sha(input, buffer))) throw new InvalidPack();
                }
            }
            if (!remaining.isEmpty()) throw new InvalidPack();
        }
    }

    private static void checkRunning() throws InterruptedIOException {
        if (Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
    }

    private static String sha(InputStream input, byte[] buffer) throws IOException {
        MessageDigest digest;
        try {
            digest = MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException impossible) {
            throw new AssertionError(impossible);
        }
        for (int n; (n = input.read(buffer)) != -1;) {
            checkRunning();
            digest.update(buffer, 0, n);
        }
        StringBuilder out = new StringBuilder(64);
        for (byte b : digest.digest())
            out.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        return out.toString();
    }

    static final class Resource {
        final long total;
        final long[] range;
        final InputStream data;

        Resource(long total, long[] range, InputStream data) {
            this.total = total;
            this.range = range;
            this.data = data;
        }

        long length() { return range == null ? total : range[1] - range[0] + 1; }
    }

    // STORED entries allow direct seeks without inflating the track or copying
    // entire images into Java heap. Concurrent WebView requests own their streams.
    synchronized Resource open(String name, String header) throws IOException {
        // WebView may dispatch a queued request after the Activity is destroyed.
        if (closed) throw new IOException("Media pack closed");
        ZipEntry entry = zip.getEntry(name);
        if (entry == null) throw new IOException("Unknown artwork");
        long size = entry.getSize();
        long[] range = GameContent.range(header, size);
        InputStream stream = zip.getInputStream(entry);
        if (range == null) return new Resource(size, null, stream);
        try {
            for (long left = range[0]; left > 0;) {
                long count = stream.skip(left);
                if (count <= 0) throw new IOException("Cannot seek narration");
                left -= count;
            }
            return new Resource(size, range, new Limited(stream, range[1] - range[0] + 1));
        } catch (IOException failed) {
            stream.close();
            throw failed;
        }
    }

    private static final class Limited extends FilterInputStream {
        private long left;
        Limited(InputStream source, long length) { super(source); left = length; }

        @Override public int read() throws IOException {
            if (left == 0) return -1;
            int b = in.read();
            if (b >= 0) left--;
            return b;
        }
        @Override public int read(byte[] data, int start, int count) throws IOException {
            if (count == 0) return 0;
            if (left == 0) return -1;
            int n = in.read(data, start, (int)Math.min(left, count));
            if (n > 0) left -= n;
            return n;
        }
        @Override public long skip(long count) throws IOException {
            long n = in.skip(Math.min(left, count));
            left -= n;
            return n;
        }
        @Override public int available() throws IOException { return (int)Math.min(left, in.available()); }
    }

    @Override public synchronized void close() throws IOException {
        closed = true;
        zip.close();
    }
}
