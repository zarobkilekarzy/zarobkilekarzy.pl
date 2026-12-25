/**
 * Silnik modeli 3D do ./ModelSwitch.astro — czysty WebGL2, pobierany po kliknięciu w obraz. Rysuje tylko przy zmianie.
 * Co i kiedy się porusza, mówi scena (./heart.ts, ./spine.ts, ./hip.ts); kadr i podpisy: lib/model3d.
 */
import { isDarkTheme, onThemeChange } from '@/scripts/site-theme';
import { isSeen, type ModelSpec, view } from '@/lib/model3d/view';

const MAX_COLORS = 7;
const VERTEX = `#version 300 es
in vec3 aPosition, aNormal, aShift; in float aLight, aColor, aAlong;
uniform vec3 uOrigin, uSize, uColors[${MAX_COLORS}]; uniform mat4 uCamera, uProjection; uniform float uShiftScale, uShift, uLift;
out vec3 vNormal, vEye, vColor; out float vLight, vAlong, vHeight;
void main() {
  vec3 at = uOrigin + aPosition * uSize; vec4 eye = uCamera * vec4(at + aShift * uShiftScale * uShift, 1.);
  gl_Position = uProjection * eye;
  if (uLift > 0.) { vec4 lifted = uProjection * vec4(eye.xy, eye.z + uLift, 1.); gl_Position.z = lifted.z / lifted.w * gl_Position.w; }
  vNormal = mat3(uCamera) * aNormal; vEye = -eye.xyz; vLight = aLight; vAlong = aAlong; vHeight = at.y;
  vColor = pow(uColors[int(aColor + .5)], vec3(2.2));
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal, vEye, vColor; in float vLight, vAlong, vHeight; uniform float uAlong, uAlpha, uNight, uFront; uniform vec4 uFade; out vec4 color;
void main() {
  if (vAlong > uAlong) discard;
  vec3 V = normalize(vEye), N = normalize(vNormal); if (dot(N, V) < 0.) { if (uFront > 0.) discard; N = -N; }
  vec3 L = normalize(vec3(-.5, .75, .6)); float ao = pow(vLight, 1.2);
  float key = max(0., (dot(N, L) + .3) / 1.3), fill = max(0., dot(N, normalize(vec3(.85, .1, .35)))), rim = pow(1. - max(0., dot(N, V)), 3.);
  vec3 c = vColor * (key * .84 + fill * .18 + (.27 + .14 * N.y) * ao) * mix(.5, 1., ao)
    + pow(max(0., dot(N, normalize(L + V))), 40.) * .10 * ao + rim * mix(-.02, .10, uNight);
  float alpha = uAlpha * smoothstep(uFade.x, uFade.y, vHeight) * (1. - smoothstep(uFade.z, uFade.w, vHeight));
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * alpha, alpha);
}`;
const UNIFORMS = ['uOrigin', 'uSize', 'uColors', 'uCamera', 'uProjection', 'uShiftScale', 'uShift', 'uLift', 'uAlong', 'uAlpha', 'uNight', 'uFront', 'uFade'] as const;

/** Rysowanie kawałków siatki (zakresy indeksów). */
export interface Brush {
  solid(from: number, to: number): void;
  /** narzędzie w tkance: na wierzchu pełne, zasłonięte prześwituje; `along` — do którego miejsca jest wprowadzone */
  tool(from: number, to: number, along: number, ghost: number, lift?: number): void;
  /** jak `tool`, ale prześwit jest równy: tylko ścianka od strony widza i raz na piksel (duże bryły, części nachodzące na siebie) */
  inlay(from: number, to: number, along: number, ghost: number): void;
  /** kawałek, który znika */
  veil(from: number, to: number, alpha: number): void;
}
export interface Scene {
  spec: ModelSpec;
  mesh: { vertices: number; indices: number; origin: number[]; size: number[]; shiftScale: number };
  meshUrl: string;
  /** kolory części, bez krzyżyka */
  colors: { day: string[]; night: string[] };
  /** gdzie model rozpływa się w tle: wysokości [dół od, do, góra od, do] */
  fade?: [number, number, number, number];
  /** stan przed zabiegiem; druga liczba steruje przesunięciem wierzchołków (`aShift`) */
  begin: number[];
  /** dla każdej opcji przełącznika: stan końcowy i czas zmiany każdej z liczb [od, do] w ms */
  options: { target: number[]; timing: [number, number][] }[];
  draw(brush: Brush, state: number[]): void;
  /** podpis pojawia się razem ze swoją częścią: przy jakim stanie część już widać; bez wpisu — od razu po wyborze opcji */
  appears?: Record<string, (state: number[]) => boolean>;
}

const rgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Płaty bajtów z pliku z powrotem w kolejności wierzchołków (tak pakują się lepiej). */
async function loadMesh({ mesh: { vertices: n, indices }, meshUrl }: Scene) {
  const response = await fetch(meshUrl);
  if (!response.ok || !response.body) throw new Error(`model 3D: ${response.status}`);
  const raw = new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  let at = 0;
  const plane = (count: number, width: number) => {
    const out = new Uint8Array(count * width);
    for (let j = 0; j < width; j++) for (let i = 0; i < count; i++) out[i * width + j] = raw[at + j * count + i];
    at += count * width;
    return out;
  };
  const position = new Uint16Array(plane(n, 6).buffer);
  for (let i = 3; i < position.length; i++) position[i] += position[i - 3];
  const mesh = { position, normal: plane(n, 3), shift: plane(n, 3), light: plane(n, 1), color: plane(n, 1), along: plane(n, 1), index: new Uint32Array(plane(indices, 4).buffer) };
  let previous = 0;
  for (let i = 0; i < mesh.index.length; i++) {
    const v = mesh.index[i];
    previous += (v >>> 1) ^ -(v & 1);
    mesh.index[i] = previous;
  }
  return mesh;
}

/** Uruchamia model w bloku `[data-model]`; zwraca funkcję „pokaż od początku”. */
export async function startModel(box: HTMLElement, scene: Scene): Promise<() => void> {
  const { spec } = scene;
  const live = box.querySelector<HTMLElement>('.m3__live')!;
  const canvas = box.querySelector<HTMLCanvasElement>('.m3__canvas')!;
  const lines = box.querySelector<SVGSVGElement>('.m3__lines')!;
  const poster = box.querySelector<HTMLElement>('.m3__poster')!;
  const radios = [...box.querySelectorAll<HTMLInputElement>('.m3__radio')];
  const tags = [...box.querySelectorAll<HTMLElement>('.m3__tag')].map((el) => ({ el, id: el.dataset.label!, left: null as boolean | null }));
  const dragHint = box.querySelector<HTMLElement>('.m3__drag')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const palette = { day: scene.colors.day.flatMap(rgb), night: scene.colors.night.flatMap(rgb) };

  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true });
  if (!gl) throw new Error('brak WebGL2');
  const mesh = await loadMesh(scene);

  const uniforms = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  function setup(gl: WebGL2RenderingContext) {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`model 3D: ${gl.getProgramInfoLog(program)}`);
    gl.useProgram(program);
    const attribute = (name: string, data: Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer>, size: number, type: number, normalized: boolean) => {
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, type, normalized, 0, 0);
    };
    attribute('aPosition', mesh.position, 3, gl.UNSIGNED_SHORT, true);
    attribute('aNormal', mesh.normal, 3, gl.BYTE, true);
    attribute('aShift', mesh.shift, 3, gl.BYTE, true);
    attribute('aLight', mesh.light, 1, gl.UNSIGNED_BYTE, true);
    attribute('aColor', mesh.color, 1, gl.UNSIGNED_BYTE, false);
    attribute('aAlong', mesh.along, 1, gl.UNSIGNED_BYTE, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
    gl.uniform3fv(uniforms.uOrigin, scene.mesh.origin);
    gl.uniform3fv(uniforms.uSize, scene.mesh.size);
    gl.uniform1f(uniforms.uShiftScale, scene.mesh.shiftScale);
    gl.uniform4fv(uniforms.uFade, scene.fade ?? [-9, -8, 8, 9]);
  }
  setup(gl);

  const triangles = (from: number, to: number) => gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4);
  const pass = (along: number, alpha: number, lift: number, hidden: boolean) => {
    gl.uniform1f(uniforms.uAlong, along);
    gl.uniform1f(uniforms.uAlpha, alpha);
    gl.uniform1f(uniforms.uLift, lift);
    gl[alpha < 1 ? 'enable' : 'disable'](gl.BLEND);
    gl.depthFunc(hidden ? gl.GREATER : gl.LEQUAL);
    gl.depthMask(!hidden);
  };
  const brush: Brush = {
    solid(from, to) { pass(2, 1, 0, false); triangles(from, to); },
    tool(from, to, along, ghost, lift = 0) {
      if (along < 0.002) return;
      pass(along, ghost, lift, true); triangles(from, to);
      pass(along, 1, lift, false); triangles(from, to);
    },
    inlay(from, to, along, ghost) {
      if (along < 0.002) return;
      pass(along, ghost, 0, true);
      gl.uniform1f(uniforms.uFront, 1);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      triangles(from, to);
      gl.disable(gl.STENCIL_TEST);
      gl.uniform1f(uniforms.uFront, 0);
      pass(along, 1, 0, false); triangles(from, to);
    },
    veil(from, to, alpha) { pass(2, alpha, 0, false); gl.enable(gl.CULL_FACE); triangles(from, to); gl.disable(gl.CULL_FACE); },
  };

  let { yaw, pitch } = spec.start;
  let state = [...scene.begin];
  const chosen = () => Math.max(0, radios.findIndex((radio) => radio.checked));

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!gl || !width || gl.isContextLost()) return;
    const ratio = Math.min(devicePixelRatio || 1, 2), w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    const frame = view(spec, yaw, pitch, width, height), night = isDarkTheme();
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms.uCamera, false, frame.camera);
    gl.uniformMatrix4fv(uniforms.uProjection, false, frame.projection);
    gl.uniform3fv(uniforms.uColors, palette[night ? 'night' : 'day']);
    gl.uniform1f(uniforms.uNight, night ? 1 : 0);
    gl.uniform1f(uniforms.uShift, state[1]);
    scene.draw(brush, state);
    label(frame, width, height);
  }

  /** Podpisy w dwóch kolumnach przy krawędziach, z linią do miejsca na modelu; niewidoczne z danej strony znikają. */
  function label(frame: ReturnType<typeof view>, width: number, height: number) {
    const option = chosen();
    const seen = tags.flatMap((tag) => {
      const { el, id } = tag;
      const point = spec.labels[id], ready = scene.appears?.[id]?.(state) ?? true;
      const shown = (point.only ?? option) === option && ready && isSeen(point.seen, yaw, pitch);
      el.style.visibility = shown ? '' : 'hidden';
      if (!shown || !el.offsetWidth) return []; // na wąskim polu część podpisów ukrywa CSS
      const { x, y } = frame.project(point.at);
      // Podpis zmienia stronę dopiero wyraźnie za środkiem, żeby przy lekkim obrocie nie przeskakiwał
      tag.left = x < width * (spec.split + (tag.left === null ? 0 : tag.left ? 0.08 : -0.08));
      return [{ el, id, x, y, left: tag.left, w: el.offsetWidth, h: el.offsetHeight, top: 0 }];
    });
    let svg = '';
    for (const left of [true, false]) {
      const column = seen.filter((t) => t.left === left).sort((a, b) => a.y - b.y);
      let floor = 0;
      for (const t of column) { t.top = Math.max(floor, t.y - t.h / 2); floor = t.top + t.h + 10; }
      let ceiling = height;
      for (const t of column.toReversed()) { t.top = Math.min(t.top, ceiling - t.h); ceiling = t.top - 10; }
      for (const t of column) {
        t.el.style.transform = `translate(${left ? 0 : width - t.w}px, ${t.top}px)`;
        t.el.style.textAlign = left ? 'left' : 'right';
        const ring = t.id === spec.ring, from = left ? t.w + 6 : width - t.w - 6, to = ring ? t.x - Math.sign(t.x - from) * 13 : t.x;
        svg += `<path d="M${from} ${(t.top + t.h / 2).toFixed(1)}L${to.toFixed(1)} ${t.y.toFixed(1)}"/><circle${ring ? ' class="m3__ring"' : ''} cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="${ring ? 13 : 3.5}"/>`;
      }
    }
    lines.innerHTML = svg;
  }

  let queued = false;
  const redraw = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  };

  // Za pierwszym razem model po zabiegu raz się zakołysze: widać, że da się go obrócić. Dotknięcie to przerywa.
  let animation = 0, sway = true;
  function play() {
    cancelAnimationFrame(animation);
    const { target, timing } = scene.options[chosen()], from = [...state];
    if (reduced.matches) { state = [...target]; return redraw(); }
    const begin = performance.now(), end = Math.max(...timing.map(([, to]) => to)), pause = 250, swing = 2800, rest = yaw;
    const ease = (t: number, [a, b]: [number, number]) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    const step = (now: number) => {
      const t = now - begin, s = (t - end - pause) / swing;
      state = target.map((goal, i) => from[i] + (goal - from[i]) * ease(t, timing[i]));
      if (sway && s > 0) yaw = rest + (s < 1 ? 20 * Math.sin(2 * Math.PI * s) * Math.sin(Math.PI * s) : 0);
      draw();
      if (t < end || (sway && s < 1)) animation = requestAnimationFrame(step);
      else sway = false;
    };
    animation = requestAnimationFrame(step);
  }
  radios.forEach((radio) => radio.addEventListener('change', play));

  const tilt = (value: number) => Math.max(-5, Math.min(35, value));
  let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { sway = false; drag = { x: e.clientX, y: e.clientY, yaw, pitch }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x) > 4) dragHint.hidden = true;
    yaw = drag.yaw - (e.clientX - drag.x) * 0.45;
    if (e.pointerType === 'mouse') pitch = tilt(drag.pitch + (e.clientY - drag.y) * 0.3); // palcem w pionie przewija się stronę
    redraw();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });
  canvas.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (!turn) return;
    e.preventDefault();
    sway = false;
    dragHint.hidden = true;
    yaw += turn[0];
    pitch = tilt(pitch + turn[1]);
    redraw();
  });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { setup(gl); redraw(); });

  live.hidden = false;
  dragHint.hidden = false;
  poster.hidden = true;
  draw();
  new ResizeObserver(redraw).observe(canvas);
  onThemeChange(redraw);
  play();

  return () => {
    // Model obrócony przez czytelnika odtwarza animację z tego samego kąta; bez animacji (ograniczony ruch) przycisk wraca do widoku startowego
    if (sway || reduced.matches) {
      ({ yaw, pitch } = spec.start);
      for (const tag of tags) tag.left = null;
    }
    state = [...scene.begin];
    play();
  };
}
