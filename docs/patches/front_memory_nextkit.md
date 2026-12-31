# front_memory_nextkit.patch (for integration's nextkit 6419cdec0; asked for by PERF, 30 Dec)

The merged sets of the modelled fronts give their vertices back once they are on the graphics card (`ExteriorHeroes.releaseUploaded`). One line more is needed by hand in
`src/world/World.ts`, `releaseUploaded`, before `this.stats.cpuFreedMB += …`:

    freed += this.heroes?.releaseUploaded(isUploaded) ?? 0;

State: unit test passes. Measured with PERF's memwalk (High, WebGL2, one round, garbage collected; page's array buffers in MB, before / after):
start 1501 / 1170, far end 1438 / 1084, home again 1359 / 1037: 322 to 354 MB less. The page as a whole (ps) is 203 to 323 MB smaller. No page errors.
Full New Game on High WebGPU: fronts complete, 16 of 16 near the player, picture whole (looked at by eye, not compared point by point).
