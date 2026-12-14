import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import AudioPlayer from './AudioPlayer.jsx';

import BotanicalScene from './three/BotanicalScene.jsx';

function detectWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unknown 3D scene error' };
  }

  componentDidCatch(error, info) {
    console.error('Midnight Blooms 3D Scene Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function MidnightBloomsApp() {
  const [webglSupported] = useState(() => detectWebGL());
  const [viewport, setViewport] = useState(() => {
    if (typeof window === 'undefined') return { isMobile: true, isTablet: false };
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      isMobile: w <= 768 || (h <= 500 && w <= 960),
      isTablet: w > 768 && w <= 1100,
    };
  });
  const isMobile = viewport.isMobile;
  const [revealed, setRevealed] = useState(false);
  const [entered, setEntered] = useState(true);
  const [studyIndex, setStudyIndex] = useState(0);
  const [activeFlower, setActiveFlower] = useState(null);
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
    lily3: false,
    lily4: false,
    lily5: false,
  });

  const audioRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({
        isMobile: w <= 768 || (h <= 500 && w <= 960),
        isTablet: w > 768 && w <= 1100,
      });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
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

  const handlePlaybackUpdate = useCallback(({ isPlaying, needsGesture }) => {
    if (needsGesture) {
      setEntered(false);
    } else if (isPlaying) {
      setEntered(true);
    }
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
              dpr={isMobile ? [1, 1.35] : [1, 1.5]}
              camera={{ fov: 36, near: 0.1, far: 30, position: [0, 0.5, 6.4] }}
              gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.06,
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

      {/* Subtle studio vignette & 35mm darkroom grain */}
      <div className="vignette-overlay" aria-hidden="true" />
      <div className="film-grain-overlay" aria-hidden="true" />

      {/* Minimal Entry Music Curtain when browser blocks unmuted autoplay */}
      {!entered && (
        <button
          type="button"
          className="entry-curtain"
          onClick={() => {
            setEntered(true);
            handleFirstInteract();
          }}
          aria-label="Enter Midnight Blooms and begin music"
        >
          <span className="entry-ring" aria-hidden="true" />
          <span className="entry-label">Enter</span>
        </button>
      )}

      {/* Opening pure-black fade veil */}
      {webglSupported && (
        <div className={`opening-veil ${revealed ? 'is-revealed' : ''}`} aria-hidden="true">
          {!revealed && <span className="loading-breath" />}
        </div>
      )}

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
