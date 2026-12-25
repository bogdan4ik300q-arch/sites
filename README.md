# Four Hours, One Page

A raw 7-minute documentary project about vibe coding: a real desk, a real phone, real mistakes, and no "AI built me a business overnight" hype.

The film itself is in Russian. This repository contains the production package, the player page, subtitles, chapters, and a demo clip.

## Data honesty status

All numbers in the demo are **examples** until they're backed by a real receipt, message, or screen recording.

| Claim | Status |
|---|---|
| 0 RUB project budget, free hosting, no domain | case setup |
| 2,000 RUB + coffee from a friend | example |
| 3 bookings and one date error | example |
| Chat and the reply "Normal" | example |
| 8,000–12,000 RUB market rate | estimate |
| 1,000 RUB -> 3,300 RUB | separate example, not the result of this film |

Rule: any number without a receipt, message, or screenshot gets an on-screen **«пример»** label. Real screen captures are published only with names, phone numbers, avatars, bot tokens, and order details blurred.

The earlier 1,000 RUB -> 3,300 RUB calculation was a separate illustrative what-if. It is not the result of this coffee-shop build and mustn't be mixed into this film.

## Repository contents

- `index.html`, `styles.css`, `app.js` — the site with an HTML5 player, chapters, Russian subtitles, and an honesty panel.
- `script.srt` — scripted subtitles with exact timecodes from `00:00:00,000` to `00:07:00,000`.
- `subtitles.vtt` — the same subtitles in WebVTT for the browser.
- `chapters.vtt` — seven film chapters.
- `video/demo-placeholder.mp4` — a 10-second demo clip used while the full master isn't mounted.
- `video/poster.jpg` — the player poster.
- `vibe_coder_7min_production_package.md` — the full production package: script, shot list, B-roll guide, and checklist.
- `shot_list.csv` — 46 shots with a `data_status` column.
- `compositing-guide.md` — how to replace the demo with the master and compress video for the web.
- `validate.py` — checks for invisible Unicode and basic SRT integrity.

## Local preview

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`.

The player checks `video/master.mp4` with a `HEAD` request. If the file exists, the player utilizes it. If it does not, the player falls back to `video/demo-placeholder.mp4` and shows a demo notice.

## Replace the video

1. Export the finished film to `video/master.mp4`.
2. Make sure the file has `+faststart` and an AAC audio track.
3. Replace `video/poster.jpg` if needed.
4. Commit the file, or use GitHub Releases if the master is larger than 100 MB.

Compression command:

```bash
ffmpeg -i master.mov \
  -vf "scale=1920:-2" \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -movflags +faststart \
  -c:a aac -b:a 160k -ac 2 \
  video/master.mp4
```

See `compositing-guide.md` for large-file options.

## GitHub Pages

### Option A: deploy from a branch

1. Open the repository.
2. Go to **Settings -> Pages**.
3. Set **Source** to `Deploy from a branch`.
4. Set **Branch** to `main` and folder to `/ (root)`.
5. Save.

The site will be available at:

```text
https://<USERNAME>.github.io/<REPO>/
```

### Option B: GitHub Actions

The repository includes `.github/workflows/pages.yml`. In **Settings -> Pages**, set **Source** to `GitHub Actions`. The next push to `main` deploys the site automatically.

## Publish from the terminal

You need `git`, `gh`, and an authenticated GitHub CLI:

```bash
gh auth login
```

Then run:

```bash
./publish.sh vibe-coder-7min public
```

The script creates the repository, pushes `main`, and tries to enable Pages. If the repository already exists, the script uses the existing `origin`.

If `gh` is not available, do it manually:

```bash
git init
git branch -M main
git add .
git commit -m "Raw documentary package and player"
git remote add origin git@github.com:<USERNAME>/<REPO>.git
git push -u origin main
```

Then enable Pages in the repository settings.

## Validate before publishing

```bash
python3 validate.py
```

The script checks:

- no bidi, zero-width, or variation-selector characters in text files;
- the first and last timecodes in `script.srt`;
- basic SRT integrity.

If validation passes, publish.

## Important notes

- The demo clip is not the master. It only exists to test the player.
- The full master must be 7:00, 16:9, 24 fps.
- Do not publish real names, phone numbers, bot tokens, or order details without blurring them.
- Do not mix the 2,000 RUB payment with the 1,000 RUB -> 3,300 RUB calculation. They are different examples.
- If the real data differs from the script, replace the numbers and subtitles. Honesty matters more than a neat case study.
