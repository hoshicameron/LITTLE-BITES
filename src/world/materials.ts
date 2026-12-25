import * as THREE from 'three';

/** Soft 4-step ramp used by every toon material in the game. */
function makeGradientMap(): THREE.DataTexture {
  const data = new Uint8Array([92, 150, 202, 240]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

let gradientMap: THREE.DataTexture | null = null;
const cache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: number, opts: { emissive?: number; opacity?: number; side?: THREE.Side } = {}): THREE.MeshToonMaterial {
  const key = `${color}-${opts.emissive ?? 0}-${opts.opacity ?? 1}-${opts.side ?? 0}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (!gradientMap) gradientMap = makeGradientMap();
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  if (opts.emissive) {
    mat.emissive = new THREE.Color(opts.emissive);
    mat.emissiveIntensity = 1;
  }
  cache.set(key, mat);
  return mat;
}

/** Un-cached toon material, for meshes that need to change colour at runtime. */
export function toonFresh(color: number): THREE.MeshToonMaterial {
  if (!gradientMap) gradientMap = makeGradientMap();
  return new THREE.MeshToonMaterial({ color, gradientMap });
}

/** Flat emissive material for bulbs, neon and screens. */
export function glow(color: number, intensity = 1.4): THREE.MeshBasicMaterial {
  const key = `glow-${color}-${intensity}`;
  const hit = cache.get(key) as unknown as THREE.MeshBasicMaterial | undefined;
  if (hit) return hit;
  const mat = new THREE.MeshBasicMaterial({ color });
  mat.color.multiplyScalar(intensity);
  cache.set(key, mat as unknown as THREE.MeshToonMaterial);
  return mat;
}

let softTex: THREE.Texture | null = null;
export function softSpriteTexture(): THREE.Texture {
  if (softTex) return softTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  softTex = new THREE.CanvasTexture(c);
  return softTex;
}

let heartTex: THREE.Texture | null = null;
export function heartSpriteTexture(): THREE.Texture {
  if (heartTex) return heartTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ff6f91';
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.bezierCurveTo(4, 36, 8, 8, 32, 20);
  ctx.bezierCurveTo(56, 8, 60, 36, 32, 56);
  ctx.fill();
  heartTex = new THREE.CanvasTexture(c);
  return heartTex;
}

let starTex: THREE.Texture | null = null;
export function starSpriteTexture(): THREE.Texture {
  if (starTex) return starTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? 30 : 13;
    ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  starTex = new THREE.CanvasTexture(c);
  return starTex;
}

let coinTex: THREE.Texture | null = null;
export function coinSpriteTexture(): THREE.Texture {
  if (coinTex) return coinTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.arc(32, 32, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.arc(32, 32, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', 32, 34);
  coinTex = new THREE.CanvasTexture(c);
  return coinTex;
}

/** Canvas-drawn signage. Keeps text crisp without shipping font assets. */
export function makeSignTexture(
  text: string,
  opts: {
    width?: number;
    height?: number;
    bg?: string;
    fg?: string;
    border?: string;
    sub?: string;
    font?: string;
  } = {},
): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const radius = Math.min(w, h) * 0.14;
  ctx.fillStyle = opts.bg ?? '#3a2b45';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, radius);
  ctx.fill();
  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = Math.max(6, w * 0.018);
    ctx.beginPath();
    ctx.roundRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth, radius);
    ctx.stroke();
  }
  ctx.fillStyle = opts.fg ?? '#fff6e9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const font = opts.font ?? '800';
  let size = opts.sub ? h * 0.34 : h * 0.46;
  const family = '"Baloo 2", "Trebuchet MS", sans-serif';
  ctx.font = `${font} ${size}px ${family}`;
  const maxW = w * 0.86;
  const measured = ctx.measureText(text).width;
  if (measured > maxW) {
    size = Math.floor(size * (maxW / measured));
    ctx.font = `${font} ${size}px ${family}`;
  }
  ctx.fillText(text, w / 2, opts.sub ? h * 0.42 : h * 0.52);
  if (opts.sub) {
    ctx.font = `600 ${h * 0.15}px Nunito, "Trebuchet MS", sans-serif`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(opts.sub, w / 2, h * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vertical gradient used for the sky dome. */
export function makeSkyMaterial(top: number, bottom: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(top) },
      bottom: { value: new THREE.Color(bottom) },
      offset: { value: 0.3 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 bottom;
      uniform float offset;
      varying vec3 vWorld;
      void main() {
        float h = clamp((normalize(vWorld).y + offset) / (1.0 + offset), 0.0, 1.0);
        vec3 col = mix(bottom, top, pow(h, 0.42));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
}
