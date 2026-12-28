import { FILM, PALETTES, PROJECT, PROJECT_COLORS, waves } from './reference.js';
import { SHADERS, VERTEX } from './shaders.js';
export { colorAt, FILM, PALETTES, PROJECT } from './reference.js';
/** The look of the video, with a little film grain. */
export const DEFAULTS = { turn: PROJECT.turn, reach: PROJECT.reach, inner: 1, outer: 0, edge: PROJECT.edge, warp: 1, wave: 1, blur: PROJECT.blur, light: 0, grain: 0.37, palette: PALETTES.flame, fit: 0.84 };
/** The look of the project file: made for a black page. */
export const NIGHT = { palette: PROJECT_COLORS, outer: 1, light: 1, grain: 0.7, fit: 0.6 };
const FONT = '"Helvetica Neue", Arimo, Helvetica, Arial, sans-serif';
const isStripes = (shape) => typeof shape === 'object' && 'stripes' in shape;
const LISTS = new Set(['cosine', 'sine']);
export class AuraGlow {
    canvas;
    /** Where the effect is, in seconds. */
    time = 0;
    running = false;
    settings = { ...DEFAULTS };
    shape = 'Aura';
    maxRatio;
    gl;
    programs = new Map();
    pool = [];
    image = null;
    grid = null;
    paper = document.createElement('canvas');
    parts = null;
    wheel = waves(DEFAULTS.palette);
    unit = 1;
    loop = 0;
    before = 0;
    speed = 1;
    seen = true;
    shown = [0, 0];
    sizes;
    views;
    lost = false;
    constructor(canvas, options = {}) {
        const { maxRatio = 2, shape, ...rest } = options;
        this.canvas = canvas;
        this.maxRatio = maxRatio;
        if (shape)
            this.shape = shape;
        this.assign(rest);
        this.wheel = waves(this.settings.palette);
        const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
        if (!gl)
            throw new Error('This browser does not support WebGL2.');
        this.gl = gl;
        this.start();
        canvas.addEventListener('webglcontextlost', this.onLost);
        canvas.addEventListener('webglcontextrestored', this.onBack);
        this.resize();
        void this.fetchFont();
        this.sizes = new ResizeObserver(() => { const { clientWidth: a, clientHeight: b } = canvas; if (a && b && (a !== this.shown[0] || b !== this.shown[1]))
            this.resize(); });
        this.sizes.observe(canvas);
        this.views = new IntersectionObserver((list) => { this.seen = list.at(-1)?.isIntersecting ?? true; if (this.seen)
            this.wake(); });
        this.views.observe(canvas);
    }
    /** Start the colours. They keep moving, and rest while the canvas is out of sight. */
    play({ speed = 1 } = {}) { this.speed = speed; this.running = true; this.wake(); }
    stop() { this.running = false; cancelAnimationFrame(this.loop); this.loop = 0; }
    /** Draw one moment. */
    render(seconds = this.time) { this.time = seconds; this.draw(); }
    get() { return { ...this.settings, shape: this.shape }; }
    /** Change settings or the shape. The same moment is drawn again. */
    set(options) {
        const { shape, ...rest } = options;
        const old = this.settings;
        this.settings = { ...old };
        this.assign(rest);
        if (this.settings.palette !== old.palette)
            this.wheel = waves(this.settings.palette);
        const now = this.settings;
        if (shape) {
            this.shape = shape;
            void this.fetchFont();
        }
        const form = ['inner', 'outer', 'edge', 'warp', 'wave', 'blur', 'fit'].some((k) => now[k] !== old[k]);
        const extra = (one) => `${one.light > 0}${one.grain > 0}`; // these need pictures of their own
        if (shape || form || extra(now) !== extra(old))
            this.build();
        this.draw();
    }
    /** Fit the canvas again. It happens by itself when the element changes size. */
    resize() {
        const { clientWidth: w, clientHeight: h } = this.canvas;
        this.shown = [w, h];
        if (!w || !h)
            return;
        const ratio = Math.min(this.maxRatio, devicePixelRatio || 1, 4096 / Math.max(w, h));
        this.canvas.width = Math.max(1, Math.round(w * ratio));
        this.canvas.height = Math.max(1, Math.round(h * ratio));
        this.build();
        this.draw();
    }
    /** Free everything. The canvas cannot be used again after this. */
    dispose() {
        this.stop();
        this.sizes.disconnect();
        this.views.disconnect();
        this.canvas.removeEventListener('webglcontextlost', this.onLost);
        this.canvas.removeEventListener('webglcontextrestored', this.onBack);
        this.empty();
        this.gl.getExtension('WEBGL_lose_context')?.loseContext();
        this.lost = true;
    }
    /* ---- Moving ---- */
    wake() { if (this.running && !this.loop && this.seen && !this.lost) {
        this.before = 0;
        this.loop = requestAnimationFrame(this.step);
    } }
    step = (now) => {
        this.loop = 0;
        if (!this.running || !this.seen || this.lost)
            return;
        if (this.before)
            this.time += Math.min(0.1, (now - this.before) / 1000) * this.speed;
        this.before = now;
        this.draw();
        this.loop = requestAnimationFrame(this.step);
    };
    /* ---- The shape, drawn white on nothing ---- */
    assign(options) { for (const [k, v] of Object.entries(options))
        if (k in DEFAULTS && v !== undefined)
            Object.assign(this.settings, { [k]: v }); }
    words() {
        const { shape } = this;
        const own = typeof shape === 'string' ? { text: shape } : typeof shape === 'object' && 'text' in shape ? shape : null;
        return own && { text: own.text, font: own.font ?? FONT, weight: own.weight ?? 500, style: own.style ?? 'normal', tracking: own.tracking ?? -40 };
    }
    async fetchFont() {
        const own = this.words();
        if (!own || !document.fonts)
            return;
        const css = `${own.style} ${own.weight} 40px ${own.font}`;
        if (document.fonts.check(css, own.text))
            return;
        try {
            await document.fonts.load(css, own.text);
        }
        catch {
            return;
        }
        if (this.lost || this.words()?.font !== own.font)
            return;
        this.build();
        this.draw();
    }
    /** Returns the size of the shape: its height, and how thick its strokes are, in pixels. */
    sketch() {
        const { width: W, height: H } = this.canvas, { shape, paper } = this, { fit } = this.settings;
        paper.width = W;
        paper.height = H;
        const pen = paper.getContext('2d', { willReadFrequently: true });
        pen.fillStyle = '#fff';
        const own = this.words();
        if (own) {
            const set = (size) => { pen.font = `${own.style} ${own.weight} ${size}px ${own.font}`; if ('letterSpacing' in pen)
                pen.letterSpacing = `${(own.tracking / 1000) * size}px`; return pen.measureText(own.text); };
            pen.textBaseline = 'alphabetic';
            const m = set(200), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1;
            const size = 200 * Math.min((W * fit) / w, (H * fit) / h), n = set(size);
            pen.fillText(own.text, W / 2 + (n.actualBoundingBoxLeft - n.actualBoundingBoxRight) / 2, H / 2 + (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2);
        }
        else if (typeof shape === 'function') {
            pen.save();
            shape(pen, W, H);
            pen.restore();
        }
        else if (typeof shape === 'object' && 'path' in shape) {
            const [x, y, w, h] = shape.box, k = Math.min((W * fit) / w, (H * fit) / h);
            pen.setTransform(k, 0, 0, k, W / 2 - (x + w / 2) * k, H / 2 - (y + h / 2) * k);
            for (const d of typeof shape.path === 'string' ? [shape.path] : shape.path)
                pen.fill(new Path2D(d), shape.rule ?? 'nonzero');
            pen.setTransform(1, 0, 0, 1, 0, 0);
        }
        else if (typeof shape === 'object' && 'image' in shape)
            this.trace(pen, shape, W, H, fit);
        if (isStripes(shape)) {
            const wide = W / shape.stripes, k = H / FILM.wave;
            return { height: H * (FILM.height / FILM.wave), thick: Math.min(FILM.thickness * k, wide * 0.8), middle: [0.5, 0.5] };
        }
        return measure(paper);
    }
    trace(pen, { image, invert = false }, W, H, fit) {
        const w = 'naturalWidth' in image ? image.naturalWidth : 'videoWidth' in image ? image.videoWidth : image.width;
        const h = 'naturalHeight' in image ? image.naturalHeight : 'videoHeight' in image ? image.videoHeight : image.height;
        if (!w || !h)
            return;
        const k = Math.min(1, 2048 / Math.max(w, h)), one = document.createElement('canvas');
        one.width = Math.max(1, Math.round(w * k));
        one.height = Math.max(1, Math.round(h * k));
        const own = one.getContext('2d', { willReadFrequently: true });
        own.drawImage(image, 0, 0, one.width, one.height);
        const data = own.getImageData(0, 0, one.width, one.height), d = data.data;
        let clear = 0;
        for (let i = 3; i < d.length; i += 4)
            if (d[i] < 128)
                clear++;
        const glass = clear > d.length / 4 / 200; // it has a see-through part
        let [x0, y0, x1, y1] = [one.width, one.height, -1, -1];
        for (let i = 0, n = 0; i < d.length; i += 4, n++) {
            const l = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255;
            const v = glass ? d[i + 3] / 255 : Math.min(1, Math.max(0, ((invert ? l : 1 - l) - 0.35) / 0.3));
            d[i] = d[i + 1] = d[i + 2] = 255;
            d[i + 3] = v * 255;
            if (v > 0.5) {
                const x = n % one.width, y = (n / one.width) | 0;
                if (x < x0)
                    x0 = x;
                if (x > x1)
                    x1 = x;
                if (y < y0)
                    y0 = y;
                if (y > y1)
                    y1 = y;
            }
        }
        if (x1 < 0)
            return;
        own.putImageData(data, 0, 0);
        const [bw, bh] = [x1 - x0 + 1, y1 - y0 + 1], s = Math.min((W * fit) / bw, (H * fit) / bh);
        pen.imageSmoothingQuality = 'high';
        pen.drawImage(one, W / 2 - (x0 + bw / 2) * s, H / 2 - (y0 + bh / 2) * s, one.width * s, one.height * s);
    }
    /* ---- Everything that stands still is drawn once ---- */
    build() {
        if (this.lost || !this.canvas.width || !this.shown[0])
            return;
        const { gl, settings: s, shape } = this, { width: W, height: H } = this.canvas;
        this.empty();
        const { height, thick, middle } = this.sketch();
        const unit = (this.unit = Math.max(0.02, height / FILM.height));
        const sigma = Math.max(1, (s.inner * FILM.inner * thick) / FILM.thickness), far = Math.max(1, (FILM.outer * sigma) / FILM.inner);
        this.image = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.image);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.paper);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.generateMipmap(gl.TEXTURE_2D);
        this.smooth(gl.LINEAR_MIPMAP_LINEAR);
        const soften = (size) => {
            const k = Math.max(1, size / 8), [a, b, c] = [this.target(W / k, H / k), this.target(W / k, H / k), this.target(W / k, H / k)];
            this.pass('copy', a, { source: this.image });
            this.soft(a, c, b, size / k);
            return c;
        };
        const near = soften(sigma), wide = s.outer > 0 ? soften(far) : near;
        const map = this.target(W, H), across = this.target(W, H), stripes = isStripes(shape) ? shape : null;
        this.pass('map', map, { shape: this.image, near: near.texture, wide: wide.texture }, { fill: PROJECT.fill, strength: PROJECT.strength, outer: s.outer, stripes: stripes?.stripes ?? 0, gap: ((stripes?.gap ?? 0) * W) / (stripes?.stripes ?? 1), sigma, area: [W, H] });
        const line = [Math.max(0.35, 0.36 * s.edge * unit), Math.max(0.6, 1.1 * s.edge * unit)];
        this.pass('edge', across, { source: map.texture }, { dir: [1 / W, 0], sigma: line });
        this.pass('edge', map, { source: across.texture }, { dir: [0, 1 / H], sigma: line });
        const w = Math.min(480, W), h = Math.max(1, Math.round((w * H) / W)), raw = Array.from({ length: 4 }, () => this.target(w, h)), spare = this.target(w, h);
        const span = [W / unit, H / unit];
        this.pass('waves', raw, { grid: this.corners() }, { span, middle, shift: FILM.shift, warp: s.warp, cell: FILM.cell, size: FILM.size, height: FILM.wave / Math.max(0.01, s.wave) });
        const ripples = raw.map((one) => { const to = this.target(w, h); this.soft(one, to, spare, (s.blur * w) / span[0]); return to; });
        const lit = s.light > 0, over = lit || s.grain > 0, k = Math.max(1, 8 * unit);
        this.parts = { map, waves: ripples, scene: over ? this.target(W, H, false) : null, half: lit ? this.target(W / 2, H / 2, false) : null, glow: lit ? [this.target(W / k, H / k), this.target(W / k, H / k)] : null };
    }
    draw() {
        const { parts, settings: s, wheel } = this;
        if (!parts || this.lost)
            return;
        const [w0, w1, w2, w3] = parts.waves;
        const time = s.turn ? this.time / s.turn : 0;
        this.pass('paint', parts.scene, { map: parts.map.texture, w0: w0.texture, w1: w1.texture, w2: w2.texture, w3: w3.texture }, { time: time - Math.floor(time), reach: s.reach / PROJECT.turn, line: 1 - Math.min(1, s.outer * 5), tint: wheel.mean.map((v) => v / Math.max(...wheel.mean, 0.01)), mean: wheel.mean, cosine: wheel.cos, sine: wheel.sin });
        if (!parts.scene)
            return;
        if (parts.half && parts.glow) {
            const [a, b] = parts.glow;
            this.pass('copy', parts.half, { source: parts.scene.texture });
            this.pass('pick', a, { source: parts.half.texture }, { threshold: PROJECT.threshold });
            this.soft(a, a, b, (PROJECT.radius * 0.42 * this.unit * a.width) / this.canvas.width);
        }
        this.pass('final', null, { source: parts.scene.texture, glow: (parts.glow?.[0] ?? parts.scene).texture }, { light: parts.glow ? s.light : 0, grain: s.grain, frame: Math.floor(this.time * 30) % 512, unit: Math.max(1, this.unit) });
    }
    /* ---- WebGL ---- */
    start() {
        const { gl } = this;
        if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
            throw new Error('This graphics card cannot draw the effect.');
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.programs.clear();
        this.grid = null;
        const compile = (type, code) => { const one = gl.createShader(type); gl.shaderSource(one, code); gl.compileShader(one); return one; };
        for (const [name, code] of Object.entries(SHADERS)) {
            const program = gl.createProgram(), v = compile(gl.VERTEX_SHADER, VERTEX), f = compile(gl.FRAGMENT_SHADER, code);
            gl.attachShader(program, v);
            gl.attachShader(program, f);
            gl.bindAttribLocation(program, 0, 'p');
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
                throw new Error(`${name}: ${gl.getShaderInfoLog(f) || gl.getProgramInfoLog(program)}`);
            this.programs.set(name, { program, at: new Map() });
        }
    }
    onLost = (event) => { event.preventDefault(); this.lost = true; cancelAnimationFrame(this.loop); this.loop = 0; };
    onBack = () => { this.lost = false; this.pool = []; this.image = null; this.parts = null; this.start(); this.resize(); this.wake(); };
    empty() {
        const { gl } = this;
        for (const one of this.pool) {
            gl.deleteTexture(one.texture);
            gl.deleteFramebuffer(one.frame);
        }
        if (this.image)
            gl.deleteTexture(this.image);
        this.pool = [];
        this.image = null;
        this.parts = null;
    }
    smooth(small) {
        const { gl } = this;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, small === gl.NEAREST ? small : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    corners() {
        if (this.grid)
            return this.grid;
        const { gl } = this, { size, grid } = FILM;
        this.grid = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.grid);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, size, size, 0, gl.RG, gl.FLOAT, new Float32Array(grid));
        this.smooth(gl.NEAREST);
        return this.grid;
    }
    target(width, height, fine = true) {
        const { gl } = this, w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height)), texture = gl.createTexture(), frame = gl.createFramebuffer();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RGBA16F : gl.RGBA8, w, h);
        this.smooth(gl.LINEAR);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        const one = { texture, frame, width: w, height: h };
        this.pool.push(one);
        return one;
    }
    soft(from, to, spare, sigma) {
        const size = Math.max(0.01, sigma);
        this.pass('blur', spare, { source: from.texture }, { dir: [1 / to.width, 0], sigma: size });
        this.pass('blur', to, { source: spare.texture }, { dir: [0, 1 / to.height], sigma: size });
    }
    pass(name, to, textures, numbers = {}) {
        const { gl } = this, one = this.programs.get(name), list = to ? (Array.isArray(to) ? to : [to]) : [], first = list[0];
        if (!one)
            return;
        gl.useProgram(one.program);
        gl.bindFramebuffer(gl.FRAMEBUFFER, first?.frame ?? null);
        if (list.length > 1) {
            list.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.texture, 0));
            gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
        }
        gl.viewport(0, 0, first?.width ?? this.canvas.width, first?.height ?? this.canvas.height);
        const at = (key) => { if (!one.at.has(key))
            one.at.set(key, gl.getUniformLocation(one.program, key)); return one.at.get(key) ?? null; };
        Object.entries(textures).forEach(([key, texture], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(at(key), i); });
        for (const [key, value] of Object.entries(numbers)) {
            if (typeof value === 'number')
                gl.uniform1f(at(key), value);
            else if (LISTS.has(key) || value.length === 3)
                gl.uniform3fv(at(key), value);
            else
                gl.uniform2fv(at(key), value);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
}
/** Height and middle of a drawing, and the thickness of its strokes: twice its area for every pixel of its outline. */
function measure(paper) {
    const k = Math.min(1, 480 / Math.max(paper.width, paper.height)), one = document.createElement('canvas');
    const w = (one.width = Math.max(1, Math.round(paper.width * k))), h = (one.height = Math.max(1, Math.round(paper.height * k)));
    const pen = one.getContext('2d', { willReadFrequently: true });
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(paper, 0, 0, w, h);
    const d = pen.getImageData(0, 0, w, h).data, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3] / 255);
    let [x0, y0, x1, y1, area, line] = [w, h, -1, -1, 0, 0];
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const v = at(x, y);
            area += v;
            line += Math.hypot(at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1)) / 2;
            if (v > 0.5) {
                if (x < x0)
                    x0 = x;
                if (x > x1)
                    x1 = x;
                if (y < y0)
                    y0 = y;
                if (y > y1)
                    y1 = y;
            }
        }
    if (x1 < 0)
        return { height: paper.height, thick: paper.height / 4, middle: [0.5, 0.5] };
    return { height: (y1 - y0 + 1) / k, thick: (2 * area) / Math.max(1, line) / k, middle: [(x0 + x1 + 1) / 2 / w, (y0 + y1 + 1) / 2 / h] };
}
