import * as THREE from 'three'

/**
 * The course is dead straight, and this is why it does not look it.
 *
 * Everything ahead of Kappa is bent on its way to the screen: down, so the
 * jungle comes up over a hill, and to one side, so the way winds. The rules
 * never hear about it. Where he stands the bend is nothing, so what he touches
 * is where it looks.
 */
export const bend = {
  /** Where Kappa is, in world z. */
  uHere: { value: 0 },
  uBend: { value: new THREE.Vector2() },
  uTime: { value: 0 },
  uGlow: { value: 0 },
}

export const BEND_HEAD = /* glsl */ `
  uniform float uHere;
  uniform vec2 uBend;
  vec4 bent(vec4 at) {
    float ahead = max(0.0, uHere - at.z);
    at.xy += uBend * ahead * ahead;
    return at;
  }
`

export function aimBend(s: number): void {
  bend.uHere.value = -s
  bend.uBend.value.set((Math.sin(s / 170) * 0.7 + Math.sin(s / 71 + 1) * 0.3) * 0.0013, -0.00095 + Math.sin(s / 240) * 0.0003)
}

/** One material for everything that is painted: colours, glow and wind are in the vertices. */
export function paintedMaterial(): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bend)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND_HEAD}\nuniform float uTime;\nattribute vec2 feel;\nvarying float vGlow;`)
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        vGlow = feel.x;
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelMatrix * mvPosition;
        float gust = sin(uTime * 1.7 + mvPosition.x * 0.35 + mvPosition.z * 0.22) + 0.5 * sin(uTime * 3.1 + mvPosition.z * 0.6);
        mvPosition.x += gust * feel.y * 0.22;
        mvPosition.y += gust * feel.y * 0.07;
        mvPosition = viewMatrix * bent(mvPosition);
        gl_Position = projectionMatrix * mvPosition;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * (0.35 + uGlow);')
  }
  return material
}
