# Flip recovery · 02-Jan-2027

Starting main be3d0634af04b2a62d90647e14cc7dc064f8f0a2. Read AGENTS, FLIP-TODO, active TODO, design and performance rules. Keep changes in staged commits until all local gates pass, then request full validation through the release commit. Check main before advancing it.

P0 in progress. Actions 53240440828 job 164874218131 stopped at verify.mjs:133 after 126 tests. npm ci (Node 24.24.0), npm run build in isolated worktrees reproduced missing card-back-BVkkBrXl.css on c539b47 (270102-379), entry 192099/73222, manifest 91 files 2229505/1061377 raw/gzip. 0623955 (270102-377) passed at 190861/72884 and 88 files 2217961/1056281. Rollup emits relative static/dynamic imports plus Vite new URL(...,import.meta.url).href for CSS and workers. toolStyle appends the suffix at runtime, masking missing edges in the entry-only test. Move CSS stamping to release alongside import stamping. Verify reachable edges against the hashed inventory, including cyclic imports and separate worker lifetimes.

Next P0 graph tests and exact budget failure, P1 recover entry, P2 interactions, P3 data/offline, P4 full validation and publish, P5 evidence and cleanup. Browser setup needs local WebKit libraries and Chromium shell.

P0 local graph accepted 91/91 resources. node --test tests/unit/resource-graph.test.mjs passed 10 fixtures. npm run build now reaches the unchanged performance gate, failing at 192161/73225. Fresh downloaded artifact verification remains scheduled in P4. Keep worker launch suffix checks and the existing inventory checks.
