import { waitForEmbedScript } from './embedScriptRegistry';

export async function loadEmbedScripts(
  platform: 'soundcloud' | 'mixcloud',
): Promise<void> {
  await waitForEmbedScript(platform);
}
