import { runSynthJob, type SynthJob } from './synth';

/** Background synthesis: renders each job and transfers the samples back (no copy). */
export interface SynthReply {
  readonly kind: SynthJob['kind'];
  readonly id: string;
  readonly data: Float32Array | null;
  /** Sent once after the last job. */
  readonly done?: boolean;
}

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<readonly SynthJob[]>) => void) | null;
  postMessage(msg: SynthReply, transfer: Transferable[]): void;
};

scope.onmessage = (e) => {
  for (const job of e.data) {
    let data: Float32Array | null = null;
    try {
      data = runSynthJob(job);
    } catch {
      data = null;
    }
    const reply: SynthReply = { kind: job.kind, id: job.id, data };
    scope.postMessage(reply, data ? [data.buffer] : []);
  }
  scope.postMessage({ kind: 'voice', id: '', data: null, done: true }, []);
};
