'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import { Reveal } from '@/app/_components/ui/Reveal';
import { formatCatalogMetaDate } from '@/app/_utilities/eventDateMeta';

import { formatPlayerTime } from './showDisplay';
import { useShowPlayer } from './ShowPlayerProvider';

export function NowPlayingBar() {
  const { current, playing, position, duration, loadError, togglePlay, seek } =
    useShowPlayer();

  if (!current) return null;

  const linkHref = current.kind === 'show' ? '/shows' : current.href;
  const progressMax = duration > 0 ? duration : 1;
  const clampedPosition = Math.min(position, progressMax);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekDraft, setSeekDraft] = useState(clampedPosition);

  useEffect(() => {
    if (!isSeeking) {
      setSeekDraft(clampedPosition);
    }
  }, [clampedPosition, isSeeking]);

  const durationLabel = duration > 0 ? formatPlayerTime(duration) : null;
  // Hold the width of a long time (122:47) while duration is still unknown.
  const timeWidth = `${Math.max(durationLabel?.length ?? 0, 6)}ch`;

  return (
    <>
      <style>{`
      .seek-bar {
        -webkit-appearance: none;
        appearance: none;
        height: 2.75rem;
        background: transparent;
        touch-action: none;
        cursor: pointer;
      }
      .seek-bar::-webkit-slider-runnable-track {
        height: 1px;
        border-radius: 0;
        background: linear-gradient(to right, #000 var(--seek, 0%), var(--color-brand-gray) var(--seek, 0%));
        cursor: pointer;
      }
      .seek-bar::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 12px;
        height: 12px;
        margin-top: -5.5px;
        border: 0;
        border-radius: 0;
        background: #000;
        cursor: grab;
      }
      .seek-bar:active::-webkit-slider-thumb {
        cursor: grabbing;
      }
      .seek-bar::-moz-range-track {
        height: 1px;
        border: 0;
        border-radius: 0;
        background: linear-gradient(to right, #000 var(--seek, 0%), var(--color-brand-gray) var(--seek, 0%));
        cursor: pointer;
      }
      .seek-bar::-moz-range-thumb {
        width: 12px;
        height: 12px;
        border: 0;
        border-radius: 0;
        background: #000;
        cursor: grab;
      }
      .seek-bar:active::-moz-range-thumb {
        cursor: grabbing;
      }
      .seek-bar:disabled,
      .seek-bar:disabled::-webkit-slider-thumb,
      .seek-bar:disabled::-moz-range-thumb {
        cursor: default;
      }
    `}</style>
      <Reveal immediate variant="fadeIn" delay={0.14}>
        <div className="site-gutter container flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:gap-4 sm:py-1.5">
          <Link href={linkHref} className="min-w-0 leading-tight sm:flex-1">
            <span className="font-display block truncate text-sm font-medium leading-tight">
              {current.title}
            </span>
            {loadError ? (
              <span className="mt-0.5 block truncate text-xs text-meta">
                {loadError}
              </span>
            ) : current.kind === 'show' ? (
              <span className="catalog-meta mt-0.5 block truncate">
                {formatCatalogMetaDate(current.showDate)}
                {current.subtitle ? ` · ${current.subtitle}` : ''}
              </span>
            ) : current.subtitle ? (
              <span className="catalog-meta mt-0.5 block truncate">
                {current.subtitle}
              </span>
            ) : null}
          </Link>

          <div className="flex min-w-0 items-center sm:shrink-0">
            <button
              type="button"
              className="btn-icon mr-3 sm:mr-4 lg:mr-6"
              onClick={togglePlay}
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? (
                <HiOutlinePause className="h-4 w-4" />
              ) : (
                <HiOutlinePlay className="h-4 w-4" />
              )}
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
              <input
                type="range"
                min={0}
                max={progressMax}
                step={1}
                value={isSeeking ? seekDraft : clampedPosition}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  setSeekDraft(value);
                  seek(value);
                }}
                onInput={(event) => {
                  const value = Number(event.currentTarget.value);
                  setSeekDraft(value);
                  seek(value);
                }}
                onPointerDown={() => setIsSeeking(true)}
                onPointerUp={() => setIsSeeking(false)}
                onPointerCancel={() => setIsSeeking(false)}
                onBlur={() => setIsSeeking(false)}
                className="seek-bar m-0 w-full min-w-0 disabled:opacity-40 sm:h-4 sm:w-28 lg:w-44"
                style={{
                  ['--seek' as string]: `${((isSeeking ? seekDraft : clampedPosition) / progressMax) * 100}%`,
                }}
                aria-label="Seek"
                disabled={duration <= 0}
              />
              <span
                className="hidden shrink-0 overflow-hidden whitespace-nowrap text-right text-xs tabular-nums text-meta sm:inline-block"
                style={{ width: timeWidth, minWidth: timeWidth }}
              >
                {formatPlayerTime(position)}
              </span>
              <span
                className="hidden shrink-0 text-xs text-meta sm:block"
                aria-hidden
              >
                /
              </span>
              <span
                className="hidden shrink-0 overflow-hidden whitespace-nowrap text-xs tabular-nums text-meta sm:inline-block"
                style={{ width: timeWidth, minWidth: timeWidth }}
                aria-label={duration > 0 ? undefined : 'Loading duration'}
              >
                {duration > 0 ? (
                  durationLabel
                ) : (
                  <span className="inline-block animate-pulse" aria-hidden>
                    –:––
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      </Reveal>
    </>
  );
}
