import * as THREE from 'three';

const NOISE = /* glsl */ `
float hash3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vnoise(p)*0.55 + vnoise(p*2.13)*0.3 + vnoise(p*4.7)*0.15; }
`;

const VERT = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vP;
uniform float uSwell;
void main(){
  vec3 pos = position + normal*uSwell;
#ifdef USE_INSTANCING
  mat4 mm = modelMatrix * instanceMatrix;
#else
  mat4 mm = modelMatrix;
#endif
  vec4 w = mm * vec4(pos,1.0);
  vW = w.xyz; vP = position;
  vN = normalize(mat3(mm) * normal);
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Stylized glossy organ with gold "alive" glow, dead desaturation and flickering sparks.
export const organMat = (color: string, opts: {noise?: number; rim?: number; opacity?: number} = {}) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(color)},
      uGlowColor: {value: new THREE.Color('#ffb63d')},
      uGlow: {value: 0},
      uDead: {value: 0},
      uOpacity: {value: opts.opacity ?? 1},
      uTime: {value: 0},
      uSpark: {value: 0},
      uRim: {value: opts.rim ?? 1},
      uNoise: {value: opts.noise ?? 90},
      uSwell: {value: 0},
      uHi: {value: 0}, // white-gold highlight flash
      uSweep: {value: -10}, // light sweep position along world x
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vP;
      uniform vec3 uColor; uniform vec3 uGlowColor; uniform float uGlow; uniform float uDead; uniform float uOpacity;
      uniform float uTime; uniform float uSpark; uniform float uRim; uniform float uNoise; uniform float uHi; uniform float uSweep;
      ${NOISE}
      void main(){
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        vec3 v = normalize(vV);
        vec3 L1 = normalize(vec3(0.45,0.85,0.55)); vec3 L2 = normalize(vec3(-0.7,0.1,-0.7));
        float nz = fbm(vP*uNoise);
        vec3 base = uColor*(0.78+0.45*nz);
        float wrap = max((dot(n,L1)+0.4)/1.4, 0.0);
        float spec = pow(max(dot(n, normalize(L1+v)),0.0), 42.0)*0.55;
        float fres = pow(1.0-max(dot(n,v),0.0), 2.4);
        vec3 c = base*(0.1+1.0*wrap) + vec3(1.0,0.93,0.86)*spec*(1.0-0.6*uDead)
               + vec3(0.35,0.62,1.0)*fres*uRim*0.75*max(dot(n,L2)+0.75,0.0);
        float g = dot(c, vec3(0.3,0.59,0.11));
        c = mix(c, vec3(g)*vec3(0.5,0.56,0.72)*0.8, uDead*0.85);
        float inner = 0.45 + 0.55*(1.0-fres);
        c += uGlowColor*uGlow*(0.16*inner + 1.15*fres + 0.2*nz);
        float sp = vnoise(vP*uNoise*0.55 + vec3(0.0, uTime*2.6, uTime*1.3));
        sp = smoothstep(0.74, 0.92, sp) * (0.6+0.4*sin(uTime*13.0 + vP.x*300.0));
        c += uGlowColor*sp*uSpark*2.4;
        c += vec3(1.0,0.95,0.8)*uHi*(0.4+fres);
        float sw = exp(-pow((vW.x - uSweep)*12.0, 2.0));
        c += vec3(1.0,0.9,0.7)*sw*0.12*(0.3+fres);
        gl_FragColor = vec4(c, uOpacity);
      }`,
    transparent: (opts.opacity ?? 1) < 1,
    side: THREE.DoubleSide,
  });

// Holographic glass shell for the body.
export const glassMat = (color: string) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uColor: {value: new THREE.Color(color)},
      uWarm: {value: new THREE.Color('#ffb04a')},
      uWarmAmt: {value: 0},
      uIntensity: {value: 1},
      uFill: {value: 0.03},
      uOpacity: {value: 1},
      uSweep: {value: -10},
      uSwell: {value: 0},
      uCold: {value: 0},
      uStiff: {value: -10},
      uStiffAmt: {value: 0},
      uLivor: {value: 0},
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vP;
      uniform vec3 uColor; uniform vec3 uWarm; uniform float uWarmAmt; uniform float uIntensity; uniform float uFill; uniform float uOpacity; uniform float uSweep; uniform float uCold; uniform float uStiff; uniform float uStiffAmt; uniform float uLivor;
      void main(){
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        float f = pow(1.0-clamp(abs(dot(n, normalize(vV))),0.0,1.0), 2.3);
        float l = 0.5+0.5*dot(n, normalize(vec3(0.3,0.9,0.4)));
        vec3 col = mix(uColor, uWarm, uWarmAmt);
        col = mix(col, vec3(0.45,0.7,1.0), uCold);
        float st = smoothstep(uStiff+0.06, uStiff-0.06, vW.x)*uStiffAmt;
        col = mix(col, vec3(0.8,0.92,1.0), st*0.75);
        vec3 c = col*(f*uIntensity*(1.0+0.6*st) + uFill*l + st*0.05);
        float liv = smoothstep(0.04,-0.08, vW.y)*uLivor;
        c = mix(c, vec3(1.0,0.15,0.2)*(f*1.6+0.25), liv*0.9);
        float sw = exp(-pow((vW.x - uSweep)*7.0, 2.0));
        c += vec3(0.9,0.95,1.0)*sw*f*0.35;
        c += vec3(0.9,0.97,1.0)*exp(-pow((vW.x-uStiff)*30.0,2.0))*uStiffAmt*f*0.8;
        gl_FragColor = vec4(c*uOpacity, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

// ---- instanced cell membranes (additive translucent spheres)
const IVERT = /* glsl */ `
attribute float aSeed; attribute float aLife;
varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vSeed; varying float vLife; varying vec3 vW;
uniform float uTime; uniform float uWobble;
void main(){
  vec3 p = position;
  float wob = sin(uTime*1.3 + aSeed*20.0 + p.y*6.0)*0.03 + sin(uTime*0.9 + aSeed*7.0 + p.x*5.0)*0.03;
  p += normal*wob*uWobble;
  mat4 m = modelMatrix*instanceMatrix;
  vec4 w = m*vec4(p,1.0);
  vW = w.xyz; vP = p; vSeed = aSeed; vLife = aLife;
  vN = normalize(mat3(m)*normal);
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

export const membraneMat = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0},
      uWobble: {value: 1},
      uColor: {value: new THREE.Color('#5fd0ff')},
      uWarm: {value: new THREE.Color('#ffb84a')},
      uWarmAmt: {value: 0},
      uOpacity: {value: 1},
      uFill: {value: 0.12},
      uFade: {value: 0}, // fraction of cells that have died (by aLife)
      uFog: {value: 0.0},
      uFogFrom: {value: new THREE.Vector3()},
    },
    vertexShader: IVERT,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vSeed; varying float vLife; varying vec3 vW;
      uniform vec3 uColor; uniform vec3 uWarm; uniform float uWarmAmt; uniform float uOpacity; uniform float uFill; uniform float uFade; uniform float uFog; uniform vec3 uFogFrom;
      ${NOISE}
      void main(){
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        float f = pow(1.0-clamp(abs(dot(n, normalize(vV))),0.0,1.0), 2.0);
        float nz = fbm(vP*4.0 + vSeed*10.0);
        float alive = 1.0 - smoothstep(vLife-0.06, vLife+0.06, uFade);
        vec3 col = mix(uColor, uWarm, uWarmAmt);
        col = mix(vec3(0.35,0.4,0.55)*0.6, col, 0.25+0.75*alive);
        vec3 c = col*(f*0.75 + uFill*(0.5+nz));
        float d = distance(vW, cameraPosition);
        c *= exp(-uFog*max(d-1.0,0.0));
        gl_FragColor = vec4(c*uOpacity, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

export const nucleusMat = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uTime: {value: 0}, uWobble: {value: 0.4},
      uColor: {value: new THREE.Color('#8a6bff')},
      uGold: {value: new THREE.Color('#ffc04d')},
      uOpacity: {value: 1}, uFade: {value: 0}, uGlow: {value: 0.6}, uFog: {value: 0}, uFogFrom: {value: new THREE.Vector3()},
    },
    vertexShader: IVERT,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vSeed; varying float vLife; varying vec3 vW;
      uniform vec3 uColor; uniform vec3 uGold; uniform float uOpacity; uniform float uFade; uniform float uGlow; uniform float uTime; uniform float uFog;
      void main(){
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        float fc = clamp(abs(dot(n, normalize(vV))),0.0,1.0);
        float f = pow(1.0-fc, 1.6);
        float alive = 1.0 - smoothstep(vLife-0.06, vLife+0.06, uFade);
        float puls = 0.65 + 0.35*sin(uTime*(1.5+vSeed*2.5) + vSeed*40.0);
        vec3 c = uColor*(f*0.9+0.15)*(0.3+0.7*alive) + uGold*pow(fc,3.0)*uGlow*alive*puls*1.6;
        float d = distance(vW, cameraPosition);
        c *= exp(-uFog*max(d-1.0,0.0));
        gl_FragColor = vec4(c*uOpacity, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

// soft additive point sprites (dust, sparks)
export const pointsMat = (color: string, size: number) =>
  new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uColor: {value: new THREE.Color(color)}, uSize: {value: size}, uOpacity: {value: 1}, uFade: {value: 0}},
    vertexShader: /* glsl */ `
      attribute float aSeed; attribute float aLife; uniform float uTime; uniform float uSize; uniform float uFade;
      varying float vA;
      void main(){
        vec3 p = position + vec3(sin(uTime*0.35+aSeed*30.0), cos(uTime*0.29+aSeed*17.0), sin(uTime*0.23+aSeed*11.0))*0.012;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        gl_Position = projectionMatrix*mv;
        float alive = 1.0 - smoothstep(aLife-0.05, aLife+0.05, uFade);
        float tw = 0.55+0.45*sin(uTime*(1.2+aSeed*3.0)+aSeed*50.0);
        gl_PointSize = clamp(uSize*(0.5+aSeed)*300.0/max(-mv.z,0.02), 1.0, 90.0);
        vA = alive*tw*smoothstep(0.01,0.08,-mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity; varying float vA;
      void main(){ float d = length(gl_PointCoord-0.5); float a = exp(-d*d*18.0); gl_FragColor = vec4(uColor*a*vA*uOpacity, 1.0); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

// gold-lit strand (DNA coil, threads). uv.x = arc length 0..1
export const strandMat = () =>
  new THREE.ShaderMaterial({
    uniforms: {uTime: {value: 0}, uLit: {value: 0}, uBase: {value: new THREE.Color('#7f8fb0')}, uGold: {value: new THREE.Color('#ffbf45')}, uOpacity: {value: 1}, uSegs: {value: 60}},
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      uniform float uTime; uniform float uLit; uniform vec3 uBase; uniform vec3 uGold; uniform float uOpacity; uniform float uSegs;
      float h(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){
        float seg = floor(vUv.x*uSegs);
        float r = h(seg);
        float isGene = step(0.55, h(seg+7.0));
        float lit = isGene*smoothstep(r-0.04, r+0.04, uLit);
        float inSeg = fract(vUv.x*uSegs);
        float band = smoothstep(0.1,0.3,inSeg)*smoothstep(0.9,0.7,inSeg);
        float f = 0.35 + 0.65*abs(dot(normalize(vN), normalize(vV)));
        vec3 c = uBase*f*0.55 + uGold*lit*band*(1.6+0.5*sin(uTime*6.0+seg));
        gl_FragColor = vec4(c*uOpacity, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
