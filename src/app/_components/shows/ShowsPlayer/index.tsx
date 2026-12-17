'use client';

import Image from 'next/image';
import React, { useMemo } from 'react';
import { HiOutlinePause, HiOutlinePlay } from 'react-icons/hi2';

import { RichText } from '@/app/_components/cms/RichText';
import { Reveal } from '@/app/_components/ui/Reveal';
import { formatCatalogMetaDate } from '@/app/_utilities/eventDateMeta';
import type { Show } from '@/payload/payload-types';

import { type ShowListItem, toShowListItem } from './showDisplay';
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
      <p className="listing-copy text-meta">
        No shows published yet. Check back soon.
      </p>
    );
  }

  const rows = Array.from({ length: Math.ceil(items.length / 2) }, (_, row) =>
    items.slice(row * 2, row * 2 + 2),
  );

  return (
    <div className="board-list">
      {rows.map((pair, row) => (
        <div key={pair[0].id} className="board-row">
          {pair.map((item, index) => {
            const isCurrent =
              current?.kind === 'show' && item.id === current.id;
            const isPlaying = isCurrent && playing;
            return (
              <Reveal
                key={item.id}
                className="board-item flex h-full flex-col items-start"
                delay={Math.min(row * 2 + index, 4) * 0.05}
                variant="fadeUp"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={isPlaying}
                  className="group grid h-full w-full cursor-pointer grid-cols-[5.75rem_minmax(0,1fr)] content-start items-start gap-x-4 gap-y-4 py-6 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-5 md:py-8"
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest('a')
                    ) {
                      return;
                    }
                    if (isCurrent && playing) {
                      togglePlay();
                    } else {
                      playShow(item);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    if (isCurrent && playing) {
                      togglePlay();
                    } else {
                      playShow(item);
                    }
                  }}
                >
                  <div className="relative row-start-1 block aspect-square w-full self-start bg-black/5">
                    {item.artworkUrl ? (
                      <Image
                        src={item.artworkUrl}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="8rem"
                        unoptimized
                      />
                    ) : null}
                    <span
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 transition-opacity duration-300 ease-[var(--ease-chrome)] ${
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
                  </div>

                  <div className="col-start-2 row-start-1 min-w-0 self-start space-y-3">
                    <p className="catalog-meta">
                      {formatCatalogMetaDate(item.showDate)}
                    </p>
                    <div>
                      <h3 className="listing-title-board transition-colors duration-300 ease-[var(--ease-chrome)] group-hover:text-brand-gray">
                        {item.title}
                      </h3>
                      {item.subtitle ? (
                        <p className="listing-sub mt-1">{item.subtitle}</p>
                      ) : null}
                    </div>
                  </div>
                  {item.description ? (
                    <RichText
                      content={item.description}
                      className="listing-copy col-span-2 row-start-2 min-w-0 w-full self-start [&_.payload-richtext>:last-child]:mb-0"
                    />
                  ) : null}
                </div>
              </Reveal>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default ShowsPlayer;
