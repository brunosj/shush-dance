'use client';

import Link from 'next/link';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import { Reveal } from '../Reveal';
import { formatPlayerTime, formatShowDate } from './showDisplay';
import { useShowPlayer } from './ShowPlayerProvider';

export function NowPlayingBar() {
  const { current, playing, position, duration, loadError, togglePlay, seek } =
    useShowPlayer();

  if (!current) return null;

  const progressMax = duration > 0 ? duration : 1;
  const durationLabel = duration > 0 ? formatPlayerTime(duration) : null;
  // Hold the width of a long time (122:47) while duration is still unknown.
  const timeWidth = `${Math.max(durationLabel?.length ?? 0, 6)}ch`;

  return (
    <>
      <style>{`
      .seek-bar {
        -webkit-appearance: none;
        appearance: none;
        height: 1rem;
        background: transparent;
        cursor: default;
      }
      .seek-bar::-webkit-slider-runnable-track {
        height: 0.25rem;
        border-radius: 999px;
        background: linear-gradient(to right, #000 var(--seek, 0%), #d4d4d4 var(--seek, 0%));
        cursor: default;
      }
      .seek-bar::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 0.9rem;
        height: 0.9rem;
        margin-top: -0.325rem;
        border: 0;
        border-radius: 999px;
        background: #000;
        cursor: grab;
      }
      .seek-bar:active::-webkit-slider-thumb {
        cursor: grabbing;
      }
      .seek-bar::-moz-range-track {
        height: 0.25rem;
        border: 0;
        border-radius: 999px;
        background: linear-gradient(to right, #000 var(--seek, 0%), #d4d4d4 var(--seek, 0%));
        cursor: default;
      }
      .seek-bar::-moz-range-thumb {
        width: 0.9rem;
        height: 0.9rem;
        border: 0;
        border-radius: 999px;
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
        <div className="site-gutter container flex items-center gap-2 py-1.5 sm:gap-3">
          <Link href="/shows" className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-semibold">
              {current.title}
            </span>
            <span className="block truncate text-xs opacity-70">
              {loadError ? (
                loadError
              ) : (
                <>
                  <span className="uppercase tracking-wide">
                    {formatShowDate(current.showDate)}
                  </span>
                  {current.subtitle ? <span> · {current.subtitle}</span> : null}
                </>
              )}
            </span>
          </Link>

          <div className="flex shrink-0 items-center">
            <button
              type="button"
              className="mr-4 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-black bg-transparent text-black transition-colors duration-200 hover:bg-black hover:text-pri lg:mr-6"
              onClick={togglePlay}
              aria-label={playing ? 'Pause' : 'Play'}
            >
              {playing ? (
                <HiOutlinePause className="h-4 w-4" />
              ) : (
                <HiOutlinePlay className="h-4 w-4" />
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={progressMax}
                step={1}
                value={Math.min(position, progressMax)}
                onChange={(event) => seek(Number(event.target.value))}
                className="seek-bar m-0 w-20 min-w-0 disabled:opacity-40 sm:w-28 lg:w-44"
                style={{
                  ['--seek' as string]: `${(Math.min(position, progressMax) / progressMax) * 100}%`,
                }}
                aria-label="Seek"
                disabled={duration <= 0}
              />
              <span
                className="hidden shrink-0 overflow-hidden whitespace-nowrap text-right text-xs tabular-nums opacity-70 sm:inline-block"
                style={{ width: timeWidth, minWidth: timeWidth }}
              >
                {formatPlayerTime(position)}
              </span>
              <span
                className="hidden shrink-0 text-xs opacity-40 sm:block"
                aria-hidden
              >
                /
              </span>
              <span
                className="hidden shrink-0 overflow-hidden whitespace-nowrap text-xs tabular-nums opacity-70 sm:inline-block"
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
