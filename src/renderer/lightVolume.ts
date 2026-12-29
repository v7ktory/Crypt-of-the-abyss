import {
  type Vector3,
  AdditiveBlending,
  Color,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'

// Sample the volume on depth-tested slices. Project each sample back onto
// the portcullis from the same source that casts its shadows on the tiles.
export function lightVolume(position: Vector3, colour: Color) {
  const slices = 24
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { source: { value: position }, tint: { value: colour } },
    vertexShader: `
    varying vec3 world;
    void main(){
      vec4 point=modelMatrix*instanceMatrix*vec4(position,1.);
      world=point.xyz;
      gl_Position=projectionMatrix*viewMatrix*point;
    }`,
    fragmentShader: `
    varying vec3 world;
    uniform vec3 source;
    uniform vec3 tint;
    void main(){
      vec3 ray=world-source;
      vec2 gate=source.xy+ray.xy*(-5.17-source.z)/ray.z;
      float aperture=1.-smoothstep(1.34,1.92,abs(gate.x));
      float bar=abs(mod(gate.x+.17,.34)-.17);
      float transmission=smoothstep(.021,.079,bar)*smoothstep(.01,.12,abs(gate.y-3.64));
      float cone=1.-smoothstep(1.25,2.4,length(gate-vec2(0.,2.83)));
      float density=aperture*transmission*cone*exp(-.39*(world.z+5.17));
      gl_FragColor=vec4(tint,density*.046);
    }`,
  })
  const geometry = new PlaneGeometry(4, 5)
  const mesh = new InstancedMesh(geometry, material, slices)
  for (let i = 0; i < slices; i++) {
    const z = -5.12 + i * 0.31
    const spread = (z - position.z) / (-5.17 - position.z)
    mesh.setMatrixAt(
      i,
      new Matrix4().makeScale(spread, spread, 1).setPosition(0, position.y + (2.83 - position.y) * spread, z),
    )
  }
  return {
    mesh,
    dispose() {
      mesh.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
