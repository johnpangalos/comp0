// Orthographic diorama. Drawing and picking use the same projected triangles
// so a point on a sloped roof stays put as the camera moves.
export type View = { yaw: number; pitch: number; zoom: number };
export type Point = { x: number; y: number; z: number };
export type Face = { a: Point; b: Point; c: Point; color: number; part: string };
const width = 960;
const height = 600;
const tau = Math.PI * 2;
const faces: Face[] = [];

function buildIsland() {
  let part = "Water";
  function face(a: Point, b: Point, c: Point, color: number, light = 1) {
    const channel = (shift: number) => Math.min(255, ((color >> shift) & 255) * light) | 0;
    faces.push({ a, b, c, color: (channel(16) << 16) | (channel(8) << 8) | channel(0), part });
  }

  // Stacked rings form the polygonal cliffs, tower, lantern and trees.
  function tier(
    x: number,
    z: number,
    y: number,
    top: number,
    radius: number,
    end: number,
    color: number,
    sides = 20,
    rough = 0,
  ) {
    function vertex(i: number, h: number, r: number) {
      const angle = (tau * (i % sides)) / sides;
      const distance = r * (1 + rough * Math.sin(angle * 7));
      return { x: x + distance * Math.cos(angle), z: z + distance * Math.sin(angle), y: h };
    }
    for (let i = 0; i < sides; i++) {
      const a = vertex(i, y, radius),
        b = vertex(i + 1, y, radius);
      const c = vertex(i, top, end),
        d = vertex(i + 1, top, end);
      const light = 0.81 - 0.19 * Math.cos((tau * (i + 0.5)) / sides + 0.55);
      face(a, b, c, color, light);
      if (end > 0) {
        face(b, c, d, color, light);
        face(c, d, { x, y: top, z }, color);
      }
    }
  }

  function box(x: number, z: number, y: number, w: number, h: number, d: number, color: number) {
    const corners = [-1, 1, 1, -1].map((sign, i) => ({
      x: x + (sign * w) / 2,
      y,
      z: z + ((i < 2 ? -1 : 1) * d) / 2,
    }));
    const roof = corners.map((p) => ({ ...p, y: y + h }));
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      const light = [0.78, 0.65, 0.95, 1][i]!;
      face(corners[i]!, corners[n]!, roof[i]!, color, light);
      face(roof[i]!, roof[n]!, corners[n]!, color, light);
    }
    face(roof[0]!, roof[1]!, roof[2]!, color);
    face(roof[0]!, roof[2]!, roof[3]!, color);
  }

  const cream = 0xfff0cc,
    red = 0xff5734,
    navy = 0x203b50,
    gold = 0xffc044;
  tier(0, 0, -0.15, 0, 2.25, 2.34, 0x13879b, 48);
  tier(0, 0, 0, 0.04, 2.34, 2.32, 0x46c9cc, 48);
  for (let i = 0; i < 28; i++) {
    const a = 2.4 * i,
      r = 1.86 + (i % 4) * 0.09;
    box(r * Math.cos(a), r * Math.sin(a), 0.04, 0.09 + (i % 3) * 0.07, 0.012, 0.034, 0xc0f4e3);
  }
  part = "Rocky shore";
  tier(0, 0, 0.04, 0.39, 1.8, 1.51, 0x687685, 17, 0.1);
  tier(0, 0, 0.39, 0.45, 1.53, 1.5, 0xaac66e, 17, 0.1);
  for (let i = 0; i < 17; i++) {
    const a = 2.4 * i,
      r = 1.7 + (i % 3) * 0.11;
    tier(
      r * Math.cos(a),
      r * Math.sin(a),
      0.04,
      0.15 + (i % 4) * 0.08,
      0.22,
      0.13,
      i % 2 ? 0x94a2a3 : 0x516279,
      6,
      0.24,
    );
  }

  part = "Lighthouse";
  const x = -0.38,
    z = -0.18;
  tier(x, z, 0.45, 0.61, 0.69, 0.68, navy);
  tier(x, z, 0.61, 0.7, 0.64, 0.64, cream);
  for (let i = 0; i < 5; i++) {
    tier(
      x,
      z,
      0.7 + i * 0.46,
      0.7 + (i + 1) * 0.46,
      0.56 - i * 0.04,
      0.52 - i * 0.04,
      i % 2 ? red : cream,
    );
  }
  box(x, z + 0.54, 0.7, 0.24, 0.43, 0.06, navy);
  box(x, z + 0.58, 0.7, 0.17, 0.39, 0.025, 0xd18c45);
  for (let i = 0; i < 3; i++) {
    box(x, z + 0.504 - i * 0.04, 1.33 + i * 0.46, 0.12, 0.21, 0.04, navy);
    box(x + 0.504 - i * 0.04, z, 1.33 + i * 0.46, 0.04, 0.21, 0.12, navy);
  }
  part = "Lantern";
  tier(x, z, 3, 3.14, 0.38, 0.57, navy);
  tier(x, z, 3.14, 3.22, 0.57, 0.57, 0x3c5766);
  tier(x, z, 3.22, 3.7, 0.32, 0.32, gold, 10);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    tier(x + 0.54 * Math.cos(a), z + 0.54 * Math.sin(a), 3.22, 3.4, 0.013, 0.013, navy, 5);
    if (i % 2 === 0)
      tier(x + 0.32 * Math.cos(a), z + 0.32 * Math.sin(a), 3.22, 3.7, 0.022, 0.022, navy, 5);
  }
  const radius = 0.54;
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      b = (tau * (i + 1)) / 12;
    const p = { x: x + radius * Math.cos(a), z: z + radius * Math.sin(a), y: 3.4 };
    const q = { x: x + radius * Math.cos(b), z: z + radius * Math.sin(b), y: 3.4 };
    face(p, q, { ...p, y: 3.43 }, navy);
    face({ ...p, y: 3.43 }, q, { ...q, y: 3.43 }, navy);
  }
  tier(x, z, 3.7, 3.75, 0.46, 0.46, navy);
  tier(x, z, 3.75, 4.04, 0.46, 0.06, red);
  tier(x, z, 4.04, 4.23, 0.04, 0.025, navy, 8);

  part = "Keeper’s cottage";
  box(0.86, 0.37, 0.45, 0.85, 0.63, 0.74, cream);
  box(0.86, 0.75, 0.46, 0.21, 0.43, 0.04, navy);
  for (const sign of [-1, 1]) {
    box(0.86 + sign * 0.28, 0.75, 0.7, 0.14, 0.19, 0.04, navy);
    box(0.86 + sign * 0.28, 0.775, 0.73, 0.1, 0.13, 0.02, gold);
    const edge = 0.37 + sign * 0.46;
    const a = { x: 0.35, y: 1.04, z: edge },
      b = { x: 1.37, y: 1.04, z: edge };
    const c = { x: a.x, y: 1.39, z: 0.37 },
      d = { x: b.x, y: 1.39, z: 0.37 };
    face(a, b, c, red, sign === 1 ? 1 : 0.79);
    face(c, d, b, red, sign === 1 ? 1 : 0.79);
    const side = 0.86 + sign * 0.425;
    face(
      { x: side, y: 1.07, z: 0 },
      { x: side, y: 1.07, z: 0.74 },
      { x: side, y: 1.39, z: 0.37 },
      cream,
      0.7,
    );
  }
  box(1.12, 0.25, 1.07, 0.13, 0.42, 0.14, navy);

  part = "Pines";
  for (const [px, pz, h] of [
    [-1.08, 0.44, 1.1],
    [-1.28, -0.1, 0.78],
    [0.83, -0.69, 1.24],
    [0.4, -1, 0.83],
    [-0.06, 1.14, 0.64],
  ] as const) {
    tier(px, pz, 0.45, 0.7, 0.05, 0.05, 0x735b47, 6);
    for (let i = 0; i < 3; i++)
      tier(
        px,
        pz,
        0.59 + h * i * 0.2,
        0.59 + h * (i * 0.2 + 0.55),
        h * (0.29 - 0.05 * i),
        0,
        [0x136b59, 0x188469, 0x33a676][i]!,
        8,
      );
  }
}
buildIsland();

