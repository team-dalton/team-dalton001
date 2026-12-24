// Smaller copies of every picture in public/media, for phones and thumbnails: /sized/<width>/<path>.<ext>.webp
import { globSync } from 'node:fs';
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { WIDTHS } from '../../../lib/url';

export const getStaticPaths = () =>
  globSync('public/media/**/*.{webp,jpg,jpeg,png,JPG,JPEG,PNG}', { exclude: ['public/media/logo.png'] }).flatMap((file) =>
    WIDTHS.map((width) => ({
      params: { width: String(width), path: file.replace('public/media/', '') },
      props: { file, width },
    }))
  );

export const GET: APIRoute = async ({ props: { file, width } }) => {
  const picture = await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  return new Response(new Uint8Array(picture), { headers: { 'Content-Type': 'image/webp' } });
};
