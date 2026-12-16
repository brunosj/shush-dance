/**
 * Load imprint + privacy HTML into the CMS `pages` doc with slug `imprint`
 * using Payload's convertHTMLToLexical (same editor nodes as the admin).
 *
 *   pnpm seed:imprint-content
 *   pnpm seed:imprint-content -- --dry-run
 */
import {
  convertHTMLToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical';
import { readFileSync } from 'fs';
import { JSDOM } from 'jsdom';
import path from 'path';
import { getPayload } from 'payload';
import { fileURLToPath } from 'url';

import { shushLexicalEditor } from '../src/payload/fields/shushLexicalEditor';
import config from '../src/payload/payload.config';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(scriptDir, '../imprint-privacy-payload.html');

const dryRun = process.argv.includes('--dry-run');

const htmlFile = readFileSync(htmlPath, 'utf8');
const bodyHtml = new JSDOM(htmlFile).window.document.body.innerHTML;

const payload = await getPayload({ config });

const editorConfig = await editorConfigFactory.fromUnsanitizedField({
  config: payload.config,
  field: {
    name: 'content',
    type: 'richText',
    label: 'Content',
    editor: shushLexicalEditor,
  },
  isRoot: false,
  parentIsLocalized: false,
});

const content = convertHTMLToLexical({
  editorConfig,
  html: bodyHtml,
  JSDOM,
});

const result = await payload.find({
  collection: 'pages',
  where: { slug: { equals: 'imprint' } },
  limit: 1,
  depth: 0,
});

const page = result.docs[0];

if (!page) {
  console.error('No page with slug "imprint" found.');
  process.exit(1);
}

if (dryRun) {
  const childCount =
    content &&
    typeof content === 'object' &&
    'root' in content &&
    content.root &&
    typeof content.root === 'object' &&
    'children' in content.root &&
    Array.isArray(content.root.children)
      ? content.root.children.length
      : '?';
  console.log(
    `Dry run: converted HTML to Lexical (${childCount} top-level nodes). Page id: ${page.id}`,
  );
  process.exit(0);
}

await payload.update({
  collection: 'pages',
  id: page.id,
  data: { content },
  draft: false,
  overrideAccess: true,
});

console.log(`Updated pages/imprint (${page.id}) content from ${htmlPath}`);
process.exit(0);

export {};
