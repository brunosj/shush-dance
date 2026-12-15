type Platform = 'soundcloud' | 'mixcloud';

type RegistryEntry = {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: Error) => void;
};

function createEntry(): RegistryEntry {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const soundcloud = createEntry();
const mixcloud = createEntry();

const SCRIPT_URL: Record<Platform, string> = {
  soundcloud: 'https://w.soundcloud.com/player/api.js',
  mixcloud: 'https://widget.mixcloud.com/media/js/widgetApi.js',
};

function isReady(platform: Platform): boolean {
  if (platform === 'soundcloud') {
    return Boolean(window.SC?.Widget);
  }
  return Boolean(window.Mixcloud?.PlayerWidget);
}

function waitForApi(
  platform: Platform,
  entry: RegistryEntry,
  attempt = 0,
): void {
  if (isReady(platform)) {
    entry.resolve();
    return;
  }
  if (attempt >= 40) {
    entry.reject(
      new Error(
        `${SCRIPT_URL[platform]} loaded but the player API did not initialize`,
      ),
    );
    return;
  }
  window.setTimeout(() => waitForApi(platform, entry, attempt + 1), 50);
}

export function markEmbedScriptReady(platform: Platform): void {
  const entry = platform === 'soundcloud' ? soundcloud : mixcloud;
  waitForApi(platform, entry);
}

export function markEmbedScriptFailed(
  platform: Platform,
  message?: string,
): void {
  const error = new Error(message ?? `Failed to load ${SCRIPT_URL[platform]}`);
  if (platform === 'soundcloud') {
    soundcloud.reject(error);
    return;
  }
  mixcloud.reject(error);
}

export async function waitForEmbedScript(platform: Platform): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Embed scripts can only load in the browser');
  }
  if (isReady(platform)) {
    return;
  }
  const entry = platform === 'soundcloud' ? soundcloud : mixcloud;
  await entry.promise;
  if (!isReady(platform)) {
    throw new Error(`${SCRIPT_URL[platform]} loaded but API is unavailable`);
  }
}
