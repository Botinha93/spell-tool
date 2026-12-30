/// <reference types="vite/client" />

// Every glyph SVG in ./glyphs is bundled by Vite and exposed as a URL.
const modules = import.meta.glob('./glyphs/glyph_*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const GLYPH_URL: Record<string, string> = Object.fromEntries(
  Object.entries(modules).map(([path, url]) => {
    const id = path.replace('./glyphs/glyph_', '').replace('.svg', '');
    return [id, url];
  }),
);

export function glyphUrl(id: string): string {
  return GLYPH_URL[id] ?? '';
}
