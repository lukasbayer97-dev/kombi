import type { CutoutReply, CutoutRequest } from "./cutout.worker";

/** Size of the files that background removal loads once, in megabytes, as sent compressed. */
export const CUTOUT_DOWNLOAD_MB = 48;

let worker: Worker | undefined;
let lastId = 0;

/**
 * Removes the background of a photo on this device; the photo is not sent
 * anywhere. The only place that knows which tool does it.
 * Progress runs from 0 to 1 while the tool loads, once per visit.
 */
export function cutOut(photo: Blob, onProgress: (share: number) => void): Promise<Blob> {
  worker ??= new Worker(new URL("./cutout.worker.ts", import.meta.url), { type: "module" });
  const current = worker;
  const id = ++lastId;
  return new Promise((resolve, reject) => {
    const stop = () => {
      current.removeEventListener("message", onMessage);
      current.removeEventListener("error", onError);
    };
    const fail = (reason: string) => {
      stop();
      // Start fresh next time: the tool remembers a failed download.
      if (worker === current) worker = undefined;
      reject(new Error(reason));
    };
    const onMessage = ({ data }: MessageEvent<CutoutReply>) => {
      if (data.id !== id) return;
      if ("progress" in data) return onProgress(data.progress);
      if ("error" in data) return fail(data.error);
      stop();
      resolve(data.result);
    };
    const onError = (event: ErrorEvent) => fail(event.message || "The background removal stopped");
    current.addEventListener("message", onMessage);
    current.addEventListener("error", onError);
    current.postMessage({ id, photo, publicPath: new URL("/cutout/", location.origin).href } satisfies CutoutRequest);
  });
}
