type Vec = [number, number, number];

const INK = "#17150f";
const YELLOW = "#ffc21a";
const WHITE = "#fff";
const SPINES = 300;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const mix = (from: number, to: number, t: number) =>
  from + (to - from) * t;
export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const normalize = ([x, y, z]: Vec): Vec => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

export type Fish = {
  x: number;
  y: number;
  size: number;
  /** Line weight relative to the size of the fish. */
  weight: number;
  puff: number;
  /** 1 faces left, -1 faces right, anything between is mid-turn. */
  facing: number;
  yaw: number;
  pitch: number;
  gazeX: number;
  gazeY: number;
  /** Tilt in radians. */
  roll: number;
  /** Taller above 1, flatter below. Keeps its volume. */
  stretch: number;
  /** How much of the eye the pupil fills. */
  pupil?: number;
  /** Cuts the pupil out of the canvas, to see the page through it. */
  hollow?: boolean;
};

export type Pupil = { x: number; y: number; radius: number };

const spines = Array.from({ length: SPINES }, (_, index) => {
  const y = 1 - (2 * (index + 0.5)) / SPINES;
  const radius = Math.sqrt(1 - y * y);
  const angle = index * GOLDEN_ANGLE;
  const unit: Vec = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
  const patch =
    Math.sin(unit[0] * 5.1 + 1.3) * Math.cos(unit[2] * 4.3) +
    Math.sin(unit[1] * 6.2 + unit[0] * 3);
  return { unit, patch, jitter: noise(index + 1) };
});

/** Where the near eye is, relative to the middle of the fish. */
export function eyeOf({
  size,
  puff,
  yaw,
  pitch,
  stretch,
}: Pick<Fish, "size" | "puff" | "yaw" | "pitch" | "stretch">) {
  const p = clamp(puff, 0, 1.12);
  const [ux, uy, uz] = normalize([-0.62, 0.36, 0.7]);
  const [x, y, z] = [
    ux * mix(1.14, 1.18, p),
    uy * mix(0.82, 1.14, p),
    uz * mix(0.84, 1.14, p),
  ];
  const near = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return {
    x: ((x * Math.cos(yaw) + z * Math.sin(yaw)) * size) / Math.sqrt(stretch),
    y:
      -(y * Math.cos(pitch) - near * Math.sin(pitch)) *
      size *
      Math.sqrt(stretch),
  };
}

