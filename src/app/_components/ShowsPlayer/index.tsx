'use client';

import Image from 'next/image';
import React, { useMemo } from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import type { Show } from '../../../payload/payload-types';
import { Reveal } from '../Reveal';
import { RichText } from '../RichText';
import {
  formatShowDate,
  type ShowListItem,
  toShowListItem,
} from './showDisplay';
import { useShowPlayer } from './ShowPlayerProvider';

type ShowsPlayerProps = {
  shows: Show[];
};

const ShowsPlayer: React.FC<ShowsPlayerProps> = ({ shows }) => {
  const { current, playing, playShow, togglePlay } = useShowPlayer();
  const items = useMemo(
    () =>
      shows
        .map(toShowListItem)
        .filter((item): item is ShowListItem => item != null),
    [shows],
  );

  if (items.length === 0) {
    return (
      <p className="site-gutter text-sm opacity-70">
        No shows published yet. Check back soon.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-px bg-black/10 pt-px lg:grid-cols-2">
      {items.map((item, index) => {
        const isCurrent = item.id === current?.id;
        const isPlaying = isCurrent && playing;
        return (
          <Reveal
            key={item.id}
            variant="fadeUp"
            delay={Math.min(index, 4) * 0.05}
            className="bg-pri"
          >
            <li className="site-gutter py-6">
              <button
                type="button"
                className="textHover group flex w-full cursor-pointer gap-4 text-left"
                onClick={() => (isPlaying ? togglePlay() : playShow(item))}
                aria-label={
                  isPlaying ? `Pause ${item.title}` : `Play ${item.title}`
                }
              >
                <span className="relative h-24 w-24 shrink-0 bg-black/5">
                  {item.artworkUrl ? (
                    <Image
                      src={item.artworkUrl}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="96px"
                      unoptimized
                    />
                  ) : null}
                  <span
                    className={`absolute inset-0 flex items-center justify-center bg-black/35 transition-opacity duration-200 ${
                      isPlaying
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isPlaying ? (
                      <HiOutlinePause className="h-8 w-8 text-white" />
                    ) : (
                      <HiOutlinePlay className="h-8 w-8 text-white" />
                    )}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-normal uppercase tracking-wide opacity-60">
                    {formatShowDate(item.showDate)}
                  </span>
                  <span className="mt-1 block">{item.title}</span>
                  {item.subtitle ? (
                    <span className="mt-0.5 block text-sm font-normal opacity-70">
                      {item.subtitle}
                    </span>
                  ) : null}
                </span>
              </button>
              {item.description ? (
                <RichText
                  content={item.description}
                  className="richTextSmallP mt-3 pl-28 [&_.payload-richtext>:last-child]:mb-0"
                />
              ) : null}
            </li>
          </Reveal>
        );
      })}
    </ul>
  );
};

export default ShowsPlayer;
