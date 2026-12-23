/**
 * Photos are a Keystatic collection (src/content/photos/*.json): one entry per photo with
 * its file and alt text. Sections store only the entry's slug, so the alt text is written
 * once. The files live in src/assets/photos/<slug>/ and go through astro:assets, which
 * makes the responsive WebP versions.
 */
import type { ImageMetadata } from 'astro';
import { reader } from './keystatic';

const files = import.meta.glob<ImageMetadata>('/src/assets/photos/*/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  import: 'default',
});

export type ResolvedPhoto = { src: ImageMetadata; alt: string; focus: number };

/** Looks up a photo by slug. Returns null when the slug is empty or its file is missing. */
export async function getPhoto(slug: string | null | undefined): Promise<ResolvedPhoto | null> {
  if (!slug) return null;
  const entry = await reader.collections.photos.read(slug);
  const src = entry?.image ? files[entry.image] : undefined;
  if (!entry || !src) {
    console.warn(`[photos] No photo found for "${slug}"`);
    return null;
  }
  return { src, alt: entry.alt, focus: entry.focus ?? 50 };
}
