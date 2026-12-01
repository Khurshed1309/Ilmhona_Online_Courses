import type { ExecutionProgress } from './execution-events';

type Waiting = { owner: string; admit: () => void };

class ExecutionQueue {
  private active = false;
  private owners = new Set<string>();
  private waiting: Waiting[] = [];

  async schedule<T>(owner: string, signal: AbortSignal, progress: ExecutionProgress, work: () => Promise<T>): Promise<T | null> {
    if (signal.aborted || this.waiting.length >= 24 || this.owners.has(owner)) return null;
    this.owners.add(owner);

    if (this.active) {
      progress({ stage: 'queued' });
      const admitted = await new Promise<boolean>(resolve => {
        const item = { owner, admit: () => finish(true) };
        const timer = setTimeout(() => finish(false), 26_000);
        const abort = () => finish(false);
        const finish = (ready: boolean) => {
          clearTimeout(timer);
          signal.removeEventListener('abort', abort);
          const index = this.waiting.indexOf(item);
          if (index !== -1) this.waiting.splice(index, 1);
          if (!ready) this.owners.delete(owner);
          resolve(ready);
        };
        signal.addEventListener('abort', abort, { once: true });
        this.waiting.push(item);
      });
      if (!admitted) return null;
    } else {
      this.active = true;
    }

    try {
      return signal.aborted ? null : await work();
    } finally {
      this.owners.delete(owner);
      const next = this.waiting[0];
      if (next) next.admit();
      else this.active = false;
    }
  }
}
const globalQueue = globalThis as typeof globalThis & { ilmhonaExecutionQueue?: ExecutionQueue };
export const executionQueue = globalQueue.ilmhonaExecutionQueue ??= new ExecutionQueue();
