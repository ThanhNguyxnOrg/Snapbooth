import gifWorkerUrl from "gif.js/dist/gif.worker.js?url";
import { getFrame } from "./presets";
import type { FilterId, FrameId, LayoutId, StickerInstance } from "./presets";
import {
  canvasToBlob,
  downscaleForGif,
  loadImage,
  renderPoseFrameCanvas,
  renderStripCanvas
} from "./render";
import { downloadBlob, uploadTemporary } from "./utils";

export type StripRenderOptions = {
  layout: LayoutId;
  frame: FrameId;
  filter: FilterId;
  photos: string[];
  caption: string;
  note: string;
  textScale: number;
  timestamp: string;
  stickers: StickerInstance[];
  captionFont: string;
  vignette: number;
  grain: number;
};

export type ExportImageFormat = "png" | "jpeg" | "webp";

const FORMAT_META: Record<ExportImageFormat, { mime: string; ext: string; quality?: number }> = {
  png: { mime: "image/png", ext: ".png" },
  jpeg: { mime: "image/jpeg", ext: ".jpg", quality: 0.92 },
  webp: { mime: "image/webp", ext: ".webp", quality: 0.9 }
};

export async function exportStripImage(
  options: StripRenderOptions,
  baseFilename: string,
  format: ExportImageFormat = "png"
): Promise<void> {
  const { mime, ext, quality } = FORMAT_META[format];
  const canvas = await renderStripCanvas(options);
  const blob = await canvasToBlob(canvas, mime, quality);
  downloadBlob(blob, baseFilename.replace(/\.png$/i, ext));
}

export async function copyStripPngToClipboard(options: StripRenderOptions): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    return false;
  }
  const canvas = await renderStripCanvas(options);
  const blob = await canvasToBlob(canvas, "image/png");
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  return true;
}

async function encodeGifFrames(
  width: number,
  height: number,
  addFrames: (gif: { addFrame: (el: HTMLCanvasElement, opts: { delay: number; copy: boolean }) => void }) => void,
  onProgress: (progress: number) => void
): Promise<Blob> {
  const { default: GIF } = await import("gif.js");
  return new Promise((resolve) => {
    const gif = new GIF({
      workers: 2,
      quality: 10,
      width,
      height,
      workerScript: gifWorkerUrl
    });
    addFrames(gif);
    gif.on("progress", onProgress);
    gif.on("finished", (blob: Blob) => resolve(blob));
    gif.render();
  });
}

export async function exportAnimatedStripGif(
  options: StripRenderOptions,
  baseFilename: string,
  onProgress: (progress: number) => void
): Promise<void> {
  const fullCanvas = await renderStripCanvas(options);
  const canvas = downscaleForGif(fullCanvas);
  const temp = document.createElement("canvas");
  temp.width = canvas.width;
  temp.height = canvas.height;
  const ctx = temp.getContext("2d");
  const paper = getFrame(options.frame).paper;
  const frames = 18;

  const blob = await encodeGifFrames(
    canvas.width,
    canvas.height,
    (gif) => {
      for (let index = 0; index < frames; index += 1) {
        if (!ctx) continue;
        const phase = Math.sin((index / (frames - 1)) * Math.PI);
        const scale = 1 + phase * 0.035;
        const width = canvas.width * scale;
        const height = canvas.height * scale;
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, temp.width, temp.height);
        ctx.drawImage(canvas, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        gif.addFrame(temp, { delay: 90, copy: true });
      }
    },
    onProgress
  );

  downloadBlob(blob, baseFilename.replace(/\.png$/i, ".gif"));
}

export async function exportPoseBoomerangGif(
  options: StripRenderOptions,
  baseFilename: string,
  onProgress: (progress: number) => void
): Promise<void> {
  const images = await Promise.all(options.photos.map(loadImage));
  const keyedImages = images.map((image, index) => ({ image, index }));
  const sequence =
    keyedImages.length > 1
      ? [...keyedImages, ...keyedImages.slice(1, -1).reverse()]
      : keyedImages;

  const renderPose = (image: HTMLImageElement, index: number) =>
    downscaleForGif(
      renderPoseFrameCanvas({
        layout: options.layout,
        frame: options.frame,
        image,
        caption: options.caption,
        note: options.note,
        textScale: options.textScale,
        timestamp: options.timestamp,
        index: index + 1,
        total: images.length,
        captionFont: options.captionFont,
        vignette: options.vignette,
        grain: options.grain
      })
    );

  const first = renderPose(sequence[0].image, sequence[0].index);
  const blob = await encodeGifFrames(
    first.width,
    first.height,
    (gif) => {
      sequence.forEach(({ image, index }) => {
        gif.addFrame(renderPose(image, index), { delay: index === 0 ? 320 : 170, copy: true });
      });
    },
    onProgress
  );

  downloadBlob(blob, baseFilename.replace(/\.png$/i, "_boomerang.gif"));
}

export async function exportSocialPoster(
  options: StripRenderOptions,
  baseFilename: string,
  ratio: "story" | "post"
): Promise<void> {
  const stripCanvas = await renderStripCanvas(options);
  const targetWidth = 1080;
  const targetHeight = ratio === "story" ? 1920 : 1350;

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const frameSpec = getFrame(options.frame);
  const gradient = ctx.createLinearGradient(0, 0, targetWidth, targetHeight);
  gradient.addColorStop(0, frameSpec.paper);
  gradient.addColorStop(0.5, frameSpec.paper);
  gradient.addColorStop(1, ratio === "story" ? frameSpec.accent : frameSpec.paper);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  ctx.fillStyle = "rgba(20,20,20,0.03)";
  for (let dot = 0; dot < 300; dot += 1) {
    const x = (dot * 47) % targetWidth;
    const y = (dot * 71) % targetHeight;
    ctx.fillRect(x, y, 3, 3);
  }

  const padY = ratio === "story" ? targetHeight * 0.12 : targetHeight * 0.1;
  const maxStripHeight = targetHeight - padY * 2;
  const scale = maxStripHeight / stripCanvas.height;
  const stripW = stripCanvas.width * scale;
  const stripH = stripCanvas.height * scale;
  const stripX = (targetWidth - stripW) / 2;
  const stripY = (targetHeight - stripH) / 2;

  ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;
  ctx.drawImage(stripCanvas, stripX, stripY, stripW, stripH);

  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = frameSpec.ink;
  ctx.textAlign = "center";
  ctx.font = ratio === "story"
    ? "bold 24px ui-monospace, 'SFMono-Regular', monospace"
    : "bold 20px ui-monospace, 'SFMono-Regular', monospace";
  ctx.fillText(
    ratio === "story" ? "SNAPBOOTH / BROWSER DARKROOM" : "SNAPBOOTH",
    targetWidth / 2,
    ratio === "story" ? targetHeight - 80 : targetHeight - 50
  );

  const blob = await canvasToBlob(canvas, "image/png");
  downloadBlob(blob, baseFilename.replace(/\.png$/i, `_${ratio}.png`));
}

export async function createTemporaryQrShare(
  options: StripRenderOptions,
  baseFilename: string
): Promise<{ qr: string; link: string }> {
  const canvas = await renderStripCanvas(options);
  const blob = await canvasToBlob(canvas, "image/png");
  const link = await uploadTemporary(blob, baseFilename);
  const { default: QRCode } = await import("qrcode");
  const qr = await QRCode.toDataURL(link, {
    margin: 1,
    width: 260,
    color: {
      dark: "#141414",
      light: "#FFFFFF"
    }
  });
  return { qr, link };
}
