/* Matches --glass-pixel, in CSS pixels. */
export const GLASS_PIXEL = 2;

export type GlassShape = {
  rim: number;
  bend: number;
  profile: number;
  dispersion: number;
  maxRim: number;
  grain: number;
  zoom: [number, number];
  axes: [number, number];
};

export const DEFAULT_SHAPE: GlassShape = {
  rim: 0.42,
  bend: 2,
  profile: 2.8,
  dispersion: 0.55,
  maxRim: 14,
  grain: 1,
  zoom: [1, 1],
  axes: [1, 1],
};

export type Lens = {
  width: number;
  height: number;
  margin: [number, number];
  center: [number, number];
  scale: [number, number];
  size: [number, number];
  strength: number;
  shape: GlassShape;
};

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;

uniform sampler2D picture;
uniform vec2 pictureSize;
uniform vec2 center;
uniform vec2 scale;
uniform vec2 halfSize;
uniform float block;
uniform float strength;
uniform vec2 margin;
uniform float rimWidth;
uniform float bendBy;
uniform float profile;
uniform float dispersion;
uniform float maxRim;
uniform float grain;
uniform vec2 zoom;
uniform vec2 axes;

const int SAMPLES = 16;

void main() {
  float bottom = pictureSize.y - margin.y * 2.0;
  vec2 pixel = vec2(gl_FragCoord.x, bottom - gl_FragCoord.y);
  vec2 point = (pixel - center) / scale;

  // Leave out one block at each corner.
  vec2 q = abs(point) - halfSize;
  float edge = max(max(q.x, q.y), min(q.x, q.y) + block);
  float coverage = clamp(0.5 - edge * min(scale.x, scale.y), 0.0, 1.0);

  vec2 magnify = scale / mix(vec2(1.0), zoom, strength);

  // Bend straight in from each side, working it out once for each grain.
  vec2 cell = (floor((point + halfSize) / grain) + 0.5) * grain - halfSize;
  float side = min(halfSize.x, halfSize.y) * 2.0;
  float rim = max(min(side * rimWidth, maxRim), 0.001);
  vec2 slope = clamp(1.0 + (abs(cell) - halfSize) / rim, 0.0, 1.0);
  vec2 depth = pow(1.0 - pow(slope, vec2(profile)), vec2(1.0 / profile));
  vec2 bend = sign(cell) * axes * (1.0 - depth) * rim * bendBy * strength;

  // Leave the picture sharp where it barely moves. Larger grains blur it more,
  // so they start later.
  if (max(abs(bend.x), abs(bend.y)) < grain * grain * 0.25) {
    vec2 behind = margin + center + point * magnify;
    gl_FragColor = texture2D(picture, behind / pictureSize) * coverage;
    return;
  }

  // Bend each color by a different amount, which splits them along the rim. The
  // samples also take turns between the quarters of a grain larger than text.
  vec3 light = vec3(0.0);
  vec3 total = vec3(0.0);
  vec3 cover = vec3(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float turn = mod(float(i), 4.0);
    vec2 quarter = vec2(mod(turn, 2.0), floor(turn / 2.0)) - 0.5;
    float hue = (float(i) + 0.5) / float(SAMPLES);
    vec3 weight = max(1.0 - abs(hue - vec3(0.15, 0.5, 0.85)) * 2.8, 0.0);
    vec2 shift = bend * (1.0 + dispersion * (hue - 0.5));
    vec2 at = cell + quarter * (grain - 1.0) - shift;
    vec2 behind = margin + center + at * magnify;
    vec4 color = texture2D(picture, behind / pictureSize);
    light += color.rgb * weight;
    cover += color.a * weight;
    total += weight;
  }
  light /= total;
  cover /= total;
  gl_FragColor =
    vec4(light, max(cover.r, max(cover.g, cover.b))) * coverage;
}
`;

const UNIFORMS = [
  'pictureSize',
  'center',
  'scale',
  'halfSize',
  'block',
  'strength',
  'margin',
  'rimWidth',
  'bendBy',
  'profile',
  'dispersion',
  'maxRim',
  'grain',
  'zoom',
  'axes',
] as const;

type Renderer = {
  gl: WebGLRenderingContext;
  at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
};

let renderer: Renderer | null | undefined;

function createRenderer(): Renderer | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, depth: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'corner');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Glass shader failed:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const triangle = new Float32Array([-1, -1, 3, -1, -1, 3]);
  gl.bufferData(gl.ARRAY_BUFFER, triangle, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  canvas.addEventListener('webglcontextlost', () => (renderer = undefined), {
    once: true,
  });
  const at = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Renderer['at'];
  return { gl, at };
}

export function drawLens(
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  { width, height, margin, center, scale, size, strength, shape }: Lens,
) {
  if (renderer === undefined) renderer = createRenderer();
  if (!renderer || renderer.gl.isContextLost()) return false;

  const { gl, at } = renderer;
  const { canvas } = gl;
  if (canvas.width < width) canvas.width = width;
  if (canvas.height < height) canvas.height = height;

  gl.viewport(0, 0, width, height);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.uniform2f(at.pictureSize, picture.width, picture.height);
  gl.uniform2f(at.margin, ...margin);
  gl.uniform2f(at.center, ...center);
  gl.uniform2f(at.scale, ...scale);
  gl.uniform2f(at.halfSize, size[0] / 2, size[1] / 2);
  gl.uniform1f(at.block, GLASS_PIXEL);
  gl.uniform1f(at.strength, strength);
  gl.uniform1f(at.rimWidth, shape.rim);
  gl.uniform1f(at.bendBy, shape.bend);
  gl.uniform1f(at.profile, shape.profile);
  gl.uniform1f(at.dispersion, shape.dispersion);
  gl.uniform1f(at.maxRim, shape.maxRim);
  gl.uniform1f(at.grain, shape.grain);
  gl.uniform2f(at.zoom, ...shape.zoom);
  gl.uniform2f(at.axes, ...shape.axes);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const top = canvas.height - height;
  context.drawImage(canvas, 0, top, width, height, 0, 0, width, height);
  return true;
}
