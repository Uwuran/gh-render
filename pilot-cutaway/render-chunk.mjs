// Wrapper pilot: render chunk explainer-video, scene kita sendiri.
// Upstream tidak diubah; di CI upstream di-clone ke ./explainer-video.
import fs from "node:fs";
const upstream = fs.existsSync(new URL("../explainer-video/core/render/render-video.mjs", import.meta.url))
  ? "../explainer-video/core/render/render-video.mjs"
  : "../github-downloads/explainer-video/core/render/render-video.mjs";
const { renderExplainer } = await import(upstream);
const [target, startFrameS, framesS, fpsS, out] = process.argv.slice(2);
const startFrame = Number(startFrameS), frames = Number(framesS), fps = Number(fpsS);
if (!target || !out || !(frames > 0) || !(fps > 0)) { console.error("usage: render-chunk.mjs <target> <startFrame> <frames> <fps> <out>"); process.exit(2); }
const t0 = Date.now();
await renderExplainer({ target, aspect: "9:16", fps, startTime: startFrame / fps, duration: frames / fps, outMp4: out });
console.log(JSON.stringify({ ok: true, startFrame, frames, fps, out, render_ms: Date.now() - t0 }));
