# Video slot

- `demo-placeholder.mp4` — 10-second demo clip used while the full master is not mounted.
- `poster.jpg` — 1280x720 player poster.
- `master.mp4` — optional final 7:00 master. The player auto-detects it via `HEAD`.

If the master is larger than 100 MB, use GitHub Releases or external hosting and update `data-master-src` in `index.html`. See `compositing-guide.md`.
