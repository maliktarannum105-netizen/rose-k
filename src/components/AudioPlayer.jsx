import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

// Primary: exact URL requested by user (https://youtu.be/ixw_bLVUL34?si=5s5crAEs6T-b47wn)
// Starts right at the iconic chorus hook (01:28 / 88s in the 272s music video)
const PRIMARY_YOUTUBE_ID = 'ixw_bLVUL34';
const FALLBACK_TOPIC_ID = 'evCWqezmbFw';
const LOCAL_LICENSED_AUDIO_PATH = '/audio/tear-you-apart.mp3';
const HOOK_START_SECONDS = 88;

let ytApiPromise = null;
function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      resolve(window.YT);
    };
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('YouTube IFrame API unavailable'));
      document.head.appendChild(tag);
    }
    setTimeout(() => {
      if (!(window.YT && window.YT.Player)) {
        reject(new Error('YouTube IFrame API timed out'));
      }
    }, 9000);
  });

  return ytApiPromise;
}

const AudioPlayer = forwardRef(function AudioPlayer({ onPlaybackUpdate }, ref) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [showVolume, setShowVolume] = useState(false);
  const [sourceMode, setSourceMode] = useState('loading'); // 'local' | 'youtube' | 'unavailable' | 'loading'
  const [statusMessage, setStatusMessage] = useState('');

  const ytPlayerRef = useRef(null);
  const ytContainerRef = useRef(null);
  const localAudioRef = useRef(null);
  const fadeTimerRef = useRef(null);
  const rafSyncRef = useRef(null);
  const volumeRef = useRef(0.75);
  const userPausedRef = useRef(false);
  const hasConfirmedPlayingRef = useRef(false);
  const hasSoughtHookRef = useRef(false);
  const pendingFadeRef = useRef(false);
  const triedFallbackRef = useRef(false);
  const isBufferingRef = useRef(false);
  const activeVideoIdRef = useRef(PRIMARY_YOUTUBE_ID);
  const syncAnchorRef = useRef({ ytTime: 0, perfTime: 0, lastRawYtTime: -1 });

  volumeRef.current = volume;

  const clearFade = () => {
    if (fadeTimerRef.current) {
      clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  };

  const fadeToTargetVolume = useCallback((mode) => {
    clearFade();
    const target = volumeRef.current;
    const durationMs = 2600;
    const steps = 26;
    let step = 0;

    if (mode === 'local' && localAudioRef.current) {
      localAudioRef.current.volume = 0;
    } else if (mode === 'youtube' && ytPlayerRef.current?.setVolume) {
      ytPlayerRef.current.setVolume(0);
    }

    fadeTimerRef.current = setInterval(() => {
      step += 1;
      const progress = Math.min(1, step / steps);
      const eased = progress * progress * (3 - 2 * progress);
      const v = target * eased;

      if (mode === 'local' && localAudioRef.current) {
        localAudioRef.current.volume = v;
      } else if (mode === 'youtube' && ytPlayerRef.current?.setVolume) {
        ytPlayerRef.current.setVolume(Math.round(v * 100));
      }

      if (progress >= 1) {
        clearFade();
      }
    }, durationMs / steps);
  }, []);

  // Notify parent of playback / gesture state changes
  useEffect(() => {
    onPlaybackUpdate?.({
      isPlaying,
      currentTime: 0,
      needsGesture,
      videoId: activeVideoIdRef.current,
    });
  }, [isPlaying, needsGesture, onPlaybackUpdate]);

  useEffect(() => {
    let cancelled = false;

    async function initAudioSource() {
      try {
        const res = await fetch(LOCAL_LICENSED_AUDIO_PATH, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (!cancelled && res.ok && contentType.startsWith('audio/')) {
          const audio = new Audio(LOCAL_LICENSED_AUDIO_PATH);
          audio.loop = true;
          audio.preload = 'auto';
          audio.currentTime = HOOK_START_SECONDS;
          audio.volume = 0;
          localAudioRef.current = audio;
          setSourceMode('local');
          // Attempt immediate autoplay on load
          audio
            .play()
            .then(() => {
              if (cancelled) return;
              hasConfirmedPlayingRef.current = true;
              hasSoughtHookRef.current = true;
              setIsPlaying(true);
              setNeedsGesture(false);
              fadeToTargetVolume('local');
            })
            .catch(() => {
              if (!cancelled) setNeedsGesture(true);
            });
          return;
        }
      } catch {
        // Optional local file not present; continue to YouTube embed
      }

      try {
        const YT = await loadYouTubeIframeAPI();
        if (cancelled || !ytContainerRef.current) return;

        ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
          videoId: PRIMARY_YOUTUBE_ID,
          height: '200',
          width: '200',
          playerVars: {
            autoplay: 1,
            start: HOOK_START_SECONDS,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              setSourceMode('youtube');
              // Attempt immediate unmuted playback from the main hook on page load
              pendingFadeRef.current = true;
              event.target.unMute?.();
              event.target.setVolume?.(0);
              event.target.seekTo?.(HOOK_START_SECONDS, true);
              event.target.playVideo?.();

              // If browser autoplay policy blocks unmuted start, arm gesture prompt
              setTimeout(() => {
                if (!cancelled && !hasConfirmedPlayingRef.current && !userPausedRef.current) {
                  setNeedsGesture(true);
                }
              }, 900);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === YT.PlayerState.PLAYING) {
                isBufferingRef.current = false;
                hasConfirmedPlayingRef.current = true;
                hasSoughtHookRef.current = true;
                const rawTime = ytPlayerRef.current?.getCurrentTime?.() || HOOK_START_SECONDS;
                syncAnchorRef.current = {
                  ytTime: rawTime,
                  perfTime: performance.now(),
                  lastRawYtTime: rawTime,
                };
                setNeedsGesture(false);
                setIsPlaying(true);
                if (pendingFadeRef.current) {
                  pendingFadeRef.current = false;
                  fadeToTargetVolume('youtube');
                }
              } else if (event.data === YT.PlayerState.BUFFERING) {
                isBufferingRef.current = true;
              } else if (event.data === YT.PlayerState.PAUSED) {
                isBufferingRef.current = false;
                pendingFadeRef.current = false;
                setIsPlaying(false);
              } else if (event.data === YT.PlayerState.ENDED) {
                isBufferingRef.current = true;
                syncAnchorRef.current = { ytTime: HOOK_START_SECONDS, perfTime: performance.now(), lastRawYtTime: -1 };
                ytPlayerRef.current?.seekTo?.(HOOK_START_SECONDS, true);
                ytPlayerRef.current?.playVideo?.();
              }
            },
            onError: (event) => {
              if (cancelled) return;
              if (
                !triedFallbackRef.current &&
                (event.data === 101 || event.data === 150) &&
                ytPlayerRef.current?.cueVideoById
              ) {
                triedFallbackRef.current = true;
                activeVideoIdRef.current = FALLBACK_TOPIC_ID;
                syncAnchorRef.current = { ytTime: HOOK_START_SECONDS, perfTime: performance.now(), lastRawYtTime: -1 };
                ytPlayerRef.current.loadVideoById({
                  videoId: FALLBACK_TOPIC_ID,
                  startSeconds: HOOK_START_SECONDS,
                });
                return;
              }
              pendingFadeRef.current = false;
              setSourceMode('unavailable');
              setStatusMessage('Licensed stream unavailable in this browser/network');
              setIsPlaying(false);
            },
          },
        });
      } catch {
        if (!cancelled) {
          setSourceMode('unavailable');
          setStatusMessage('Licensed stream unavailable offline');
        }
      }
    }

    initAudioSource();

    return () => {
      cancelled = true;
      clearFade();
      if (rafSyncRef.current) cancelAnimationFrame(rafSyncRef.current);
      if (localAudioRef.current) {
        localAudioRef.current.pause();
        localAudioRef.current = null;
      }
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
      }
    };
  }, [fadeToTargetVolume]);

  const startPlayback = useCallback(() => {
    if (sourceMode === 'local' && localAudioRef.current) {
      if (!hasSoughtHookRef.current) {
        localAudioRef.current.currentTime = HOOK_START_SECONDS;
        hasSoughtHookRef.current = true;
      }
      localAudioRef.current
        .play()
        .then(() => {
          hasConfirmedPlayingRef.current = true;
          setNeedsGesture(false);
          setIsPlaying(true);
          fadeToTargetVolume('local');
        })
        .catch(() => {
          setIsPlaying(false);
        });
      return true;
    }

    if (sourceMode === 'youtube' && ytPlayerRef.current?.playVideo) {
      pendingFadeRef.current = true;
      ytPlayerRef.current.unMute?.();
      ytPlayerRef.current.setVolume?.(0);
      if (!hasSoughtHookRef.current) {
        hasSoughtHookRef.current = true;
        ytPlayerRef.current.seekTo?.(HOOK_START_SECONDS, true);
      }
      ytPlayerRef.current.playVideo();
      return true;
    }

    return false;
  }, [sourceMode, fadeToTargetVolume]);

  const pausePlayback = useCallback(() => {
    clearFade();
    pendingFadeRef.current = false;
    if (sourceMode === 'local' && localAudioRef.current) {
      localAudioRef.current.pause();
    } else if (sourceMode === 'youtube' && ytPlayerRef.current?.pauseVideo) {
      ytPlayerRef.current.pauseVideo();
    }
    setIsPlaying(false);
  }, [sourceMode]);

  useEffect(() => {
    const handleNativeGesture = (e) => {
      if (e?.target?.closest?.('.audio-control-wrap')) return;
      if (hasConfirmedPlayingRef.current || userPausedRef.current) return;
      startPlayback();
    };

    window.addEventListener('click', handleNativeGesture, { capture: true });
    window.addEventListener('touchend', handleNativeGesture, { capture: true, passive: true });
    return () => {
      window.removeEventListener('click', handleNativeGesture, { capture: true });
      window.removeEventListener('touchend', handleNativeGesture, { capture: true });
    };
  }, [startPlayback]);

  useImperativeHandle(
    ref,
    () => ({
      initiateOnFirstInteraction() {
        if (hasConfirmedPlayingRef.current || userPausedRef.current) return false;
        return startPlayback();
      },
    }),
    [startPlayback]
  );

  const togglePlay = (e) => {
    e.stopPropagation();
    if (sourceMode === 'unavailable' || sourceMode === 'loading') {
      setShowVolume((prev) => !prev);
      return;
    }
    if (isPlaying) {
      userPausedRef.current = true;
      pausePlayback();
    } else {
      userPausedRef.current = false;
      startPlayback();
    }
  };

  const handleVolumeChange = (e) => {
    const next = parseFloat(e.target.value);
    setVolume(next);
    clearFade();
    if (sourceMode === 'local' && localAudioRef.current) {
      localAudioRef.current.volume = next;
    } else if (sourceMode === 'youtube' && ytPlayerRef.current?.setVolume) {
      ytPlayerRef.current.setVolume(Math.round(next * 100));
    }
  };

  return (
    <div
      className="audio-control-wrap"
      onMouseEnter={() => setShowVolume(true)}
      onMouseLeave={() => setShowVolume(false)}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="yt-hidden-frame" aria-hidden="true">
        <div ref={ytContainerRef} />
      </div>

      {showVolume && (
        <div className="audio-popover">
          {sourceMode === 'unavailable' ? (
            <span className="audio-status-note">{statusMessage}</span>
          ) : (
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={volume}
              onChange={handleVolumeChange}
              aria-label="Volume"
              className="audio-volume-slider"
            />
          )}
        </div>
      )}

      <button
        type="button"
        onClick={togglePlay}
        className={`audio-btn ${isPlaying ? 'is-playing' : ''} ${needsGesture ? 'needs-gesture' : ''}`}
        aria-label={
          sourceMode === 'unavailable'
            ? 'Tear You Apart audio unavailable'
            : isPlaying
              ? 'Pause Tear You Apart by She Wants Revenge'
              : 'Play Tear You Apart by She Wants Revenge'
        }
        title="Tear You Apart — She Wants Revenge"
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          {isPlaying ? (
            <>
              <line x1="4.5" y1="3" x2="4.5" y2="11" stroke="currentColor" strokeWidth="1.15" />
              <line x1="9.5" y1="3" x2="9.5" y2="11" stroke="currentColor" strokeWidth="1.15" />
            </>
          ) : (
            <polygon points="4.2,2.6 11.2,7 4.2,11.4" stroke="currentColor" strokeWidth="1.1" fill="none" />
          )}
        </svg>
        <span className="audio-track-label">
          {needsGesture ? 'Tap to listen' : 'Tear You Apart'}
        </span>
        <span className="audio-bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </button>
    </div>
  );
});

export default AudioPlayer;
