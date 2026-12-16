'use client';

import { useDocumentInfo } from '@payloadcms/ui';
import type { UIFieldClientComponent } from 'payload';
import React, { useCallback, useEffect, useState } from 'react';

import type { Artist, Audio, Track } from '../payload-types';
import CustomAudioPlayer from './CustomAudioPlayer';

type TrackRow = {
  id: string;
  side: string;
  artistName: string;
  title: string;
  mp3Url: string | null;
};

function artistName(artist: Track['artist']): string {
  if (!artist) return '';
  if (typeof artist === 'string') return artist;
  return (artist as Artist).artistName ?? '';
}

function mp3Url(track: Track): string | null {
  const upload = track.audioGroup?.audioUpload;
  if (!upload || typeof upload === 'string') return null;
  return (upload as Audio).url ?? null;
}

function toRow(track: Track): TrackRow {
  return {
    id: track.id,
    side: track.side?.trim() || '',
    artistName: artistName(track.artist),
    title: track.title?.trim() || 'Untitled',
    mp3Url: mp3Url(track),
  };
}

function formatLine(row: TrackRow): string {
  const head = [row.side, row.artistName].filter(Boolean).join(' ');
  if (head) return `${head} - ${row.title}`;
  return row.title;
}

const ReleaseTracksPanel: UIFieldClientComponent = () => {
  const { id } = useDocumentInfo();
  const releaseId = id != null ? String(id) : null;

  const [tracks, setTracks] = useState<TrackRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playerSrc, setPlayerSrc] = useState<string | null>(null);

  const loadTracks = useCallback(async () => {
    if (!releaseId) {
      setTracks([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('where[release][equals]', releaseId);
      params.set('depth', '2');
      params.set('sort', 'side');
      params.set('limit', '200');
      params.set('pagination', 'false');

      const res = await fetch(`/api/tracks?${params.toString()}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as { docs?: Track[]; message?: string };
      if (!res.ok) {
        throw new Error(data.message || 'Could not load tracks');
      }
      setTracks((data.docs ?? []).map(toRow));
    } catch (err) {
      setTracks([]);
      setError(err instanceof Error ? err.message : 'Could not load tracks');
    } finally {
      setLoading(false);
    }
  }, [releaseId]);

  useEffect(() => {
    void loadTracks();
  }, [loadTracks]);

  const playTrack = (row: TrackRow) => {
    if (!row.mp3Url) return;
    if (playingId === row.id) {
      setPlayingId(null);
      setPlayerSrc(null);
      return;
    }
    setPlayingId(row.id);
    setPlayerSrc(row.mp3Url);
  };

  if (!releaseId) {
    return (
      <p className="field-description">
        Save this release first, then link tracks by setting their Release field
        to this document.
      </p>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <p className="field-description" style={{ margin: 0 }}>
        Tracks that reference this release. Set Side / Number and MP3 on each
        track. Order follows Side / Number.
      </p>

      {loading ? <p className="field-description">Loading tracks…</p> : null}
      {error ? (
        <p
          className="field-description"
          style={{ color: 'var(--theme-error-500)' }}
        >
          {error}
        </p>
      ) : null}

      {!loading && !error && tracks.length === 0 ? (
        <p className="field-description">
          No tracks yet. Create a track and set its Release to this one.
        </p>
      ) : null}

      {tracks.length > 0 ? (
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'grid',
            gap: '0.35rem',
          }}
        >
          {tracks.map((row) => {
            const canPlay = Boolean(row.mp3Url);
            const isActive = playingId === row.id;
            return (
              <li
                key={row.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.875rem',
                  lineHeight: 1.4,
                }}
              >
                <button
                  type="button"
                  onClick={() => playTrack(row)}
                  disabled={!canPlay}
                  aria-label={
                    canPlay
                      ? isActive
                        ? `Stop ${row.title}`
                        : `Play ${row.title}`
                      : `No MP3 for ${row.title}`
                  }
                  title={canPlay ? undefined : 'No MP3 uploaded'}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '1.75rem',
                    height: '1.75rem',
                    flexShrink: 0,
                    border: '1px solid var(--theme-elevation-400, #ccc)',
                    background: isActive
                      ? 'var(--theme-elevation-150, #eee)'
                      : 'transparent',
                    cursor: canPlay ? 'pointer' : 'not-allowed',
                    opacity: canPlay ? 1 : 0.4,
                    padding: 0,
                  }}
                >
                  {isActive ? (
                    <span aria-hidden style={{ fontSize: '0.7rem' }}>
                      ■
                    </span>
                  ) : (
                    <span
                      aria-hidden
                      style={{ fontSize: '0.7rem', marginLeft: 1 }}
                    >
                      ▶
                    </span>
                  )}
                </button>
                <a
                  href={`/admin/collections/tracks/${row.id}`}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  {formatLine(row)}
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}

      {playerSrc ? (
        <div key={playerSrc}>
          <CustomAudioPlayer src={playerSrc} autoPlay />
        </div>
      ) : null}

      <button
        type="button"
        className="btn btn--style-secondary btn--size-small"
        onClick={() => void loadTracks()}
        style={{ justifySelf: 'start' }}
      >
        Refresh
      </button>
    </div>
  );
};

export default ReleaseTracksPanel;
