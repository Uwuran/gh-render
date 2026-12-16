// Wrapper Farland: render satu chunk frame-range explainer-video.
// Memanggil renderExplainer upstream apa adanya (startTime + duration);
// tidak mengubah file repo pihak ketiga.
import { renderExplainer } from "../explainer-video/core/render/render-video.mjs";

const [target, startFrameS, framesS, fpsS, out] = process.argv.slice(2);
const startFrame = Number(startFrameS);
const frames = Number(framesS);
const fps = Number(fpsS);
if (!target || !out || !(frames > 0) || !(fps > 0)) {
  console.error("usage: render-chunk.mjs <target> <startFrame> <frames> <fps> <out.mp4>");
  process.exit(2);
}
const t0 = Date.now();
await renderExplainer({
  target,
  aspect: "9:16",
  fps,
  startTime: startFrame / fps,
  duration: frames / fps,
  outMp4: out,
});
console.log(JSON.stringify({
  ok: true, startFrame, frames, fps, out,
  render_ms: Date.now() - t0,
}));
