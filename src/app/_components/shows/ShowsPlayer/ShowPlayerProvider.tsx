'use client';

import Script from 'next/script';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { ReleaseTrackItem } from '@/app/_utilities/releaseTracks';
import type { Show } from '@/payload/payload-types';
import { embedUrlWithAutoplay } from '@/utilities/showEmbed';

import { createEmbedController, type EmbedController } from './embedController';
import {
  markEmbedScriptFailed,
  markEmbedScriptReady,
} from './embedScriptRegistry';
import {
  type PlayerCurrent,
  type ShowListItem,
  toShowListItem,
} from './showDisplay';

type ShowPlayerContextValue = {
  current: PlayerCurrent | null;
  playing: boolean;
  ready: boolean;
  position: number;
  duration: number;
  loadError: string | null;
  playShow: (item: ShowListItem) => void;
  playTrack: (item: ReleaseTrackItem) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
};

const ShowPlayerContext = createContext<ShowPlayerContextValue | null>(null);

export function useShowPlayer(): ShowPlayerContextValue {
  const value = useContext(ShowPlayerContext);
  if (!value) {
    throw new Error('useShowPlayer must be used within ShowPlayerProvider');
  }
  return value;
}

function stopHtmlAudio(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
}

function audioSourceMatches(
  audio: HTMLAudioElement,
  url: string,
): boolean {
  try {
    return new URL(url, window.location.origin).href === audio.currentSrc;
  } catch {
    return audio.src === url;
  }
}

