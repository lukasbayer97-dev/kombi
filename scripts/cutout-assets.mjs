/**
 * Puts the background removal model and its runtime into public/cutout, so
 * they come from the same place as the app. Runs before dev and build.
 */
import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const model = path.join(root, "node_modules/@imgly/background-removal-data/dist");
const runtime = path.join(root, "node_modules/onnxruntime-web/dist");
const target = path.join(root, "public/cutout");

const { version } = JSON.parse(await readFile(path.join(runtime, "../package.json"), "utf8"));
const catalog = JSON.parse(await readFile(path.join(model, "resources.json"), "utf8"));
const small = catalog["/models/small"];

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });

// The library asks for the model under its newer name.
const chunks = small.chunks.map(({ hash, offsets }) => ({ name: hash, offsets }));
const resources = { "/models/isnet_quint8": { ...small, chunks } };
await Promise.all(small.chunks.map(({ hash }) => copyFile(path.join(model, hash), path.join(target, hash))));

for (const [file, mime] of [["ort-wasm-simd-threaded.wasm", "application/wasm"], ["ort-wasm-simd-threaded.mjs", "text/javascript"]]) {
  const name = `${version}-${file}`;
  const { size } = await stat(path.join(runtime, file));
  await copyFile(path.join(runtime, file), path.join(target, name));
  resources[`/onnxruntime-web/${file}`] = { size, mime, chunks: [{ name, offsets: [0, size] }] };
}

await writeFile(path.join(target, "resources.json"), JSON.stringify(resources));
