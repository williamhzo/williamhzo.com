import { mix } from "./pufferfish";

const INK = "#17150f";
const SPINES = 90;
const GOLDEN_RATIO = 0.618034;

const spines = Array.from({ length: SPINES }, (_, index) => ({
  across: (index * GOLDEN_RATIO) % 1,
  away: (index + 0.6) / SPINES,
  isMarked: Math.sin(index * 5.1) > 0.55,
}));

/** Draws both eyelids seen from behind the eye. `shut` is 0 with them out of the way and 1 where they meet. */
export function drawEyelids(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shut: number,
) {
  if (shut <= 0.001) return;
  const line = Math.max(5, Math.min(width, height) * 0.011);
  // The corners of the eye come together before the middle does.
  const corners = shut ** 0.75;
  const lid = (side: 1 | -1) => {
    const isUpper = side === 1;
    const corner = mix(isUpper ? -0.14 : 1.14, 0.54, corners) * height;
    const middle = mix(isUpper ? -0.34 : 1.3, 0.76, shut) * height;
    const edge = (t: number) =>
      (1 - t) ** 2 * corner + 2 * t * (1 - t) * middle + t ** 2 * corner;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-line, corner);
    ctx.quadraticCurveTo(width / 2, middle, width + line, corner);
    ctx.lineTo(width + line, isUpper ? -height : height * 2);
    ctx.lineTo(-line, isUpper ? -height : height * 2);
    ctx.closePath();
    ctx.fillStyle = isUpper ? "#ffc21a" : "#fff";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.clip();
    ctx.lineCap = "round";
    ctx.globalAlpha = isUpper ? 1 : 0.5;
    for (const { across, away, isMarked } of spines) {
      // Skin bunches up as the lid opens and spreads as it closes.
      const x = across * width;
      const y =
        edge(across) - side * (line * 2.4 + away * height * mix(0.5, 1, shut));
      const lean = (across - 0.5) * 1.5;
      const length = height * (isMarked ? 0.075 : 0.055) * mix(0.6, 1, shut);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.sin(lean) * length,
        y - side * Math.cos(lean) * length,
      );
      ctx.lineWidth = line * (isUpper ? (isMarked ? 1 : 0.42) : 0.28);
      ctx.stroke();
    }
    ctx.restore();
  };
  lid(-1);
  lid(1);
}
