// Regen: Schlieren in einem Zylinder um die Kamera, im Shader bewegt (keine CPU-Kosten pro Tropfen),
// dazu kleine Spritzer auf dem Boden. Innenräume schalten ihn über rain.indoor ab.
import * as THREE from 'three';

export class Rain {
  constructor(scene, count = 9000) {
    const pos = new Float32Array(count * 2 * 3), seed = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 34, x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.random();
      const s = Math.random();
      pos.set([x, y, z, x, y, z], i * 6);
      seed[i * 2] = s; seed[i * 2 + 1] = s;
    }
    const end = new Float32Array(count * 2); for (let i = 0; i < count; i++) end[i * 2 + 1] = 1;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.uniforms = { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector2(0.4, 0.2) }, uStrength: { value: 1 }, uColor: { value: new THREE.Color(0x9fb0c8) } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aSeed; attribute float aEnd; uniform float uTime; uniform vec3 uCam; uniform vec2 uWind; varying float vA;
        void main(){
          float H = 26.0, speed = 17.0 + aSeed * 6.0;
          float y = mod(position.y * H - uTime * speed - aSeed * 97.0, H);
          vec3 p = vec3(position.x, y - H * 0.35, position.z);
          // Kachel um die Kamera mitführen, damit kein Rand entsteht
          p.xz = mod(p.xz - uCam.xz + 34.0, 68.0) - 34.0 + uCam.xz;
          p.y += uCam.y;
          vec3 dir = normalize(vec3(uWind.x, -1.0, uWind.y));
          p -= dir * aEnd * (0.55 + aSeed * 0.35);
          vA = (1.0 - aEnd * 0.8) * smoothstep(34.0, 8.0, length(p.xz - uCam.xz));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA * 0.28 * uStrength, 1.0); }`,
    });
    this.mesh = new THREE.LineSegments(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    scene.add(this.mesh);
    this.enabled = false; this.indoor = false; this.mesh.visible = false;
  }
  set(on, strength = 1) { this.enabled = on; this.uniforms.uStrength.value = strength; }
  update(dt, time, cam, wind) {
    this.mesh.visible = this.enabled && !this.indoor;
    if (!this.mesh.visible) return;
    this.uniforms.uTime.value = time;
    this.uniforms.uCam.value.copy(cam);
    if (wind) this.uniforms.uWind.value.set(wind.x * 0.35, wind.y * 0.35);
  }
}
