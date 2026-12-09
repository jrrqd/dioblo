# Pemburu and Pesilat spell art

Pemburu's primary retains its bamboo shaft and now has visible split fletching in flight. Biji Ular trails a green serpent-shaped wake. Panah Angin splits the air into two pale ribbons. Each effect rotates with the projectile's actual travel direction.

Lompat Pohon distinguishes the decoy from the player with a handful of leaves and a painted mark at its feet. Jaring Laba-laba spans the actual snare radius with silk spokes, curved connecting threads and a painted centre. Each of the two Kawanan Kera companions briefly projects the summon painting at its own arrival point. Their companion sprites remain visible after the marks fade.

Pesilat retains the existing jade and bronze strokes for each beat. Each active now prints a cropped detail from its own painted skill on the floor at its effect origin. The fourth connected primary strike adds the class emblem. The mirror follows its guard owner. The chart and HUD keep their existing skill borders, while the floor projection crops the artwork inside those borders.

Both world renderers use the same camera-projected drawing pass. Reduced motion freezes decorative oscillation and cuts the web's thread count. The pass reads the simulation's projectile, zone, companion and cast lifetimes without changing them.

Run `node tools/forest-cast-browser.cjs` with Playwright available and a local game server, optionally setting `BASE_URL`. The test exercises both classes' primary and five actives through real combat release functions, checks each produces a distinct nonempty set of painted pixels, and repeats on WebGL and forced Canvas. It also checks for uncaught browser errors.
