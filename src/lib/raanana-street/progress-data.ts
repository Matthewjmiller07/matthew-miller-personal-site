// Turns the nightly queue into what the progress board shows. Runs when the site is built.
import { existsSync } from 'node:fs';
import queue from '../../../scripts/raanana-street/daily/queue.json';
import type { Progress } from './progress';

interface Item { id: string; name: string; xz: number[] | null; status: string; date?: string; did?: string; at?: number[]; r?: number }
export function progress(): Progress {
  const q = queue as Item[], done = q.filter((i) => i.status === 'done' && i.at);
  return { done: done.map((i) => ({ id: i.id, name: i.name, date: i.date ?? '', did: i.did ?? '', at: i.at as [number, number, number, number], r: i.r ?? 60, pics: existsSync(`public/raanana/street/progress/${i.id}-before.webp`) && existsSync(`public/raanana/street/progress/${i.id}-after.webp`) })).reverse().sort((a, b) => b.date.localeCompare(a.date)),
    todo: q.filter((i) => i.status === 'todo').map((i) => ({ name: i.name, at: i.xz as [number, number] | null })) };
}