/** Draws the fish and returns where its pupil ended up. */
export function drawFish(
  ctx: CanvasRenderingContext2D,
  time: number,
  fish: Fish,
  still: boolean,
): Pupil {
  const {
    x: centerX,
    y: centerY,
    size,
    weight,
    facing,
    puff,
    yaw,
    pitch,
    gazeX,
    gazeY,
  } = fish;
  const p = clamp(puff, 0, 1.12);
  const [a, b, c] = [
    mix(1.14, 1.18, p),
    mix(0.82, 1.14, p),
    mix(0.84, 1.14, p),
  ];
  const bob = still ? 0 : Math.sin(time * 1.3) * Math.min(size, 90) * 0.03;
  const roll = fish.roll + (still ? 0 : Math.sin(time * 0.9) * 0.025);
  const pupil: Pupil = { x: centerX, y: centerY, radius: 0 };
  const swim = still ? 0 : time;
  const mirror = facing < 0 ? -1 : 1;
  const turn = mix(Math.PI / 2, yaw, Math.abs(facing));
  const [cosYaw, sinYaw, cosPitch, sinPitch] = [
    Math.cos(turn),
    Math.sin(turn),
    Math.cos(pitch),
    Math.sin(pitch),
  ];

  const rotate = ([x, y, z]: Vec): Vec => {
    const rx = x * cosYaw + z * sinYaw;
    const rz = -x * sinYaw + z * cosYaw;
    return [rx, y * cosPitch - rz * sinPitch, y * sinPitch + rz * cosPitch];
  };
  const project = (point: Vec): Vec => {
    const [x, y, z] = rotate(point);
    return [x * size, -y * size, z];
  };

  ctx.save();
  ctx.translate(centerX, centerY + bob);
  ctx.rotate(roll);
  ctx.scale(mirror / Math.sqrt(fish.stretch), Math.sqrt(fish.stretch));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const bodyHalfWidth = Math.hypot(a * cosYaw, c * sinYaw) * size;
  const drawFin = (
    root: Vec,
    reach: (t: number) => Vec,
    rays: number,
    spread: number,
  ) => {
    const [rootX, rootY] = project(root);
    const tips = Array.from({ length: rays }, (_, i) =>
      project(reach(i / (rays - 1))),
    );
    ctx.beginPath();
    ctx.moveTo(rootX, rootY - spread);
    for (const [x, y] of tips) ctx.lineTo(x, y);
    ctx.lineTo(rootX, rootY + spread);
    ctx.closePath();
    ctx.fillStyle = YELLOW;
    ctx.fill();
    ctx.strokeStyle = INK;
    // Finer on a tiny fish, or the rays run together.
    ctx.lineWidth = size < 25 ? size / 36 : clamp(size / 90, 0.7, 1.4);
    for (const [i, [x, y]] of tips.entries()) {
      const offset = mix(-spread, spread, i / (rays - 1));
      ctx.beginPath();
      ctx.moveTo(rootX, rootY + offset);
      ctx.quadraticCurveTo(
        mix(rootX, x, 0.5),
        mix(rootY + offset, y, 0.35),
        x,
        y,
      );
      ctx.stroke();
    }
  };

  const wag = Math.sin(swim * 3.1) * 0.16;
  drawFin(
    [a * 0.93, 0.02, 0],
    (t) => [
      a + 0.4 - Math.abs(t - 0.5) * 0.1,
      mix(0.25, -0.25, t),
      wag * (0.6 + t),
    ],
    9,
    size * 0.09,
  );
  drawFin(
    [a * 0.62, b * 0.7, 0],
    (t) => [a * 0.7 + t * 0.26, b * 0.7 + 0.26 - t * 0.16, wag * 0.6],
    6,
    size * 0.05,
  );
  drawFin(
    [a * 0.62, -b * 0.72, 0],
    (t) => [a * 0.7 + t * 0.24, -b * 0.72 - 0.2 + t * 0.12, wag * 0.6],
    5,
    size * 0.04,
  );

  const strokes = {
    belly: { path: new Path2D(), width: 1.25, alpha: 0.62 },
    back: { path: new Path2D(), width: 1.9, alpha: 1 },
    marked: { path: new Path2D(), width: 4.4, alpha: 1 },
  };
  for (const { unit, patch, jitter } of spines) {
    const point: Vec = [unit[0] * a, unit[1] * b, unit[2] * c];
    const normal = normalize([unit[0] / a, unit[1] / b, unit[2] / c]);
    const facing = rotate(normal)[2];
    if (facing < -0.12) continue;
    if (unit[0] < -0.94) continue;

    const raised = clamp(p * 1.25 - jitter * 0.25, 0, 1);
    const direction = normalize([
      mix(0.9, normal[0], raised) + normal[0] * 0.1,
      mix(normal[1] * 0.25, normal[1], raised),
      mix(normal[2] * 0.25, normal[2], raised),
    ]);
    const back = unit[1] > 0.12;
    const marked = back && patch > 0.35;
    const length =
      (0.045 + jitter * 0.03) * (marked ? 1.5 : 1) +
      raised * (0.15 + jitter * 0.1);
    const [x1, y1] = project(point);
    const [x2, y2] = project([
      point[0] + direction[0] * length,
      point[1] + direction[1] * length,
      point[2] + direction[2] * length,
    ]);
    const { path } = strokes[marked ? "marked" : back ? "back" : "belly"];
    path.moveTo(x1, y1);
    path.lineTo(x2, y2);
  }
  const strokeSpines = () => {
    ctx.strokeStyle = INK;
    for (const { path, width: base, alpha } of Object.values(strokes)) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth =
        base * mix(1, 0.72, clamp(p, 0, 1)) * (size / 220) * weight;
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;
  };

  const bodyHeight = b * size;
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyHalfWidth, bodyHeight, 0, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.lineWidth = size * 0.012 * weight;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    bodyHalfWidth,
    bodyHeight,
    0,
    Math.PI * 0.99,
    Math.PI * 2.02,
  );
  ctx.quadraticCurveTo(
    bodyHalfWidth * 0.1,
    bodyHeight * 0.5,
    -bodyHalfWidth,
    bodyHeight * 0.03,
  );
  ctx.fillStyle = YELLOW;
  ctx.fill();

  strokeSpines();

  const drawEye = (side: 1 | -1) => {
    const unit = normalize([-0.62, 0.36, 0.7 * side]);
    const normal = normalize([unit[0] / a, unit[1] / b, unit[2] / c]);
    const facing = rotate(normal);
    if (facing[2] < 0.04) return;
    const [x, y] = project([unit[0] * a, unit[1] * b, unit[2] * c]);
    const radius = size * mix(0.2, 0.215, clamp(p, 0, 1));
    const squeeze = clamp(facing[2] * 1.25, 0.25, 1);
    const pupilRadius = radius * (fish.pupil ?? mix(0.52, 0.4, p));
    // There is always some white between the pupil and the rim, also at an angle.
    const room = Math.max(0, 0.95 - (pupilRadius / radius) * 1.05);
    const reach =
      (radius * Math.min(0.36, room)) / Math.max(1, Math.hypot(gazeX, gazeY));
    const lookX = gazeX * mirror * reach;
    const lookY = gazeY * reach;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(squeeze, 1);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.lineWidth = size * 0.02;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lookX, lookY, pupilRadius, 0, Math.PI * 2);
    if (side === 1 && pupilRadius * squeeze > pupil.radius) {
      const matrix = ctx.getTransform();
      const at = matrix.transformPoint({ x: lookX, y: lookY });
      const ratio = ctx.canvas.width / ctx.canvas.clientWidth;
      pupil.x = at.x / ratio;
      pupil.y = at.y / ratio;
      pupil.radius = pupilRadius * squeeze;
    }
    ctx.fillStyle = INK;
    if (fish.hollow && side === 1)
      ctx.globalCompositeOperation = "destination-out";
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    if (!(fish.hollow && side === 1)) {
      ctx.beginPath();
      ctx.arc(
        lookX - pupilRadius * 0.36,
        lookY - pupilRadius * 0.4,
        radius * 0.13,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = WHITE;
      ctx.fill();
    }
    ctx.restore();
  };
  drawEye(-1);
  drawEye(1);

  const [mouthX, mouthY] = project([-a * 0.96, -0.03, 0]);
  ctx.fillStyle = YELLOW;
  ctx.strokeStyle = INK;
  ctx.lineWidth = size * 0.018;
  for (const lip of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      mouthX,
      mouthY + lip * size * mix(0.032, 0.05, p),
      size * 0.075,
      size * 0.042,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
  }

  const flap = Math.sin(swim * 6.4) * 0.16;
  drawFin(
    [0.02, -0.08, c * 0.99],
    (t) => [
      0.36 - Math.abs(t - 0.45) * 0.1,
      mix(0.16, -0.3, t) - 0.06,
      c + 0.16 + flap,
    ],
    7,
    size * 0.05,
  );
  ctx.restore();
  return pupil;
}
