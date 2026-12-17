import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// The upload transport limits individual files. Serve a single, seekable static MP4.
export const prerender = true;
export function GET() {
  const video = Buffer.concat(Array.from({length: 17}, (_, i) =>
    readFileSync('src/media/vayigash/part' + String(i).padStart(2, '0'))
  ));
  if (createHash('sha256').update(video).digest('hex') !== '56759705b39b9e9efde2479e0c4bf983d29dd48791b914833dc69542ad11b512') {
    throw new Error('Incomplete Vayigash video');
  }
  return new Response(new Uint8Array(video), { headers: { 'Content-Type': 'video/mp4' } });
}

