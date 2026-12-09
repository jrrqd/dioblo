"""Repaint four-frame transparent effects from the game's sorcery masters."""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1] / "assets" / "painted"
SIZE = 96
# Source sheet + row, shadows, middle pigment and hot edge.
CLASSES = {
    "satria": [
        ("bujang_ganong", 2, "#503929", "#c19354", "#fff2c6"),
        ("bujang_ganong", 1, "#562f28", "#d6a767", "#fff4cf"),
        ("buto_ijo", 1, "#453730", "#ad8562", "#ffe0a0"),
        ("batara_kala", 2, "#503823", "#c79449", "#fff2bc"),
        ("nyai_roro_kidul", 2, "#3e4845", "#b3c6af", "#fff4cd"),
        ("rangda", 0, "#481c22", "#b03937", "#ffb06b"),
    ],
    "dukun": [
        ("sundel_bolong", 1, "#38294a", "#b989cb", "#f7e4ff"),
        ("bujang_ganong", 2, "#762427", "#e46b28", "#fff6b0"),
        ("nyai_roro_kidul", 2, "#25443b", "#689957", "#dbe79c"),
        ("batara_kala", 1, "#344465", "#7ec8d5", "#edfaff"),
        ("rangda", 2, "#412b51", "#a376be", "#f2d7ed"),
        ("sundel_bolong", 0, "#502234", "#b75471", "#ffdec7"),
    ]
}
for hero, moves in CLASSES.items():
    atlas = Image.new("RGBA", (SIZE * 4, SIZE * len(moves)))
    for row, (sheet, track, shadow, pigment, edge) in enumerate(moves):
        source = Image.open(ROOT / "sorcery" / (sheet + ".webp")).convert("RGBA")
        width, height = source.width // 4, source.height // 4
        for frame in range(4):
            box = (frame*width, track*height, (frame+1)*width, (track+1)*height)
            tile = source.crop(box).resize((SIZE, SIZE), Image.Resampling.LANCZOS)
            color = ImageOps.colorize(tile.convert("L"), shadow, edge, mid=pigment,
                                      blackpoint=0, midpoint=90, whitepoint=205)
            color.putalpha(tile.getchannel("A"))
            atlas.paste(color, (frame*SIZE, row*SIZE))
    atlas.save(ROOT / "hero-casts" / (hero + ".webp"), quality=88, method=6)
