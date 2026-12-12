import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import AudioPlayer from './AudioPlayer.jsx';

const BotanicalScene = lazy(() => import('./three/BotanicalScene.jsx'));

function detectWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Exact synced chorus & verse cues matched to ixw_bLVUL34 (272s music video)
const LYRIC_CUES = [
  // Verse 1
  { start: 37.4, end: 39.5, line: 'Got a date plan, this mindset' },
  { start: 39.5, end: 40.6, line: "Maybe it's right" },
  { start: 40.6, end: 42.6, line: 'At the right place, and right time' },
  { start: 42.6, end: 43.9, line: 'Maybe tonight' },
  { start: 43.9, end: 45.7, line: 'And the whisper or handshake' },
  { start: 45.7, end: 46.8, line: 'Sending a sign' },
  { start: 46.8, end: 48.7, line: 'Wanna make out and kiss hard' },
  { start: 48.7, end: 50.3, line: 'Wait, nevermind' },
  { start: 50.3, end: 52.0, line: 'Late night in passing' },
  { start: 52.0, end: 55.1, line: "Mention it, flip to her best friend, it's nothing" },
  { start: 55.1, end: 58.2, line: 'Maybe it slipped, but the slip turns to terror' },
  { start: 58.2, end: 61.2, line: "And a crush to light, then she walked in, he froze up" },
  { start: 61.2, end: 62.7, line: "Believe it's the fright" },
  { start: 62.7, end: 65.8, line: "It's cute in a way 'til you cannot speak" },
  { start: 65.8, end: 69.0, line: 'And you leave to have a cigarette, knees get weak' },
  { start: 69.0, end: 72.0, line: 'Escape was just a nod and a casual wave' },
  { start: 72.0, end: 75.2, line: 'Obsessed about it, heavy for the next two days' },
  { start: 75.2, end: 78.4, line: "It's only just a crush, it'll go away" },
  { start: 78.4, end: 81.5, line: "It's just like all the others, it'll go away" },
  { start: 81.5, end: 84.6, line: "Or maybe this is danger, and you just don't know" },
  { start: 84.6, end: 88.2, line: 'You pray it all away, but it continues to grow' },
  // First Chorus (starts at 88.62s)
  { start: 88.4, end: 91.2, line: 'I want to hold you close' },
  { start: 91.2, end: 94.5, line: 'Skin pressed against me tight' },
  { start: 94.5, end: 97.6, line: 'Lie still, and close your eyes, girl' },
  { start: 97.6, end: 101.0, line: 'So lovely, it feels so right' },
  { start: 101.0, end: 104.1, line: 'I want to hold you close' },
  { start: 104.1, end: 106.9, line: 'Soft breath, beating heart' },
  { start: 106.9, end: 110.4, line: 'As I whisper in your ear' },
  { start: 110.4, end: 115.2, line: 'I want to fucking tear you apart' },
  // Verse 2
  { start: 125.4, end: 128.5, line: 'Then he walked up and told her' },
  { start: 128.5, end: 131.8, line: 'And they talked and looked away a lot, doing the dance' },
  { start: 131.8, end: 135.2, line: 'Her hand brushed up against his, she left it there' },
  { start: 135.2, end: 137.9, line: 'Told him how she felt, and then they locked in a stare' },
  { start: 137.9, end: 141.2, line: 'They took a step back, thought about it, what should they do?' },
  { start: 141.2, end: 144.1, line: "Cause there's always repercussions when you're dating in school" },
  { start: 144.1, end: 147.5, line: 'But their lips met, and reservations started to pass' },
  { start: 147.5, end: 150.6, line: 'Whether this was just an evening or a thing that would last' },
  { start: 150.6, end: 153.6, line: 'Either way he wanted her, and this was bad' },
  { start: 153.6, end: 157.1, line: 'Wanted to do things to her, it was making him crazy' },
  { start: 157.1, end: 159.8, line: 'Now a little crush turned into a like' },
  { start: 159.8, end: 163.3, line: 'And now he wants to grab her by the hair and tell her' },
  // Second Chorus (starts at 163.46s)
  { start: 163.3, end: 166.8, line: 'I want to hold you close' },
  { start: 166.8, end: 170.0, line: 'Skin pressed against me tight' },
  { start: 170.0, end: 173.1, line: 'Lie still, and close your eyes, girl' },
  { start: 173.1, end: 176.2, line: 'So lovely, it feels so right' },
  { start: 176.2, end: 179.3, line: 'I want to hold you close' },
  { start: 179.3, end: 182.3, line: 'Soft breath, beating heart' },
  { start: 182.3, end: 185.7, line: 'As I whisper in your ear' },
  { start: 185.7, end: 190.8, line: 'I want to fucking tear you apart' },
  // Final Chorus / Outro (starts at 233.23s)
  { start: 233.0, end: 236.0, line: 'I want to hold you close' },
  { start: 236.0, end: 239.0, line: 'Skin pressed against me tight' },
  { start: 239.0, end: 241.8, line: 'Lie still, and close your eyes, girl' },
  { start: 241.8, end: 245.1, line: 'So lovely, it feels so right' },
  { start: 245.1, end: 248.2, line: 'I want to hold you close' },
  { start: 248.2, end: 251.4, line: 'Soft breath, beating heart' },
  { start: 251.4, end: 254.9, line: 'As I whisper in your ear' },
  { start: 254.9, end: 258.3, line: 'I want to fucking tear you apart' },
  { start: 258.3, end: 261.0, line: 'I want to hold you close' },
  { start: 261.0, end: 264.0, line: 'Skin pressed against me tight' },
  { start: 264.0, end: 267.2, line: 'Lie still, and close your eyes, girl' },
  { start: 267.2, end: 270.2, line: 'So lovely, it feels so right' },
  { start: 270.2, end: 273.0, line: 'I want to hold you close' },
];

