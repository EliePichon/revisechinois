import type { Lesson } from './lesson.ts';

/** Lesson carried in the link itself (`#lesson=<code>`): deflate + base64url, no hosting needed. */
export const SHARE_PREFIX = '#lesson=';

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeLesson(lesson: Lesson): Promise<string> {
  const bytes = await pipe(
    new TextEncoder().encode(JSON.stringify({ version: 1, ...lesson })),
    new CompressionStream('deflate-raw'),
  );
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replaceAll('=', '');
}

/** Raw lesson data for parseLesson, undefined if the code is corrupt. */
export async function decodeLesson(code: string): Promise<unknown> {
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(await pipe(bytes, new DecompressionStream('deflate-raw'))));
  } catch {
    return undefined;
  }
}
