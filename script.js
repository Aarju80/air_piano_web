// script.js
// Browser version of Air Piano using MediaPipe Hands (JS) and simple HTMLAudio playback.

// --- UI elements
const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('output');
const canvasCtx = canvasElement.getContext('2d');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const ledIndex = document.getElementById('led-index');
const ledMiddle = document.getElementById('led-middle');
const ledRing = document.getElementById('led-ring');

// --- Audio: change file paths if you placed them elsewhere
const chords = {
  index: new Audio('chords/Em.wav'),    // index -> Em
  middle: new Audio('chords/d.wav'),    // middle -> D
  ring: new Audio('chords/c.wav'),      // ring -> C
};

// Ensure audio can be replayed quickly
Object.values(chords).forEach(a => { a.preload = 'auto'; a.load(); });

// Track previous finger states to detect rising edge
let prev = { index:false, middle:false, ring:false };

// Simple rate limiting to avoid rapid retrigger; in ms
const retriggerCooldown = 300;
let lastPlayedAt = { index:0, middle:0, ring:0 };

// Helper: play a chord safely
function playChord(name) {
  const audio = chords[name];
  if (!audio) return;
  const now = Date.now();
  if (now - lastPlayedAt[name] < retriggerCooldown) return;
  try {
    audio.currentTime = 0;
    const prom = audio.play();
    if (prom && prom.catch) prom.catch(e => { /* autoplay blocked? user must interact */ });
  } catch (e) {
    console.warn('audio play failed', e);
  }
  lastPlayedAt[name] = now;
  console.log('Playing', name);
}

// Update LED UI
function setLed(ledEl, on, label) {
  const chordLabels = {
    'led-index': 'Em',
    'led-middle': 'D',
    'led-ring': 'C'
  };
  const chordName = chordLabels[ledEl.id];
  ledEl.innerHTML = `${label}<span>${chordName}</span>`;
  if (on) {
    ledEl.classList.add('active');
    ledEl.classList.remove('off');
  } else {
    ledEl.classList.remove('active');
    ledEl.classList.add('off');
  }
}

// Finger up test: compare tip.y < pip.y (MediaPipe coords: y increases downward)
function fingerUp(landmarks, tipIdx, pipIdx) {
  if (!landmarks || landmarks.length <= Math.max(tipIdx, pipIdx)) return false;
  return landmarks[tipIdx].y < landmarks[pipIdx].y;
}

// MediaPipe Hands setup
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.5
});

hands.onResults(onResults);

// Camera helper (from MediaPipe)
let camera = null;

// Called on each processed result
function onResults(results) {
  // Resize canvas to match video
  canvasElement.width = videoElement.videoWidth;
  canvasElement.height = videoElement.videoHeight;

  // Draw the input image
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    for (const landmarks of results.multiHandLandmarks) {
      // Draw connections and landmarks with custom colors
      drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#00d9ff', lineWidth: 3});
      drawLandmarks(canvasCtx, landmarks, {color: '#b794f6', lineWidth: 2, radius: 4});

      // Detect fingers state (index, middle, ring)
      const isIndexUp = fingerUp(landmarks, 8, 6);
      const isMiddleUp = fingerUp(landmarks, 12, 10);
      const isRingUp = fingerUp(landmarks, 16, 14);

      // Play on rising edge (was false, now true)
      if (isIndexUp && !prev.index) { playChord('index'); }
      if (isMiddleUp && !prev.middle) { playChord('middle'); }
      if (isRingUp && !prev.ring) { playChord('ring'); }

      // Update prev states
      prev.index = isIndexUp;
      prev.middle = isMiddleUp;
      prev.ring = isRingUp;

      // Update UI LEDs
      setLed(ledIndex, isIndexUp, `Index Finger`);
      setLed(ledMiddle, isMiddleUp, `Middle Finger`);
      setLed(ledRing, isRingUp, `Ring Finger`);
    }
    statusEl.textContent = '🎵 Hand detected — Play some music!';
  } else {
    statusEl.textContent = '👋 Show your hand to the camera';
    // reset UI and prev
    setLed(ledIndex, false, 'Index Finger');
    setLed(ledMiddle, false, 'Middle Finger');
    setLed(ledRing, false, 'Ring Finger');
    prev.index = prev.middle = prev.ring = false;
  }

  canvasCtx.restore();
}

// Start camera when user clicks (helps autoplay audio policies)
startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  statusEl.textContent = '📹 Starting camera... (allow camera access)';
  try {
    camera = new Camera(videoElement, {
      onFrame: async () => {
        await hands.send({image: videoElement});
      },
      width: 1280,
      height: 720
    });
    camera.start();
    statusEl.textContent = '✨ Camera started — Show your hand!';
  } catch (err) {
    console.error('Camera start failed', err);
    statusEl.textContent = '❌ Failed to start camera: ' + (err.message || err);
    startBtn.disabled = false;
  }
});

// Helpful: automatically enable start if page gets a user gesture (click anywhere)
document.addEventListener('click', () => { if (!camera) startBtn.disabled = false; }, { once: true });

// Inform user to interact on load (for autoplay audio)
window.addEventListener('load', () => {
  statusEl.textContent = '🎹 Click "Start Camera" to begin playing';
});