# Air Piano — Web version

Browser-based hand-chord player using MediaPipe Hands.

## Files
- `index.html` — main UI
- `styles.css` — styling
- `script.js` — hand tracking + audio logic
- `chords/*.wav` — place your chord files here:
  - `Em.wav` (index finger)
  - `d.wav` (middle finger)
  - `c.wav` (ring finger)

## Run locally
1. Serve the folder (recommended: local static server).
   - Python 3: `python -m http.server 8000`
   - Then open `http://localhost:8000` in Chrome/Edge/Firefox.
2. Click **Start Camera** and allow webcam access.
3. Raise fingers to play chords.

## Deploy to Vercel
1. Push this repo to GitHub.
2. Go to https://vercel.com → Import Project → select your GitHub repo.
3. For a plain static site, leave build settings empty (Vercel will detect static).
4. Deploy. The site will be live on a Vercel URL.

Note: Browser requires HTTPS to access the camera. Vercel provides HTTPS automatically.
