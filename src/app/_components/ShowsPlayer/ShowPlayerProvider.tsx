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

import type { Show } from '../../../payload/payload-types';
import { createEmbedController, type EmbedController } from './embedController';
import {
  markEmbedScriptFailed,
  markEmbedScriptReady,
} from './embedScriptRegistry';
import { type ShowListItem, toShowListItem } from './showDisplay';

type ShowPlayerContextValue = {
  current: ShowListItem | null;
  playing: boolean;
  ready: boolean;
  position: number;
  duration: number;
  loadError: string | null;
  playShow: (item: ShowListItem) => void;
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

export function ShowPlayerProvider({
  children,
  initialShow = null,
}: {
  children: React.ReactNode;
  initialShow?: Show | null;
}) {
  const [current, setCurrent] = useState<ShowListItem | null>(() =>
    initialShow ? toShowListItem(initialShow) : null,
  );
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedEmbedUrl, setLoadedEmbedUrl] = useState<string | null>(null);

  const autoplayOnReadyRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const controllerRef = useRef<EmbedController | null>(null);

  useLayoutEffect(() => {
    document.documentElement.style.setProperty(
      '--nav-player',
      current ? '2.75rem' : '0px',
    );
  }, [current]);

  useEffect(() => {
    const item = current;
    const iframe = iframeRef.current;
    if (!item?.embedUrl || !iframe || loadedEmbedUrl !== item.embedUrl) {
      setReady(false);
      if (!item?.embedUrl) setLoadError(null);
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
  }, [current, loadedEmbedUrl]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!ready || !controller) return;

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
  }, [ready, current?.id]);

  const togglePlay = useCallback(() => {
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
  }, [playing]);

  const seek = useCallback(
    (value: number) => {
      const controller = controllerRef.current;
      if (!controller || !ready) return;
      controller.seek(value);
      setPosition(value);
    },
    [ready],
  );

  const playShow = useCallback(
    (item: ShowListItem) => {
      if (item.id === current?.id && controllerRef.current) {
        controllerRef.current.play();
        setPlaying(true);
        return;
      }
      autoplayOnReadyRef.current = true;
      setLoadedEmbedUrl(null);
      setCurrent(item);
      setPlaying(false);
      setPosition(0);
      setDuration(0);
      setLoadError(null);
    },
    [current?.id],
  );

  const value: ShowPlayerContextValue = {
    current,
    playing,
    ready,
    position,
    duration,
    loadError,
    playShow,
    togglePlay,
    seek,
  };

  return (
    <ShowPlayerContext.Provider value={value}>
      {current?.platform === 'soundcloud' ? (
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
      {current?.platform === 'mixcloud' ? (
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
      {current ? (
        <iframe
          ref={iframeRef}
          key={current.embedUrl}
          title="Show playback"
          src={current.embedUrl}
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