export function ShowPlayerProvider({
  children,
  initialShow = null,
}: {
  children: React.ReactNode;
  initialShow?: Show | null;
}) {
  const [current, setCurrent] = useState<PlayerCurrent | null>(() => {
    if (!initialShow) return null;
    return toShowListItem(initialShow);
  });
  const [iframeSrc, setIframeSrc] = useState<string | null>(() => {
    if (!initialShow) return null;
    const item = toShowListItem(initialShow);
    return item?.embedUrl ?? null;
  });
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedEmbedUrl, setLoadedEmbedUrl] = useState<string | null>(null);

  const autoplayOnReadyRef = useRef(false);
  const trackAutoplayRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const controllerRef = useRef<EmbedController | null>(null);

  const showCurrent =
    current?.kind === 'show' ? current : null;

  useLayoutEffect(() => {
    document.documentElement.style.setProperty(
      '--nav-player',
      current ? '2.75rem' : '0px',
    );
  }, [current]);

  useEffect(() => {
    if (current?.kind !== 'show') {
      setReady(false);
      return;
    }

    const item = current;
    const iframe = iframeRef.current;
    if (!iframeSrc || !iframe || loadedEmbedUrl !== iframeSrc) {
      setReady(false);
      return;
    }

    let cancelled = false;
    setReady(false);
    setLoadError(null);
    setPosition(0);
    setDuration(0);
    setPlaying(false);
    controllerRef.current?.dispose();
    controllerRef.current = null;

    async function attach() {
      try {
        const controller = await createEmbedController(iframe, item.platform);
        if (cancelled) {
          controller.dispose();
          return;
        }
        controllerRef.current = controller;
        setReady(true);
        if (autoplayOnReadyRef.current) {
          controller.play();
          setPlaying(true);
          autoplayOnReadyRef.current = false;
        }
        const dur = await controller.getDuration().catch(() => 0);
        if (!cancelled && dur > 0) setDuration(dur);
      } catch (error) {
        if (!cancelled) {
          setReady(false);
          setLoadError(
            error instanceof Error ? error.message : 'Could not load player',
          );
        }
      }
    }

    void attach();

    return () => {
      cancelled = true;
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, [current, loadedEmbedUrl, iframeSrc]);

  useEffect(() => {
    if (current?.kind !== 'track') return;

    const audio = audioRef.current;
    if (!audio) return;

    setReady(true);
    setLoadError(null);
    setPosition(0);
    setDuration(0);

    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) setDuration(audio.duration);
    };
    const onTimeUpdate = () => setPosition(audio.currentTime);
    const onEnded = () => {
      setPlaying(false);
      setPosition(0);
    };
    const onError = () => {
      setLoadError('Could not load audio');
      setPlaying(false);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);

    if (!audioSourceMatches(audio, current.mp3Url)) {
      audio.src = current.mp3Url;
    }

    if (trackAutoplayRef.current) {
      trackAutoplayRef.current = false;
      void audio.play().catch(() => {
        setLoadError('Could not play audio');
        setPlaying(false);
      });
    }

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
    };
  }, [current]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (current?.kind !== 'show' || !ready || !controller) return;

    const applyDuration = (dur: number) => {
      if (dur > 0) setDuration(dur);
    };

    const unsubscribe = controller.subscribe((sample) => {
      setPosition(sample.position);
      applyDuration(sample.duration);
    });

    const interval = window.setInterval(() => {
      void controller
        .getDuration()
        .then(applyDuration)
        .catch(() => {});
      void controller.getPosition().then((pos) => {
        setPosition(pos);
      });
      void controller.getIsPaused().then((paused) => {
        setPlaying(!paused);
      });
    }, 500);

    void controller
      .getDuration()
      .then(applyDuration)
      .catch(() => {});

    return () => {
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [ready, showCurrent?.id, current?.kind]);

  const togglePlay = useCallback(() => {
    if (current?.kind === 'track') {
      const audio = audioRef.current;
      if (!audio) return;
      if (playing) {
        audio.pause();
        setPlaying(false);
        return;
      }
      void audio.play().catch(() => {
        setLoadError('Could not play audio');
        setPlaying(false);
      });
      return;
    }

    const controller = controllerRef.current;
    if (!controller) {
      autoplayOnReadyRef.current = true;
      return;
    }
    if (playing) {
      controller.pause();
      setPlaying(false);
      return;
    }
    controller.play();
    setPlaying(true);
  }, [playing, current?.kind]);

  const seek = useCallback(
    (value: number) => {
      if (current?.kind === 'track') {
        const audio = audioRef.current;
        if (!audio || !ready) return;
        audio.currentTime = value;
        setPosition(value);
        return;
      }

      const controller = controllerRef.current;
      if (!controller || !ready) return;
      controller.seek(value);
      setPosition(value);
    },
    [ready, current?.kind],
  );

  const playShow = useCallback(
    (item: ShowListItem) => {
      stopHtmlAudio(audioRef.current);

      const sameShow =
        current?.kind === 'show' && item.id === current.id;

      if (sameShow && controllerRef.current) {
        controllerRef.current.play();
        setPlaying(true);
        return;
      }

      if (sameShow) {
        autoplayOnReadyRef.current = true;
        return;
      }

      controllerRef.current?.dispose();
      controllerRef.current = null;
      autoplayOnReadyRef.current = true;
      setLoadedEmbedUrl(null);
      setIframeSrc(
        embedUrlWithAutoplay(item.embedUrl, item.platform, true),
      );
      setCurrent(item);
      setPlaying(false);
      setPosition(0);
      setDuration(0);
      setLoadError(null);
    },
    [current],
  );

  const playTrack = useCallback(
    (item: ReleaseTrackItem) => {
      if (!item.mp3Url || !item.href) return;

      controllerRef.current?.dispose();
      controllerRef.current = null;
      setLoadedEmbedUrl(null);
      autoplayOnReadyRef.current = false;

      if (current?.kind === 'track' && current.id === item.id) {
        const audio = audioRef.current;
        if (audio) {
          void audio.play().catch(() => {
            setLoadError('Could not play audio');
            setPlaying(false);
          });
        }
        return;
      }

      stopHtmlAudio(audioRef.current);
      trackAutoplayRef.current = true;
      setCurrent({
        kind: 'track',
        id: item.id,
        title: item.title,
        subtitle: item.artistName,
        mp3Url: item.mp3Url,
        href: item.href,
      });
      setPlaying(false);
      setPosition(0);
      setDuration(0);
      setLoadError(null);
    },
    [current],
  );

  const value: ShowPlayerContextValue = {
    current,
    playing,
    ready,
    position,
    duration,
    loadError,
    playShow,
    playTrack,
    togglePlay,
    seek,
  };

  return (
    <ShowPlayerContext.Provider value={value}>
      {showCurrent?.platform === 'soundcloud' ? (
        <Script
          src="https://w.soundcloud.com/player/api.js"
          strategy="afterInteractive"
          onLoad={() => markEmbedScriptReady('soundcloud')}
          onError={() =>
            markEmbedScriptFailed(
              'soundcloud',
              'Could not load the SoundCloud player script. Try disabling ad blockers for this site.',
            )
          }
        />
      ) : null}
      {showCurrent?.platform === 'mixcloud' ? (
        <Script
          src="https://widget.mixcloud.com/media/js/widgetApi.js"
          strategy="afterInteractive"
          onLoad={() => markEmbedScriptReady('mixcloud')}
          onError={() =>
            markEmbedScriptFailed(
              'mixcloud',
              'Could not load the Mixcloud player script. Try disabling ad blockers for this site.',
            )
          }
        />
      ) : null}
      {children}
      <audio ref={audioRef} preload="none" className="hidden" />
      {showCurrent && iframeSrc ? (
        <iframe
          ref={iframeRef}
          key={iframeSrc}
          title="Show playback"
          src={iframeSrc}
          width={400}
          height={180}
          allow="autoplay; encrypted-media; fullscreen"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none fixed bottom-0 left-0 -z-10 h-[180px] w-[400px] border-0 opacity-0"
          onLoad={(event) => {
            setLoadedEmbedUrl(event.currentTarget.getAttribute('src'));
          }}
        />
      ) : null}
    </ShowPlayerContext.Provider>
  );
}