export function scene(view: View) {
  const scale = 106 * view.zoom;
  const cos = Math.cos(view.yaw),
    sin = Math.sin(view.yaw);
  const tilt = Math.cos(view.pitch),
    rise = Math.sin(view.pitch);
  function project(p: Point) {
    const depth = p.x * sin + p.z * cos;
    return {
      x: width / 2 + (p.x * cos - p.z * sin) * scale,
      y: height / 2 - ((p.y - 1.75) * tilt - depth * rise) * scale,
      z: (p.y - 1.75) * rise + depth * tilt,
    };
  }
  function projectFace({ a, b, c, color, part }: Face) {
    const u = project(a),
      v = project(b),
      w = project(c);
    const dx = v.x - u.x,
      dy = v.y - u.y,
      ex = w.x - u.x,
      ey = w.y - u.y;
    const det = dx * ey - dy * ex;
    return { u, v, w, dx, dy, ex, ey, det, color, part };
  }
  const triangles = faces.map(projectFace);

  // Barycentric coordinates interpolate depth for both the canvas and the cursor.
  function depthAt(t: (typeof triangles)[number], x: number, y: number) {
    if (Math.abs(t.det) < 1e-8) return -Infinity;
    const i = ((x - t.u.x) * t.ey - (y - t.u.y) * t.ex) / t.det;
    const j = ((y - t.u.y) * t.dx - (x - t.u.x) * t.dy) / t.det;
    if (i < -1e-7 || j < -1e-7 || i + j > 1.0000001) return -Infinity;
    return t.u.z + i * (t.v.z - t.u.z) + j * (t.w.z - t.u.z);
  }

  function pick(x: number, y: number) {
    let z = -Infinity,
      part = "";
    for (const t of triangles) {
      const depth = depthAt(t, x * width, y * height);
      if (depth > z) {
        z = depth;
        part = t.part;
      }
    }
    if (!part) return;
    const across = ((x - 0.5) * width) / scale,
      up = ((0.5 - y) * height) / scale;
    const depth = z * tilt - up * rise;
    return {
      part,
      z,
      point: {
        x: across * cos + depth * sin,
        y: 1.75 + up * tilt + z * rise,
        z: depth * cos - across * sin,
      },
    };
  }

  function marker(point: Point) {
    const p = project(point);
    const x = p.x / width,
      y = p.y / height;
    if (x < 0 || x > 1 || y < 0 || y > 1 || (pick(x, y)?.z ?? -Infinity) > p.z + 0.005) return;
    return { kind: "point" as const, x, y };
  }

  function edgeX(start: Point, end: Point, y: number) {
    return start.x + ((y - start.y) * (end.x - start.x)) / (end.y - start.y);
  }

  function paint(image: ImageData, depths: Float32Array, layer: typeof triangles) {
    // Pack each face once in the canvas's native RGBA byte order.
    const pixels = new Uint32Array(image.data.buffer, image.data.byteOffset, width * height);
    const rgba = new Uint8Array(4);
    const packed = new Uint32Array(rgba.buffer);
    rgba[3] = 255;
    for (const t of layer) {
      rgba[0] = t.color >> 16;
      rgba[1] = t.color >> 8;
      rgba[2] = t.color;
      const color = packed[0]!;
      const left = Math.max(0, Math.ceil(Math.min(t.u.x, t.v.x, t.w.x)));
      const right = Math.min(width - 1, Math.max(t.u.x, t.v.x, t.w.x));
      const top = Math.max(0, Math.ceil(Math.min(t.u.y, t.v.y, t.w.y)));
      const bottom = Math.min(height - 1, Math.max(t.u.y, t.v.y, t.w.y));
      if (Math.abs(t.det) < 1e-8) continue;
      // Only test pixels between the two edges crossing this scanline. Keep a
      // pixel of slack for rounding. depthAt still decides coverage and occlusion.
      const vertices: [Point, Point, Point] = [t.u, t.v, t.w];
      const [a, b, c] = vertices.sort((first, second) => first.y - second.y);
      for (let y = top; y <= bottom; y++) {
        const first = edgeX(a, c, y);
        let last;
        if (y >= b.y && b.y !== c.y) last = edgeX(b, c, y);
        else last = edgeX(a, b, y);
        const start = Math.max(left, Math.floor(Math.min(first, last)) - 1);
        const end = Math.min(right, Math.ceil(Math.max(first, last)) + 1);
        for (let x = start; x <= end; x++) {
          const index = y * width + x;
          const depth = depthAt(t, x, y);
          if (depth <= depths[index]!) continue;
          depths[index] = depth;
          pixels[index] = color;
        }
      }
    }
  }

  function draw(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const background = ctx.createImageData(width, height);
    const depths = new Float32Array(width * height).fill(-Infinity);
    paint(background, depths, triangles);
    ctx.putImageData(background, 0, 0);

    // Reuse the island's pixels and depth buffer until the camera moves.
    // Moving geometry can still pass behind the tower and trees.
    let frame: ImageData | undefined;
    let frameDepth: Float32Array | undefined;
    return (moving: Face[]) => {
      frame ??= ctx.createImageData(width, height);
      frameDepth ??= new Float32Array(depths.length);
      frame.data.set(background.data);
      frameDepth.set(depths);
      paint(frame, frameDepth, moving.map(projectFace));
      ctx.putImageData(frame, 0, 0);
    };
  }
  return { draw, pick, marker };
}
