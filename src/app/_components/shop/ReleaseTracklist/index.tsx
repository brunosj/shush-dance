'use client';

import React, { useEffect, useRef, useState } from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import type { ReleaseTrackItem } from '@/app/_utilities/releaseTracks';

type ReleaseTracklistProps = {
  tracks: ReleaseTrackItem[];
  className?: string;
};

export function ReleaseTracklist({
  tracks,
  className = 'listing-copy space-y-1',
}: ReleaseTracklistProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => setPlayingId(null);
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, []);

  if (!tracks.length) return null;

  const toggle = async (track: ReleaseTrackItem) => {
    const audio = audioRef.current;
    if (!audio || !track.mp3Url) return;

    if (playingId === track.id) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    if (audio.src !== track.mp3Url) {
      audio.src = track.mp3Url;
    }
    try {
      await audio.play();
      setPlayingId(track.id);
    } catch {
      setPlayingId(null);
    }
  };

  return (
    <>
      <audio ref={audioRef} preload="none" className="hidden" />
      <ol className={className}>
        {tracks.map((track) => {
          const canPlay = Boolean(track.mp3Url);
          const isPlaying = playingId === track.id;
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
                onClick={() => void toggle(track)}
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
    </>
  );
}

export default ReleaseTracklist;
