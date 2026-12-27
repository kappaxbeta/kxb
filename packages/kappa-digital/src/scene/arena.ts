import * as THREE from 'three'

/** The circle on the ground that two people fight in. */
export class Arena {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private there = 0

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uThere: { value: 0 } },
        transparent: true,
        depthWrite: false,
        vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy / 2.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */ `
          uniform float uTime, uThere;
          varying vec2 vAt;
          void main() {
            float far = length(vAt);
            float open = uThere * 0.96;
            float angle = atan(vAt.y, vAt.x);
            float ring = smoothstep(0.03, 0.012, abs(far - open));
            float dashes = smoothstep(0.02, 0.008, abs(far - open * 0.87)) * step(0.5, fract(angle * 3.8197 + uTime * 0.25));
            vec2 cell = abs(fract(vAt * 5.0) - 0.5);
            float grid = smoothstep(0.45, 0.49, max(cell.x, cell.y)) * step(far, open * 0.8) * 0.55;
            float floorLight = step(far, open) * 0.3;
            // One half is yours and the other is theirs.
            vec3 colour = mix(vec3(0.0, 0.62, 0.95), vec3(1.0, 0.12, 0.5), smoothstep(-0.12, 0.12, vAt.x));
            float much = max(max(ring, dashes), max(grid, floorLight)) * uThere;
            gl_FragColor = vec4(mix(colour, vec3(1.0), ring * 0.45), much);
          }
        `,
      }),
    )
    this.mesh.rotation.x = -Math.PI / 2
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
    this.mesh.visible = false
  }
  update(dt: number, time: number, at: { x: number; y: number; z: number } | null): void {
    this.there += ((at ? 1 : 0) - this.there) * (1 - Math.exp(-dt * 7))
    this.mesh.visible = this.there > 0.02
    if (at) this.mesh.position.set(at.x, at.y + 0.035, at.z)
    this.mesh.material.uniforms.uTime.value = time
    this.mesh.material.uniforms.uThere.value = this.there
  }
  dispose(): void {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
