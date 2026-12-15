'use client';

import Image from 'next/image';
import Script from 'next/script';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import type { Show } from '../../../payload/payload-types';
import { Reveal } from '../Reveal';
import { createEmbedController, type EmbedController } from './embedController';
import {
  markEmbedScriptFailed,
  markEmbedScriptReady,
} from './embedScriptRegistry';
import {
  formatPlayerTime,
  formatShowDate,
  type ShowListItem,
  toShowListItem,
} from './showDisplay';

type ShowsPlayerProps = {
  shows: Show[];
};

const ShowsPlayer: React.FC<ShowsPlayerProps> = ({ shows }) => {
  const items = useMemo(
    () =>
      shows
        .map(toShowListItem)
        .filter((item): item is ShowListItem => item != null),
    [shows],
  );

  const [activeId, setActiveId] = useState<string | null>(() =>
    items[0] ? items[0].id : null,
  );
  const autoplayOnReadyRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedEmbedUrl, setLoadedEmbedUrl] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const controllerRef = useRef<EmbedController | null>(null);

  const active = items.find((item) => item.id === activeId) ?? items[0] ?? null;

  const usesSoundcloud = items.some((item) => item.platform === 'soundcloud');
  const usesMixcloud = items.some((item) => item.platform === 'mixcloud');

  useEffect(() => {
    if (items.length === 0) {
      setActiveId(null);
      return;
    }
    if (!activeId || !items.some((item) => item.id === activeId)) {
      setActiveId(items[0].id);
      autoplayOnReadyRef.current = false;
    }
  }, [items, activeId]);

  useEffect(() => {
    const item = active;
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

    // Widget API postMessage must target the Mixcloud/SoundCloud frame.
    // Calling it before `load` still sees the parent origin (localhost).
    void attach();

    return () => {
      cancelled = true;
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, [active, loadedEmbedUrl]);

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
  }, [ready, active?.id]);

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

  const onSeek = useCallback(
    (value: number) => {
      const controller = controllerRef.current;
      if (!controller || !ready) return;
      controller.seek(value);
      setPosition(value);
    },
    [ready],
  );

  const selectShow = useCallback(
    (id: string) => {
      if (id === active?.id && controllerRef.current) {
        controllerRef.current.play();
        setPlaying(true);
        return;
      }
      autoplayOnReadyRef.current = true;
      setActiveId(id);
      setPlaying(false);
    },
    [active?.id],
  );

  if (items.length === 0) {
    return (
      <p className="text-sm opacity-70">
        No shows published yet. Check back soon.
      </p>
    );
  }

  const progressMax = duration > 0 ? duration : 1;

  return (
    <div className="space-y-8">
      {usesSoundcloud ? (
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
      {usesMixcloud ? (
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

      <Reveal variant="fadeUp" className="border border-black/15 p-4 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative h-28 w-28 shrink-0 bg-black/5">
            {active?.artworkUrl ? (
              <Image
                src={active.artworkUrl}
                alt=""
                fill
                className="object-cover"
                sizes="112px"
                unoptimized
                loading="eager"
              />
            ) : null}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs uppercase tracking-wide opacity-60">
              {active ? formatShowDate(active.showDate) : ''}
            </p>
            <h2 className="text-lg font-semibold leading-tight">
              {active?.title}
            </h2>
            {active?.subtitle ? (
              <p className="text-sm opacity-80">{active.subtitle}</p>
            ) : null}
            {loadError ? (
              <p className="text-sm text-red-700">{loadError}</p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-black bg-transparent text-black transition-colors duration-200 hover:bg-black hover:text-pri"
            onClick={togglePlay}
            aria-busy={!ready}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? (
              <HiOutlinePause className="h-5 w-5" />
            ) : (
              <HiOutlinePlay className="h-5 w-5" />
            )}
          </button>
          <span className="text-xs tabular-nums opacity-70">
            {formatPlayerTime(position)}
          </span>
          <input
            type="range"
            min={0}
            max={progressMax}
            step={1}
            value={Math.min(position, progressMax)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="min-w-0 flex-1 accent-black"
            aria-label="Seek"
          />
          <span className="text-xs tabular-nums opacity-70">
            {formatPlayerTime(duration)}
          </span>
        </div>
      </Reveal>

      {/* In the viewport so the widget API will start, but not visible.
          Off-screen or display:none keeps Mixcloud from loading the show. */}
      <iframe
        ref={iframeRef}
        key={active?.embedUrl}
        title="Show playback"
        src={active?.embedUrl}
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

      <ul className="divide-y divide-black/10">
        {items.map((item, index) => {
          const isActive = item.id === active?.id;
          return (
            <Reveal
              key={item.id}
              variant="fadeUp"
              delay={Math.min(index, 4) * 0.05}
            >
              <li>
                <button
                  type="button"
                  className={`textHover flex w-full cursor-pointer items-center gap-4 px-2 py-4 text-left ${
                    isActive ? 'font-semibold' : ''
                  }`}
                  onClick={() => selectShow(item.id)}
                >
                  <span className="w-24 shrink-0 text-xs opacity-60">
                    {formatShowDate(item.showDate)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{item.title}</span>
                    {item.subtitle ? (
                      <span className="block truncate text-sm font-normal opacity-70">
                        {item.subtitle}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            </Reveal>
          );
        })}
      </ul>
    </div>
  );
};

export default ShowsPlayer;
