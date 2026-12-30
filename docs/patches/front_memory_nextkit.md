# front_memory_nextkit.patch (for integration's nextkit 6419cdec0; asked for by PERF, 30 Dec)

The merged sets of the modelled fronts give their vertices back once they are on the graphics card (`ExteriorHeroes.releaseUploaded`). One line more is needed by hand in
`src/world/World.ts`, `releaseUploaded`, before `this.stats.cpuFreedMB += …`:

    freed += this.heroes?.releaseUploaded(isUploaded) ?? 0;

State: unit test passes; a run in the game is under way, its result goes into PROGRESS.md.
