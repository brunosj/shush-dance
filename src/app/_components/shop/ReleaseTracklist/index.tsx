'use client';

import React from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import { useShowPlayer } from '@/app/_components/shows/ShowsPlayer/ShowPlayerProvider';
import type { ReleaseTrackItem } from '@/app/_utilities/releaseTracks';

type ReleaseTracklistProps = {
  tracks: ReleaseTrackItem[];
  /** Fallback when cached track data has no `href` (e.g. pre–nav-player cache). */
  releaseHref?: string | null;
  className?: string;
};

export function ReleaseTracklist({
  tracks,
  releaseHref = null,
  className = 'listing-copy space-y-1',
}: ReleaseTracklistProps) {
  const { current, playing, playTrack, togglePlay } = useShowPlayer();

  if (!tracks.length) return null;

  const onTrackClick = (track: ReleaseTrackItem) => {
    const href = track.href ?? releaseHref;
    if (!track.mp3Url || !href) return;
    const isCurrent =
      current?.kind === 'track' && current.id === track.id;
    if (isCurrent && playing) {
      togglePlay();
      return;
    }
    playTrack({ ...track, href });
  };

  return (
    <ol className={className}>
      {tracks.map((track) => {
        const canPlay = Boolean(track.mp3Url && (track.href ?? releaseHref));
        const isCurrent =
          current?.kind === 'track' && current.id === track.id;
        const isPlaying = isCurrent && playing;
        return (
          <li key={track.id}>
            <button
              type="button"
              className="group flex w-full items-center gap-2 text-left enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canPlay}
              aria-label={
                canPlay
                  ? isPlaying
                    ? `Pause ${track.title}`
                    : `Play ${track.title}`
                  : `No preview for ${track.title}`
              }
              onClick={() => onTrackClick(track)}
            >
              <span
                className={`btn-icon pointer-events-none transition-colors duration-200 ease-[var(--ease-chrome)] group-hover:bg-black group-hover:text-pri group-hover:[&_svg]:text-pri [&_svg]:transition-colors [&_svg]:duration-200 [&_svg]:ease-[var(--ease-chrome)]${isPlaying ? ' bg-black text-pri [&_svg]:text-pri' : ''}`}
                aria-hidden
              >
                {isPlaying ? (
                  <HiOutlinePause className="h-4 w-4" />
                ) : (
                  <HiOutlinePlay className="h-4 w-4" />
                )}
              </span>
              <span className="transition-colors duration-200 ease-[var(--ease-chrome)] group-hover:text-brand-gray group-disabled:text-inherit">
                {track.label}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default ReleaseTracklist;