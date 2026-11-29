# Haajari Voice AI — Video Production Studio

Editable Remotion source code and deliverables for the **Haajari Voice AI — Speak. Manage. Build.** product demonstration video.

## Specifications
- **Resolution:** 1920 × 1080 (Full HD, 16:9)
- **Frame Rate:** 30 FPS (`4080 frames` / `136.00s`)
- **Video / Audio:** H.264 MP4 + AAC
- **Narration:** Original user voice recording (`WhatsApp Audio 2026-11-29 at 2.32.38 PM.aac`), gently noise-reduced & normalized (`public/audio/narration_clean.wav`), paired with subtle auto-ducked royalty-free background music (`public/audio/bgm_subtle.wav`).

## Deliverables (`./deliverables/`)
- `Haajari-Voice-AI-Demo.mp4` — Final Full HD product demo video
- `Haajari-Voice-AI-Thumbnail.png` — 1280 × 720 YouTube thumbnail
- `transcript.md` — Timestamped narration transcript
- `subtitles.srt` — Synchronized SRT subtitles (English + Hindi Devanagari + English translation)
- `storyboard.md` — Audio-driven scene-by-scene storyboard
- `../public/captures/` — Real Playwright screenshots of the live Haajari Voice AI app

## Rendering Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Preview in Remotion Studio (interactive):**
   ```bash
   npx remotion studio src/index.ts
   ```

3. **Render Final Full HD MP4:**
   ```bash
   npx remotion render src/index.ts HaajariDemo deliverables/Haajari-Voice-AI-Demo.mp4 --codec=h264 --audio-codec=aac --browser-executable="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
   ```

4. **Render YouTube Thumbnail:**
   ```bash
   npx remotion still src/index.ts HaajariThumbnail deliverables/Haajari-Voice-AI-Thumbnail.png --browser-executable="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
   ```

5. **Re-capture Live Website Screens (requires app running on `http://localhost:5173`):**
   ```bash
   node scripts/capture_demo.mjs
   ```
