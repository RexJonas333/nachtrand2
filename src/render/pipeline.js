// Bildpipeline: Renderer, Schatten, Umgebungsverdeckung (GTAO), Bloom, Tonwertabbildung, Kantenglättung
// und ein Abschluss-Pass mit Farbstimmung, Vignette, Körnung und leichter Farbsäumung am Rand.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.035 },
    uVignette: { value: 0.32 },
    uAberr: { value: 0.0018 },
    uSat: { value: 1.04 },
    uShadowTint: { value: new THREE.Color(0.93, 0.97, 1.08) },
    uHighTint: { value: new THREE.Color(1.05, 1.0, 0.93) },
    uFade: { value: 0 },
    uInk: { value: 0 },
    uHeat: { value: 0 },
    uSketch: { value: 0 },
    uRes: { value: new THREE.Vector2(1920, 1080) },
  },
  vertexShader: /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uAberr, uSat, uFade, uInk, uHeat, uSketch;
    uniform vec2 uRes;
    uniform vec3 uShadowTint, uHighTint;
    varying vec2 vUv;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec2 off = c * uAberr * r2 * 4.0;
      // Hitzeflimmern über dem Horizont (Papierwüste)
      vec2 uv = vUv;
      if (uHeat > 0.0) { float band = smoothstep(0.30, 0.48, vUv.y) * smoothstep(0.68, 0.5, vUv.y); uv.x += sin(vUv.y * 140.0 + uTime * 5.0) * 0.0016 * uHeat * band; uv.y += sin(vUv.x * 90.0 + uTime * 3.7) * 0.0009 * uHeat * band; }
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      // Unterseite der Karte: Bleistiftskizze auf grauem Papier. Kräftige Farben (Kernerinnerungen) bleiben farbig.
      if (uSketch > 0.0) {
        const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
        vec2 px = 1.0 / uRes;
        float lx = dot(texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb, LUM) - dot(texture2D(tDiffuse, uv - vec2(px.x, 0.0)).rgb, LUM);
        float ly = dot(texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb, LUM) - dot(texture2D(tDiffuse, uv - vec2(0.0, px.y)).rgb, LUM);
        float edgeS = smoothstep(0.035, 0.14, length(vec2(lx, ly)));
        float chroma = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        vec2 fc = gl_FragCoord.xy;
        float d1 = smoothstep(0.32, 0.5, abs(fract((fc.x + fc.y) * 0.16) - 0.5));
        float d2 = smoothstep(0.32, 0.5, abs(fract((fc.x - fc.y) * 0.16) - 0.5));
        float tone = clamp(l * 1.2, 0.0, 1.0);
        float hatch = (1.0 - smoothstep(0.45, 0.7, tone)) * d1 * 0.38 + (1.0 - smoothstep(0.18, 0.4, tone)) * d2 * 0.38;
        vec3 paper = vec3(0.88, 0.87, 0.84) * (0.93 + 0.07 * vn(vUv * vec2(700.0, 400.0)));
        vec3 sk = paper * (0.62 + 0.38 * tone) * (1.0 - hatch);
        sk *= 1.0 - edgeS * 0.75;
        float keep = smoothstep(0.22, 0.45, chroma);
        col = mix(col, mix(sk, col * 1.1, keep), uSketch);
        l = dot(col, LUM);
      }
      col = mix(vec3(l), col, uSat);
      col *= mix(uShadowTint, uHighTint, smoothstep(0.1, 0.75, l));
      // Tinte, die vom Bildrand her einläuft (Traumrand)
      float edge = smoothstep(0.18, 0.62, r2 + (vn(vUv * 6.0 + uTime * 0.05) - 0.5) * 0.12);
      col *= 1.0 - edge * uVignette;
      col = mix(col, vec3(0.01, 0.012, 0.03), edge * uInk);
      // Filmkorn
      float g = h(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 137.0) - 0.5;
      col += g * uGrain * (1.0 - l * 0.6);
      col = mix(col, vec3(0.0), uFade);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export class Pipeline {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.AgXToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    this.size = new THREE.Vector2(innerWidth, innerHeight);
    this.noAO = [];
    this.preset = null;
    this.stats = { draws: 0, tris: 0, frameMs: 16 };
  }

  init(scene, camera) {
    this.scene = scene; this.camera = camera;
    const r = this.renderer;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 0 });
    this.composer = new EffectComposer(r, target);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.gtao = new GTAOPass(scene, camera, 1, 1);
    this.gtao.output = 0;
    this.gtao.blendIntensity = 0.85;
    // Innenwände sind oft nur von hinten sichtbar: der Normalen-Pass muss beide Seiten zeichnen, sonst fehlt die Wand in der Tiefe
    this.gtao.normalMaterial.side = THREE.DoubleSide;
    this.gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 12, distanceFallOff: 1.0 });
    this.gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    // Gras, Blätter, Wasser stören die Verdeckung (ohne eigene Vertex-Logik im Normalen-Pass): dafür ausblenden
    const origRender = this.gtao.render.bind(this.gtao);
    this.gtao.render = (...args) => {
      const vis = this.noAO.map(m => m.visible);
      this.noAO.forEach(m => (m.visible = false));
      origRender(...args);
      this.noAO.forEach((m, i) => (m.visible = vis[i]));
    };
    this.composer.addPass(this.gtao);
    // Schutz: einzelne ungültige Pixel (NaN/Inf, z. B. aus Treibern) würden über den Bloom das ganze Bild schwärzen
    this.sanitize = new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); bvec4 bad = isnan(c); if (any(bad) || any(isinf(c.rgb))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(min(c.rgb, vec3(64.0)), c.a); }',
    });
    this.composer.addPass(this.sanitize);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 0.82);
    this.composer.addPass(this.bloom);
    this.output = new OutputPass();
    this.composer.addPass(this.output);
    this.smaa = new SMAAPass();
    this.composer.addPass(this.smaa);
    this.finish = new ShaderPass(FinishShader);
    this.composer.addPass(this.finish);
  }

  apply(preset, settings) {
    this.preset = preset;
    const r = this.renderer;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.pixelRatio = dpr * preset.pixelRatio * (settings.resScale || 1);
    r.setPixelRatio(this.pixelRatio);
    r.shadowMap.enabled = preset.shadows;
    this.gtao.enabled = preset.ao;
    this.bloom.enabled = preset.bloom;
    this.smaa.enabled = preset.smaa;
    this.finish.uniforms.uGrain.value = settings.grain && !settings.reduceMotion ? 0.035 : 0.0;
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.size.set(w, h);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    // GTAO in halber Auflösung reicht
    const pr = this.renderer.getPixelRatio();
    this.gtao.setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
    this.finish.uniforms.uRes.value.set(w * pr, h * pr);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(dt, time) {
    const r = this.renderer;
    r.info.reset();
    this.finish.uniforms.uTime.value = time;
    this.composer.render(dt);
    this.stats.draws = r.info.render.calls;
    this.stats.tris = r.info.render.triangles;
  }
}
