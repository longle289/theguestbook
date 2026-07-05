// Photobooth-style frames baked into guest photos on save.
// The photo is normal — the frame makes it a keepsake. V1 ships a fixed
// set for every event; host-curated / fully custom frames become part of
// the Premium branding tier.

export type FrameId = 'none' | 'booth' | 'film' | 'confetti' | 'botanical';

export const FRAMES: { id: FrameId; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'booth', label: 'Photo booth' },
  { id: 'film', label: 'Film strip' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'botanical', label: 'Botanical' },
];

const INK = '#17161c';
const GOLD = '#b8985a';
const SAGE = '#7d8a6f';
const SAGE_LIGHT = '#93a284';
const CONFETTI_COLORS = ['#e8467c', '#f59e0b', '#fdeaf2', '#ffffff', '#f0653f'];

/** Deterministic RNG so confetti bakes the same as any future re-render. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFoliage(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  scale: number,
  flip: boolean
) {
  ctx.save();
  ctx.translate(ox, oy);
  if (flip) ctx.scale(-1, -1);
  ctx.scale(scale, scale);
  // stem
  ctx.strokeStyle = SAGE;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 90);
  ctx.quadraticCurveTo(26, 46, 84, 12);
  ctx.stroke();
  // leaves alternating along the stem
  drawLeaf(ctx, 16, 74, 26, -2.4, SAGE);
  drawLeaf(ctx, 28, 56, 30, 0.5, SAGE_LIGHT);
  drawLeaf(ctx, 44, 40, 28, -2.1, SAGE);
  drawLeaf(ctx, 60, 27, 26, 0.7, SAGE_LIGHT);
  drawLeaf(ctx, 74, 18, 22, -1.9, SAGE);
  // gold berries
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(88, 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 92, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Decode, apply filter, draw the chosen frame, return a JPEG blob. */
export async function bakeFramedPhoto(
  file: Blob,
  cssFilter: string,
  frame: FrameId,
  caption: string
): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const iw = bmp.width;
  const ih = bmp.height;

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;

  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    return c;
  };

  if (frame === 'booth') {
    // Polaroid matte: white border + wider caption strip below.
    const m = Math.round(iw * 0.055);
    const strip = Math.round(iw * 0.2);
    canvas = mk(iw + m * 2, ih + m + strip);
    ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (cssFilter) ctx.filter = cssFilter;
    ctx.drawImage(bmp, m, m);
    ctx.filter = 'none';
    const size = Math.round(strip * 0.34);
    ctx.font = `italic 600 ${size}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, canvas.width / 2, ih + m + strip / 2, canvas.width * 0.9);
  } else {
    canvas = mk(iw, ih);
    ctx = canvas.getContext('2d')!;
    if (cssFilter) ctx.filter = cssFilter;
    ctx.drawImage(bmp, 0, 0);
    ctx.filter = 'none';

    if (frame === 'film') {
      const bar = Math.round(ih * 0.11);
      ctx.fillStyle = '#101012';
      ctx.fillRect(0, 0, iw, bar);
      ctx.fillRect(0, ih - bar, iw, bar);
      const holes = 7;
      const hw = iw / (holes * 2.4);
      const hh = bar * 0.42;
      ctx.fillStyle = '#f2f0ec';
      for (let i = 0; i < holes; i++) {
        const x = (iw / holes) * i + (iw / holes - hw) / 2;
        roundedRect(ctx, x, (bar - hh) / 2, hw, hh, hh * 0.3);
        ctx.fill();
        roundedRect(ctx, x, ih - bar + (bar - hh) / 2, hw, hh, hh * 0.3);
        ctx.fill();
      }
    }

    if (frame === 'confetti') {
      // inner white border
      const inset = iw * 0.03;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = Math.max(3, iw * 0.011);
      roundedRect(ctx, inset, inset, iw - inset * 2, ih - inset * 2, iw * 0.035);
      ctx.stroke();
      // confetti in the edge band
      const rand = mulberry32(7);
      const band = 0.14;
      for (let i = 0; i < 42; i++) {
        const edge = rand();
        let x: number, y: number;
        if (edge < 0.25) { x = rand() * iw; y = rand() * ih * band; }
        else if (edge < 0.5) { x = rand() * iw; y = ih * (1 - band * rand()); }
        else if (edge < 0.75) { x = rand() * iw * band; y = rand() * ih; }
        else { x = iw * (1 - band * rand()); y = rand() * ih; }
        const s = iw * (0.008 + rand() * 0.012);
        ctx.fillStyle = CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        if (rand() > 0.5) {
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-s, -s / 2.4, s * 2, s / 1.2);
        }
        ctx.restore();
      }
      const size = Math.max(20, Math.round(iw * 0.032));
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = size * 0.4;
      ctx.textBaseline = 'bottom';
      ctx.textAlign = 'left';
      ctx.fillText(caption, iw * 0.055, ih - ih * 0.045, iw * 0.85);
      ctx.shadowBlur = 0;
    }

    if (frame === 'botanical') {
      // double border: sage outer, gold hairline inner
      const inset = iw * 0.028;
      ctx.strokeStyle = SAGE;
      ctx.lineWidth = Math.max(2.5, iw * 0.006);
      roundedRect(ctx, inset, inset, iw - inset * 2, ih - inset * 2, iw * 0.02);
      ctx.stroke();
      const inset2 = inset + Math.max(5, iw * 0.014);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = Math.max(1.2, iw * 0.0025);
      roundedRect(ctx, inset2, inset2, iw - inset2 * 2, ih - inset2 * 2, iw * 0.015);
      ctx.stroke();
      const scale = iw / 900;
      drawFoliage(ctx, inset * 1.6, inset * 1.6, scale, false);
      drawFoliage(ctx, iw - inset * 1.6, ih - inset * 1.6, scale, true);
      // caption pill bottom-centre
      const size = Math.max(18, Math.round(iw * 0.028));
      ctx.font = `italic 600 ${size}px Georgia, 'Times New Roman', serif`;
      const tw = ctx.measureText(caption).width;
      const pw = tw + size * 2.2;
      const ph = size * 2;
      const px = (iw - pw) / 2;
      const py = ih - inset2 - ph - ih * 0.02;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      roundedRect(ctx, px, py, pw, ph, ph / 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(caption, iw / 2, py + ph / 2);
    }
  }

  bmp.close();
  const blob = await new Promise<Blob | null>((r) =>
    canvas.toBlob(r, 'image/jpeg', 0.9)
  );
  if (!blob) throw new Error('Could not process photo');
  return blob;
}
