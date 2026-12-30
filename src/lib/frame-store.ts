import { FILM, frameUrl, loadOrder } from "./film";

/**
 * Downloads compressed frames once, but keeps only a small window decoded.
 * Decoding happens off the main thread through createImageBitmap, so scrolling
 * never waits for it, and memory stays flat however long the film is.
 */
export class FrameStore {
  private blobs = new Map<number, Blob>();
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private abort = new AbortController();
  private head = 0;
  private disposed = false;

  constructor(
    private size: "lg" | "sm",
    private onReady: () => void,
  ) {}

  async load(concurrency = 6) {
    const queue = loadOrder(FILM.frames);
    const worker = async () => {
      while (queue.length && !this.disposed) {
        const i = queue.shift()!;
        try {
          const res = await fetch(frameUrl(i, this.size), { signal: this.abort.signal });
          if (!res.ok) continue;
          this.blobs.set(i, await res.blob());
          this.pump();
        } catch {
          // A missing frame is harmless: the nearest one is drawn instead.
        }
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
  }

  seek(frame: number) {
    const next = Math.round(frame);
    if (next === this.head) return;
    this.head = next;
    this.pump();
  }

  nearest(frame: number): { index: number; bitmap: ImageBitmap } | null {
    const want = Math.round(frame);
    for (let d = 0; d < FILM.frames; d++) {
      for (const i of d ? [want - d, want + d] : [want]) {
        const bitmap = this.bitmaps.get(i);
        if (bitmap) return { index: i, bitmap };
      }
    }
    return null;
  }

  private wanted(i: number) {
    return i % FILM.anchorEvery === 0 || Math.abs(i - this.head) <= FILM.reach;
  }

  private pump() {
    if (this.disposed) return;
    for (const [i, bitmap] of this.bitmaps)
      if (!this.wanted(i)) {
        bitmap.close();
        this.bitmaps.delete(i);
      }
    const next: number[] = [];
    for (const i of this.blobs.keys())
      if (this.wanted(i) && !this.bitmaps.has(i) && !this.decoding.has(i)) next.push(i);
    next.sort((a, b) => Math.abs(a - this.head) - Math.abs(b - this.head));
    for (const i of next.slice(0, Math.max(0, 3 - this.decoding.size))) void this.decode(i);
  }

  private async decode(i: number) {
    this.decoding.add(i);
    try {
      const bitmap = await createImageBitmap(this.blobs.get(i)!);
      if (this.disposed || !this.wanted(i)) bitmap.close();
      else {
        this.bitmaps.set(i, bitmap);
        this.onReady();
      }
    } catch {
      this.blobs.delete(i);
    } finally {
      this.decoding.delete(i);
      this.pump();
    }
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    for (const b of this.bitmaps.values()) b.close();
    this.bitmaps.clear();
    this.blobs.clear();
  }
}
