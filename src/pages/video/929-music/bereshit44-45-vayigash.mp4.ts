import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// The upload transport limits individual files. Serve a single, seekable static MP4.
export const prerender = true;
export function GET() {
  const video = Buffer.concat(Array.from({length: 18}, (_, i) =>
    readFileSync('src/media/vayigash/part' + String(i).padStart(2, '0'))
  ));
  if (createHash('sha256').update(video).digest('hex') !== 'aa75e90c0ddb952e7545bb3d33e5c6465fea6fc0c5f92e14fc7041dc01e0cc63') {
    throw new Error('Incomplete Vayigash video');
  }
  return new Response(new Uint8Array(video), { headers: { 'Content-Type': 'video/mp4' } });
}

