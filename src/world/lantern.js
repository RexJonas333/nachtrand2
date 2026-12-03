// Henriks Laterne: Licht in der Hand, das Tintenschrift und unsichtbare Wege sichtbar macht.
// Zwei gemeinsame Werte für alle Shader: Ort der Laterne und Reichweite (0 = aus).
import * as THREE from 'three';

export const lanternUniforms = {
  uLanternPos: { value: new THREE.Vector3(0, -999, 0) },
  uLanternR: { value: 0 },
};

// Wie stark ist ein Punkt beleuchtet? (für Spiel-Logik, gleiche Formel wie im Shader)
export function lanternReach(p, extra = 0) {
  const r = lanternUniforms.uLanternR.value;
  if (r <= 0) return 0;
  const d = p.distanceTo(lanternUniforms.uLanternPos.value);
  return Math.max(0, Math.min(1, (r + extra - d) / (r * 0.35)));
}

const VS = /* glsl */`
  varying vec3 vW; varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

// Tintenschrift: Text auf Holz, Stein oder Glas, nur im Laternenlicht lesbar
export function inkWritingMaterial(text, { w = 512, h = 192, color = '#ffd890', font = 'italic 92px Georgia' } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, w, h); c.fillStyle = color; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lines = String(text).split('\n');
  lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 96));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return linkLantern(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: tex } }]),
    vertexShader: VS,
    fragmentShader: /* glsl */`uniform sampler2D uMap; uniform vec3 uLanternPos; uniform float uLanternR; varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() { vec4 t = texture2D(uMap, vUv); float k = uLanternR > 0.0 ? smoothstep(uLanternR, uLanternR * 0.55, distance(vW, uLanternPos)) : 0.0;
        if (t.a * k < 0.02) discard; gl_FragColor = vec4(t.rgb * 1.6, t.a * k);
        #include <fog_fragment>
      }`,
  }));
}
// Lichtweg: schimmernde Planken aus Licht, nur nahe der Laterne sichtbar
export function lightPathMaterial(color = 0xffd890) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 } }]),
    vertexShader: VS,
    fragmentShader: /* glsl */`uniform vec3 uColor, uLanternPos; uniform float uLanternR, uTime; varying vec3 vW; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() { float k = uLanternR > 0.0 ? smoothstep(uLanternR + 1.5, uLanternR * 0.5, distance(vW.xz, uLanternPos.xz)) : 0.0;
        float plank = smoothstep(0.08, 0.0, abs(fract(vUv.y * 10.0) - 0.5) - 0.42);
        float edge = smoothstep(0.42, 0.5, abs(vUv.x - 0.5));
        float shimmer = 0.75 + 0.25 * sin(uTime * 3.0 + vW.x * 1.3 + vW.z * 0.7);
        float a = k * (0.35 + 0.4 * edge + 0.25 * (1.0 - plank)) * shimmer;
        a *= 0.7; if (a < 0.02) discard; gl_FragColor = vec4(uColor * (0.85 + edge * 0.7), a);
        #include <fog_fragment>
      }`,
  });
  return linkLantern(m);
}
// Gemeinsame Werte in eigene Shader einhängen
export function linkLantern(mat) { mat.uniforms.uLanternPos = lanternUniforms.uLanternPos; mat.uniforms.uLanternR = lanternUniforms.uLanternR; return mat; }