export default function MidnightBloomsApp() {
  const [webglSupported] = useState(() => detectWebGL());
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : true
  );
  const [revealed, setRevealed] = useState(false);
  const [studyIndex, setStudyIndex] = useState(0);
  const [activeFlower, setActiveFlower] = useState(null);
  const [lyricState, setLyricState] = useState({ key: null, line: '', fadingOut: false });
  const [bloomedFlowers, setBloomedFlowers] = useState({
    calla: false,
    calla2: false,
    rose: false,
    rose2: false,
    rose3: false,
    rose4: false,
    iris: false,
    iris2: false,
    lily: false,
    lily2: false,
  });

  const audioRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleFirstInteract = useCallback(() => {
    audioRef.current?.initiateOnFirstInteraction?.();
  }, []);

  const handleSelectFlower = useCallback((flowerId) => {
    setActiveFlower((prev) => (prev === flowerId ? null : flowerId));
    setBloomedFlowers((prev) => ({
      ...prev,
      [flowerId]: !prev[flowerId],
    }));
  }, []);

  const handleSceneCreated = useCallback(() => {
    // Allow one frame to settle before starting the pure-black opening fade
    requestAnimationFrame(() => {
      setRevealed(true);
    });
  }, []);

  const handlePlaybackUpdate = useCallback(({ isPlaying, currentTime }) => {
    if (!isPlaying) {
      setLyricState((prev) => (prev.line ? { key: null, line: '', fadingOut: false } : prev));
      return;
    }
    const cue = LYRIC_CUES.find((c) => currentTime >= c.start && currentTime < c.end);
    if (!cue) {
      setLyricState((prev) => (prev.line ? { key: null, line: '', fadingOut: false } : prev));
      return;
    }
    const fadingOut = cue.end - currentTime <= 0.42;
    setLyricState((prev) => {
      if (prev.key === cue.start && prev.fadingOut === fadingOut) return prev;
      return { key: cue.start, line: cue.line, fadingOut };
    });
  }, []);

  const fallbackView = (
    <div className="webgl-fallback">
      <p className="inscription-text">Even time shall have no dominion over these.</p>
      <p className="fallback-notice">
        Interactive 3D botanical sculpture requires a WebGL-capable device or browser.
      </p>
    </div>
  );

  return (
    <main
      className="exhibition-stage"
      onClick={handleFirstInteract}
    >
      {webglSupported ? (
        <SceneErrorBoundary fallback={fallbackView}>
          <div className="canvas-layer">
            <Canvas
              shadows
              dpr={isMobile ? [1, 1.75] : [1, 2]}
              camera={{ fov: 36, near: 0.1, far: 30, position: [0, 0.5, 6.4] }}
              gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.02,
              }}
              onCreated={handleSceneCreated}
            >
              <Suspense fallback={null}>
                <BotanicalScene
                  studyIndex={studyIndex}
                  bloomedFlowers={bloomedFlowers}
                  activeFlower={activeFlower}
                  onSelectFlower={handleSelectFlower}
                  onFirstInteract={handleFirstInteract}
                  isMobile={isMobile}
                  revealed={revealed}
                />
              </Suspense>
            </Canvas>
          </div>
        </SceneErrorBoundary>
      ) : (
        fallbackView
      )}

      {/* Subtle studio vignette */}
      <div className="vignette-overlay" aria-hidden="true" />

      {/* Opening pure-black fade veil */}
      {webglSupported && (
        <div className={`opening-veil ${revealed ? 'is-revealed' : ''}`} aria-hidden="true">
          {!revealed && <span className="loading-breath" />}
        </div>
      )}

      {/* Synchronized lyric line drifting above the inscription with fade-in / fade-out */}
      <div className={`lyric-layer ${lyricState.line ? 'is-active' : ''}`} aria-live="polite">
        {lyricState.line && (
          <p
            key={lyricState.key}
            className={`lyric-line ${lyricState.fadingOut ? 'is-fading-out' : ''}`}
          >
            {lyricState.line}
          </p>
        )}
      </div>

      {/* Quiet literary inscription beneath the flower composition */}
      <div className={`inscription-layer ${revealed || !webglSupported ? 'is-visible' : ''}`}>
        <p className="inscription-text">Even time shall have no dominion over these.</p>
      </div>

      {/* Discreet floral composition study switcher */}
      {webglSupported && (
        <div
          className={`study-dots ${revealed ? 'is-visible' : ''}`}
          role="group"
          aria-label="Floral composition angle"
        >
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`study-dot ${studyIndex === idx ? 'is-active' : ''}`}
              onClick={() => {
                handleFirstInteract();
                setStudyIndex(idx);
              }}
              aria-label={`Composition study ${idx + 1}`}
            />
          ))}
        </div>
      )}

      {/* Discreet Tear You Apart audio control */}
      <AudioPlayer ref={audioRef} onPlaybackUpdate={handlePlaybackUpdate} />
    </main>
  );
}
