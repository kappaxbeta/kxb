import * as THREE from 'three'

/**
 * What every material in the village agrees on: where the player is, how round
 * the world is, what time it is and what colour the air has.
 *
 * The rules know a flat island. It is bent on its way to the screen: everything
 * sinks by the square of its distance from the player, in every direction, so
 * the horizon is always near and always curved. Under the player's own feet the
 * bend is nothing, which is why what they touch is where it looks.
 */
export const shared = {
  uTime: { value: 0 },
  uHere: { value: new THREE.Vector3() },
  uCurve: { value: 0.0075 },
  uHaze: { value: new THREE.Color('#ff9ecb') },
  uShade: { value: new THREE.Color('#6a4bd8') },
  uSun: { value: new THREE.Color('#ffb27a') },
  /** Zero by day and one at midnight. */
  uNight: { value: 0 },
  uFar: { value: new THREE.Vector2(14, 34) },
  /** The player on the screen: x, y, how far from the eye, and the width of the picture over its height. */
  uMe: { value: new THREE.Vector4(0, 0, 0, 1) },
  /** While two people fight: whatever stands higher than this and in front of them is not drawn at all. Otherwise out of reach. */
  uClear: { value: 999 },
}

export const BEND = /* glsl */ `
  uniform vec3 uHere;
  uniform float uCurve;
  vec4 bent(vec4 at) {
    vec2 away = at.xz - uHere.xz;
    at.y -= uCurve * dot(away, away);
    return at;
  }
`

/** Bends a material that three.js wrote itself: the critters'. */
export function bendMaterial(material: THREE.Material, rim: { value: THREE.Color }): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uRim: rim })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`).replace(
      '#include <project_vertex>',
      /* glsl */ `
      vec4 mvPosition = viewMatrix * bent(modelMatrix * vec4(transformed, 1.0));
      gl_Position = projectionMatrix * mvPosition;`,
    )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRim * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.4);')
  }
}
