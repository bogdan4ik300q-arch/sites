# Compositing guide — replacing the demo with the master

`video/demo-placeholder.mp4` exists only to test the player. The finished film must be 7:00 (420 seconds), 16:9, 24 fps.

## 1. Quick replacement

1. Export the finished master to `video/master.mp4`.
2. Make sure the file has `+faststart` and an AAC audio track.
3. Replace `video/poster.jpg` with a real frame if needed.
4. Commit the file:

```bash
git add video/master.mp4 video/poster.jpg
git commit -m "Add 7-minute master"
git push
```

The player checks `video/master.mp4` with a `HEAD` request. If the file exists, the player shows the master. If it does not, the player shows the demo clip.

## 2. Web compression

### 1080p master

```bash
ffmpeg -i master.mov \
  -vf "scale=1920:-2" \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -movflags +faststart \
  -c:a aac -b:a 160k -ac 2 \
  video/master.mp4
```

### 720p preview

```bash
ffmpeg -i master.mov \
  -vf "scale=1280:-2" \
  -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p \
  -movflags +faststart \
  -c:a aac -b:a 128k -ac 2 \
  video/master-720p.mp4
```

### Check the output

```bash
ffprobe -v error \
  -show_entries format=duration,size \
  -show_entries stream=codec_name,width,height,r_frame_rate \
  -of default=noprint_wrappers=1 video/master.mp4
```

Check `+faststart`:

```bash
python3 - <<'PY'
from pathlib import Path
b = Path('video/master.mp4').read_bytes()
moov = b.find(b'moov')
mdat = b.find(b'mdat')
print('faststart' if moov != -1 and (mdat == -1 or moov < mdat) else 'NO faststart')
PY
```

If the result is `NO faststart`, rebuild with `-movflags +faststart`.

## 3. GitHub limits

| Item | Limit |
|---|---|
| Single file in a repository | 100 MB hard limit |
| Large-file warning | 50 MB |
| GitHub Pages site size | 1 GB |
| File in GitHub Releases | 2 GB |

### Option A: master under 100 MB

Commit `video/master.mp4` to the repository. This is the simplest option.

### Option B: master over 100 MB

Use **GitHub Releases**:

1. Open the repository and go to **Releases -> Create a new release**.
2. Upload `master.mp4` as a release asset.
3. Copy the direct asset URL.
4. In `index.html`, replace:

```html
data-master-src="video/master.mp4"
```

with:

```html
data-master-src="https://github.com/<USERNAME>/<REPO>/releases/download/v1.0/master.mp4"
```

5. Make sure the host sends CORS headers if the site and the video are on different domains.

### Option C: external hosting

Use Cloudflare R2, Bunny Stream, Mux, Backblaze B2 with a CDN, or any host that provides a direct URL and CORS. Replace `data-master-src` the same way as in Option B.

### Git LFS

GitHub Pages does not dependably serve LFS objects. A player may receive a text pointer instead of the video. Do not use LFS for a file that must play in the browser. LFS is fine for storing a master in the repository, but the site should use Releases or external hosting.

## 4. Subtitles and chapters

- `script.srt` — scripted subtitles. The first timecode is `00:00:00,000`, the last is `00:07:00,000`.
- `subtitles.vtt` — the browser version of the same subtitles.
- `chapters.vtt` — seven chapters.

After the real recording, re-time the subtitles to the actual voice track. Keep the pauses: in SRT, they are blank lines between cues.

Validation:

```bash
python3 validate.py
```

## 5. Poster

`video/poster.jpg` is 1280x720. Replace it with a real frame:

```bash
ffmpeg -i video/master.mp4 -ss 00:00:12 -frames:v 1 -q:v 3 video/poster.jpg
```

`-q:v 3` keeps the poster small and sharp. The player already points to `video/poster.jpg` in `index.html`.

## 6. Player test

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` and check:

- [ ] video plays;
- [ ] chapters switch;
- [ ] subtitles turn on and off;
- [ ] the 16:9 layout works on a phone;
- [ ] the demo clip plays when the master is absent;
- [ ] the master plays when it is present;
- [ ] SRT and VTT download correctly.

## 7. Pre-publish checklist

- [ ] Master is 7:00, 16:9, 24 fps.
- [ ] `+faststart` is present.
- [ ] Audio is AAC, not missing.
- [ ] Poster is updated.
- [ ] Subtitles are re-timed to the real voice track.
- [ ] Names, phone numbers, tokens, and order details are blurred.
- [ ] Every unverified number is labeled **«пример»**.
- [ ] `python3 validate.py` passes.
- [ ] GitHub Pages is enabled.
