import { removeBackground } from "@imgly/background-removal";

export interface CutoutRequest { id: number; photo: Blob; publicPath: string }
export type CutoutReply = { id: number } & ({ progress: number } | { result: Blob } | { error: string });

const reply = (message: CutoutReply) => self.postMessage(message);

self.onmessage = async ({ data: { id, photo, publicPath } }: MessageEvent<CutoutRequest>) => {
  const loaded = new Map<string, [number, number]>();
  try {
    const result = await removeBackground(photo, {
      model: "isnet_quint8", // the small one
      publicPath,
      output: { format: "image/png" },
      progress: (key, current, total) => {
        if (!key.startsWith("fetch:")) return;
        loaded.set(key, [current, total]);
        // The model is by far the largest file, so it stands for the whole download.
        const model = loaded.get("fetch:/models/isnet_quint8");
        if (model) reply({ id, progress: model[0] / model[1] });
      },
    });
    reply({ id, result });
  } catch (error) {
    reply({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
