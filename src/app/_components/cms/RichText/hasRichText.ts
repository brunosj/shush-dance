function richTextNodeHasText(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false;
  if ('text' in node && typeof node.text === 'string' && node.text.trim()) {
    return true;
  }
  if ('root' in node && richTextNodeHasText(node.root)) return true;
  if ('children' in node && Array.isArray(node.children)) {
    return node.children.some((child) => richTextNodeHasText(child));
  }
  return false;
}

export function hasRichText(content: unknown): boolean {
  if (!content) return false;
  if (Array.isArray(content)) {
    return content.some((node) => richTextNodeHasText(node));
  }
  return richTextNodeHasText(content);
}
