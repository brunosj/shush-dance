import { loadEmbedScripts } from './loadEmbedScripts';

type Platform = 'soundcloud' | 'mixcloud';

type SoundCloudWidget = {
  bind: (event: unknown, listener: (...args: unknown[]) => void) => void;
  play: () => void;
  pause: () => void;
  seekTo: (ms: number) => void;
  getPosition: (cb: (ms: number) => void) => void;
  getDuration: (cb: (ms: number) => void) => void;
  isPaused: (cb: (paused: boolean) => void) => void;
};

type MixcloudWidget = {
  ready: Promise<void>;
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  getPosition: () => Promise<number>;
  getDuration: () => Promise<number>;
  getIsPaused: () => Promise<boolean>;
  events?: {
    progress?: {
      on: (cb: (position: number, duration: number) => void) => void;
      off: (cb: (position: number, duration: number) => void) => void;
    };
  };
};

type ScWidgetFactory = ((iframe: HTMLIFrameElement) => SoundCloudWidget) & {
  Events: {
    READY: unknown;
    PLAY: unknown;
    PAUSE: unknown;
    PLAY_PROGRESS: unknown;
  };
};

declare global {
  interface Window {
    SC?: { Widget: ScWidgetFactory };
    Mixcloud?: {
      PlayerWidget: (iframe: HTMLIFrameElement) => MixcloudWidget;
    };
  }
}

export type PlaybackSample = {
  position: number;
  duration: number;
};

export type EmbedController = {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  getPosition: () => Promise<number>;
  getDuration: () => Promise<number>;
  getIsPaused: () => Promise<boolean>;
  /** Fires while audio is playing, with position and total length in seconds. */
  subscribe: (listener: (sample: PlaybackSample) => void) => () => void;
  dispose: () => void;
};

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out`));
    }, ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

export async function createEmbedController(
  iframe: HTMLIFrameElement,
  platform: Platform,
): Promise<EmbedController> {
  await loadEmbedScripts(platform);

  if (platform === 'soundcloud') {
    const SC = window.SC;
    if (!SC?.Widget) {
      throw new Error('SoundCloud widget API not available');
    }

    const widget = SC.Widget(iframe);

    await withTimeout(
      new Promise<void>((resolve) => {
        widget.bind(SC.Widget.Events.READY, () => resolve());
      }),
      12000,
      'SoundCloud player',
    );

    const onProgress = (data: { currentPosition?: number }) => {
      const position = (data?.currentPosition ?? 0) / 1000;
      widget.getDuration((ms) => {
        progressListeners.forEach((listener) => {
          listener({ position, duration: ms / 1000 });
        });
      });
    };
    const progressListeners = new Set<(sample: PlaybackSample) => void>();
    widget.bind(SC.Widget.Events.PLAY_PROGRESS, onProgress);

    return {
      play: () => widget.play(),
      pause: () => widget.pause(),
      seek: (seconds) => widget.seekTo(Math.round(seconds * 1000)),
      getPosition: () =>
        new Promise((resolve) => {
          widget.getPosition((ms) => resolve(ms / 1000));
        }),
      getDuration: () =>
        new Promise((resolve) => {
          widget.getDuration((ms) => resolve(ms / 1000));
        }),
      getIsPaused: () =>
        new Promise((resolve) => {
          widget.isPaused((paused) => resolve(paused));
        }),
      subscribe: (listener) => {
        progressListeners.add(listener);
        return () => progressListeners.delete(listener);
      },
      dispose: () => {
        progressListeners.clear();
      },
    };
  }

  const Mixcloud = window.Mixcloud;
  if (!Mixcloud?.PlayerWidget) {
    throw new Error('Mixcloud widget API not available');
  }

  const widget = Mixcloud.PlayerWidget(iframe);
  await withTimeout(widget.ready, 12000, 'Mixcloud player');

  const onProgress = (position: number, duration: number) => {
    progressListeners.forEach((listener) => {
      listener({ position, duration });
    });
  };
  const progressListeners = new Set<(sample: PlaybackSample) => void>();
  widget.events?.progress?.on(onProgress);

  return {
    play: () => widget.play(),
    pause: () => widget.pause(),
    seek: (seconds) => widget.seek(seconds),
    getPosition: () => widget.getPosition(),
    getDuration: () => widget.getDuration(),
    getIsPaused: () => widget.getIsPaused(),
    subscribe: (listener) => {
      progressListeners.add(listener);
      return () => progressListeners.delete(listener);
    },
    dispose: () => {
      progressListeners.clear();
      widget.events?.progress?.off(onProgress);
    },
  };
}
