package xyz.nxtdev.radr.dioblo;

import java.util.Arrays;
import static xyz.nxtdev.radr.dioblo.GameContent.*;
import static xyz.nxtdev.radr.dioblo.GameContent.Route.*;

public final class ContentTest {
    public static void main(String[] args) {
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
        System.out.println("Android route and media policy checks passed.");
    }
}
