type Vec = [number, number, number];

/** Sent to the canvas's parent to puff the fish up for a while. */
export const POKE = "pufferfish:poke";

const INK = "#17150f";
const YELLOW = "#ffc21a";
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

export type Placement = {
  x: number;
  y: number;
  size: number;
  /** Line weight relative to the size of the fish. */
  weight: number;
  /** Puffs the fish up to at least this much, from 0 to 1. */
  puff: number;
  /** 1 faces left, -1 faces right, anything between is mid-turn. */
  facing: number;
  /** Colour of the back and fins. */
  back?: string;
};

type View = {
  width: number;
  height: number;
  puff: number;
  dt: number;
  still: boolean;
};

const createSpines = () =>
  Array.from({ length: SPINES }, (_, index) => {
    const y = 1 - (2 * (index + 0.5)) / SPINES;
    const radius = Math.sqrt(1 - y * y);
    const angle = index * GOLDEN_ANGLE;
    const unit: Vec = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    const patch =
      Math.sin(unit[0] * 5.1 + 1.3) * Math.cos(unit[2] * 4.3) +
      Math.sin(unit[1] * 6.2 + unit[0] * 3);
    return { unit, patch, jitter: noise(index + 1) };
  });

/** Draws the fish wherever `place` puts it, every frame. */
export function mountPufferfish(
  canvas: HTMLCanvasElement,
  place: (view: View) => Placement,
) {
  const spines = createSpines();
  const context = canvas.getContext("2d");
  const stage = canvas.parentElement;
  if (!context || !stage) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: -1000, y: -1000, seen: false };
  let width = 0;
  let height = 0;
  let puff = 0;
  let velocity = 0;
  let heldUntil = 0;
  let yaw = 0.42;
  let pitch = 0;
  let gazeX = -0.3;
  let gazeY = 0.1;
  let frame = 0;
  let last = performance.now();

  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context!.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function onPointerMove(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const scale = canvas.clientWidth / (box.width || 1);
    pointer.x = (event.clientX - box.left) * scale;
    pointer.y = (event.clientY - box.top) * scale;
    pointer.seen = true;
  }

  function poke() {
    heldUntil = performance.now() + 2600;
    velocity += 3;
  }

  function step(now: number) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const still = reducedMotion.matches;

    const placement = place({ width, height, puff, dt, still });
    const { x: centerX, y: centerY, size } = placement;
    const dx = pointer.x - centerX;
    const dy = pointer.y - centerY;
    const distance = Math.hypot(dx, dy);

    const held = now < heldUntil;
    const nearness = pointer.seen
      ? clamp(1 - (distance - size) / (size * 1.6), 0, 1)
      : 0;
    const target = Math.max(held ? 1 : nearness * 0.38, placement.puff);
    if (still) {
      puff = target;
    } else {
      const stiffness = target > puff ? 130 : 14;
      const damping = target > puff ? 13 : 8;
      velocity += ((target - puff) * stiffness - velocity * damping) * dt;
      puff = clamp(puff + velocity * dt, -0.05, 1.12);
    }

    const follow = still ? 1 : 1 - Math.exp(-dt * 5);
    const lookX = pointer.seen ? clamp(dx / (width * 0.5), -1, 1) : -0.3;
    const lookY = pointer.seen ? clamp(dy / (height * 0.5), -1, 1) : 0.1;
    gazeX = mix(gazeX, lookX, follow * 1.4 > 1 ? 1 : follow * 1.4);
    gazeY = mix(gazeY, lookY, follow * 1.4 > 1 ? 1 : follow * 1.4);
    yaw = mix(yaw, 0.5 + lookX * 0.42, follow * 0.6);
    pitch = mix(pitch, lookY * 0.2, follow * 0.6);

    draw(now / 1000, placement, still);
  }

  function draw(
    time: number,
    { x: centerX, y: centerY, size, weight, facing, back = YELLOW }: Placement,
    still: boolean,
  ) {
    const ctx = context!;
    const p = clamp(puff, 0, 1.12);
    const [a, b, c] = [
      mix(1.14, 1.18, p),
      mix(0.82, 1.14, p),
      mix(0.84, 1.14, p),
    ];
    const bob = still ? 0 : Math.sin(time * 1.3) * size * 0.045;
    const roll = still ? 0 : Math.sin(time * 0.9) * 0.025;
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

    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(centerX, centerY + bob);
    ctx.scale(mirror, 1);
    ctx.rotate(roll);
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
      ctx.fillStyle = back;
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
    ctx.fillStyle = "#fff";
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
    ctx.fillStyle = back;
    ctx.fill();

    strokeSpines();

    const drawEye = (side: 1 | -1) => {
      const unit = normalize([-0.62, 0.36, 0.7 * side]);
      const normal = normalize([unit[0] / a, unit[1] / b, unit[2] / c]);
      const facing = rotate(normal);
      if (facing[2] < 0.04) return;
      const [x, y] = project([unit[0] * a, unit[1] * b, unit[2] * c]);
      const radius = size * mix(0.2, 0.215, p);
      const squeeze = clamp(facing[2] * 1.25, 0.25, 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(squeeze, 1);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.lineWidth = size * 0.02;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(
        gazeX * mirror * radius * 0.36,
        gazeY * radius * 0.36,
        radius * mix(0.52, 0.4, p),
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = INK;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(
        gazeX * mirror * radius * 0.36 - radius * 0.17,
        gazeY * radius * 0.36 - radius * 0.19,
        radius * 0.13,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
    };
    drawEye(-1);
    drawEye(1);

    const [mouthX, mouthY] = project([-a * 0.96, -0.03, 0]);
    ctx.fillStyle = back;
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
  }

  function loop(now: number) {
    step(now);
    frame = requestAnimationFrame(loop);
  }

  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  });
  const sizing = new ResizeObserver(resize);

  resize();
  sizing.observe(canvas);
  visibility.observe(canvas);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  stage.addEventListener(POKE, poke);

  return () => {
    cancelAnimationFrame(frame);
    sizing.disconnect();
    visibility.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    stage.removeEventListener(POKE, poke);
  };
}
