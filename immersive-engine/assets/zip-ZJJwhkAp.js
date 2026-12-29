var e=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],t=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],n=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],r=e=>{let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t]};function i(i,a,o){let s=r(e(a,i)),c=r(n(s,o)),l=n(s,c);return{R:new Float32Array([...c,...l,...s]),t:new Float32Array([-t(c,i),-t(l,i),-t(s,i)])}}function a(e,t){return[-(e[0]*t[0]+e[3]*t[1]+e[6]*t[2]),-(e[1]*t[0]+e[4]*t[1]+e[7]*t[2]),-(e[2]*t[0]+e[5]*t[1]+e[8]*t[2])]}var o=e=>new Float32Array([e[0],e[3],e[6],e[1],e[4],e[7],e[2],e[5],e[8]]);function s(e,t){let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=e[n*4+i]*t[r*4+n];n[r*4+i]=a}return n}var c=e=>{let t=new Float32Array(16);for(let n=0;n<4;n++)for(let r=0;r<4;r++)t[r*4+n]=e[n][r];return t};function l(e){let t=Array.from({length:4},(t,n)=>[0,1,2,3].map(t=>e[t*4+n]).concat([0,1,2,3].map(e=>+(e===n))));for(let e=0;e<4;e++){let n=e;for(let r=e+1;r<4;r++)Math.abs(t[r][e])>Math.abs(t[n][e])&&(n=r);[t[e],t[n]]=[t[n],t[e]];let r=t[e][e];for(let n=0;n<8;n++)t[e][n]/=r;for(let n=0;n<4;n++)if(n!==e){let r=t[n][e];for(let i=0;i<8;i++)t[n][i]-=r*t[e][i]}}return c(t.map(e=>e.slice(4)))}function u(e){let{R:t,t:n,fx:r,fy:i,cx:a,cy:o,w:l,h:u}=e;return s(c([[2*r/l,0,2*a/l-1,0],[0,-2*i/u,-(2*o/u-1),0],[0,0,1.00010000500025,-.1000050002500125],[0,0,1,0]]),c([[t[0],t[1],t[2],n[0]],[t[3],t[4],t[5],n[1]],[t[6],t[7],t[8],n[2]],[0,0,0,1]]))}var d=`#version 300 es
precision highp float;
uniform vec3 uCentre;
uniform vec3 uEye;
uniform float uQuad;
uniform mat4 uVP;
uniform mat4 uInvVP;
uniform bool uFull; // eye inside (or almost) the bounding sphere: full screen
uniform bool uHull; // draw the voxel hull (aPos) instead of the sphere quad
layout(location = 0) in vec3 aPos;
out vec4 vWorld;
invariant gl_Position;
void main() {
  if (uHull) {
    vWorld = vec4(aPos, 1.0);
    gl_Position = uVP * vec4(aPos, 1.0);
    return;
  }
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  if (uFull) {
    gl_Position = vec4(corner, 0.0, 1.0);
    vWorld = uInvVP * vec4(corner, -1.0, 1.0);
    return;
  }
  vec3 n = normalize(uEye - uCentre);
  vec3 a = abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0);
  vec3 u = normalize(cross(a, n));
  vec3 v = cross(n, u);
  vec3 world = uCentre + (u * corner.x + v * corner.y) * uQuad;
  vWorld = vec4(world, 1.0);
  gl_Position = uVP * vec4(world, 1.0);
}`,f=(e,t)=>`#version 300 es
${e?`#define HULL
`:``}#define K ${t}
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uColor;
uniform sampler2DArray uDepth;
uniform highp sampler2DArray uTiles; // min depth per tile, one layer per view, mips = levels
uniform int uLayer[4];
uniform int uVi[4];
uniform mat3 uR[4];
uniform vec3 uT[4];
uniform float uW[4];
uniform vec2 uZr[4]; // depth range of each view, padded
uniform vec2 uZq[4]; // exact range, to decode u8 depth
uniform vec4 uCrop[4]; // view crop: x0, y0, x1, y1 (view pixels)
uniform vec2 uOff[4]; // atlas pixel = view pixel + uOff
uniform vec2 uFk[4], uCk[4]; // per-view intrinsics
uniform vec2 uImg[4]; // view image size (outside it: unknown)
uniform bool uDepthU8;
uniform float uPage;
uniform float uStride; // march step, in view pixels
uniform vec3 uEye, uCentre;
uniform float uRadius;
uniform int uSteps;
uniform float uThick;
uniform float uTile;
uniform int uTilesN;
uniform int uMaxLvl;
uniform bool uHiz;
uniform float uHizMin;
uniform float uHullEps;
uniform float uSilR;
uniform float uSilDepth;
uniform vec2 uConf;
uniform mat4 uVP;
in vec4 vWorld;
out vec4 outColor;

vec3 proj(int k, vec3 p) {
  vec3 c = uR[k] * p + uT[k];
  return vec3(uFk[k] * c.xy / c.z + uCk[k], c.z);
}
float depthAt(int k, vec2 px) {
  if (px.x < uCrop[k].x || px.y < uCrop[k].y || px.x >= uCrop[k].z || px.y >= uCrop[k].w) return 0.0;
  float v = texelFetch(uDepth, ivec3(ivec2(floor(px + uOff[k])), uLayer[k]), 0).r;
  if (!uDepthU8 || v == 0.0) return v;
  return mix(uZq[k].x, uZq[k].y, (v * 255.0 - 1.0) / 254.0);
}
// The ray crossed an "unknown" pixel (negative depth): with no surface found the
// view cannot claim the ray is empty there.
bool gUnknown = false;
bool behind(int k, vec3 p) {
  vec3 q = proj(k, p);
  float z = depthAt(k, q.xy);
  if (z < 0.0) gUnknown = true;
  return z > 0.0 && q.z >= z;
}
float tileMin(int k, ivec2 tile, int lvl) {
  int n = uTilesN >> lvl;
  if (tile.x < 0 || tile.y < 0 || tile.x >= n || tile.y >= n) return 1e9;
  return texelFetch(uTiles, ivec3(tile, uVi[k]), lvl).r;
}
// Bilinear depth when the 4 texels are valid and continuous (at an occlusion edge
// the nearest texel is safer).
float depthLin(int k, vec2 px) {
  vec2 f = px - 0.5;
  vec2 i0 = floor(f) + 0.5, w = fract(f);
  float a = depthAt(k, i0), b = depthAt(k, i0 + vec2(1, 0)), c = depthAt(k, i0 + vec2(0, 1)), e = depthAt(k, i0 + vec2(1, 1));
  float lo = min(min(a, b), min(c, e)), hi = max(max(a, b), max(c, e));
  if (lo <= 0.0 || hi - lo > 0.5 * uThick) return depthAt(k, px);
  return mix(mix(a, b, w.x), mix(c, e, w.x), w.y);
}
bool behindLin(int k, vec3 p) {
  vec3 q = proj(k, p);
  float z = depthLin(k, q.xy);
  return z > 0.0 && q.z >= z;
}
void refine(int k, vec3 o, vec3 d, float a, float c, inout int status, inout float th, inout vec2 px) {
  for (int j = 0; j < 6; j++) {
    float m = 0.5 * (a + c);
    if (behindLin(k, o + d * m)) c = m; else a = m;
  }
  vec3 q = proj(k, o + d * c);
  status = abs(q.z - depthLin(k, q.xy)) < uThick ? 1 : -1;
  // Rejected right at the view's silhouette (an empty pixel within uSilR px) and
  // only slightly behind its surface: the ray grazes an outline that differs by a
  // pixel or two between frames, so the view votes "empty" instead of abstaining;
  // otherwise a single view paints the edge alone and it breaks into specks. A point
  // well behind the surface (an arm behind the torso) is a real occlusion.
  if (status < 0 && uSilR > 0.0 && q.z - depthAt(k, q.xy) < uSilDepth) {
    for (int j = 0; j < 8; j++) {
      float an = float(j) * 0.785398;
      if (depthAt(k, q.xy + uSilR * vec2(cos(an), sin(an))) == 0.0) { status = 0; break; }
    }
  }
  th = c;
  px = q.xy;
}

// Surface search along the ray in view k (linear, or hierarchical for long segments).
void marchView(int k, vec3 o, vec3 d, float t0, float t1, inout int status, inout float th, inout vec2 px) {
  gUnknown = false;
  vec3 a0 = uR[k] * o + uT[k];
  vec3 dd = uR[k] * d;
  float ta = t0, tb = t1;
  if (abs(dd.z) > 1e-6) {
    float z0 = (uZr[k].x - a0.z) / dd.z, z1 = (uZr[k].y - a0.z) / dd.z;
    ta = max(ta, min(z0, z1));
    tb = min(tb, max(z0, z1));
  }
  float len = ta < tb ? length(proj(k, o + d * tb).xy - proj(k, o + d * ta).xy) : 0.0;
  if (ta < tb && (!uHiz || len < uHizMin)) {
    int n = clamp(int(ceil(len / uStride)), 1, uSteps);
    float prev = ta;
    for (int i = 0; i <= 256; i++) {
      if (i > n) break;
      float t = mix(ta, tb, float(i) / float(n));
      if (behind(k, o + d * t)) { refine(k, o, d, prev, t, status, th, px); break; }
      prev = t;
    }
  } else if (ta < tb) {
    // Tiles of uTile·2^lvl view pixels hold their min depth: if the ray stays in
    // front of it across the tile it cannot hit anything there, so skip and go up a
    // level; otherwise go down, and march finely at level 0.
    float epsT = (tb - ta) / max(len, 1.0) * 0.02;
    float sx = dd.x * a0.z - a0.x * dd.z, sy = dd.y * a0.z - a0.y * dd.z;
    float t = ta, prev = ta;
    int lvl = 2;
    for (int it = 0; it < 192; it++) {
      if (t >= tb) break;
      vec3 c = a0 + dd * t;
      vec2 q = uFk[k] * c.xy / c.z + uCk[k];
      float sz = uTile * float(1 << lvl);
      vec2 tile = floor(q / sz);
      vec2 X = (tile + vec2(sx > 0.0 ? 1.0 : 0.0, sy > 0.0 ? 1.0 : 0.0)) * sz - uCk[k];
      float dx = X.x * dd.z - uFk[k].x * dd.x, dy = X.y * dd.z - uFk[k].y * dd.y;
      float tx = abs(dx) > 1e-12 ? (uFk[k].x * a0.x - X.x * a0.z) / dx : 1e30;
      float ty = abs(dy) > 1e-12 ? (uFk[k].y * a0.y - X.y * a0.z) / dy : 1e30;
      if (tx < t) tx = 1e30;
      if (ty < t) ty = 1e30;
      float te = min(tb, min(tx, ty));
      float zmin = tileMin(k, ivec2(tile), lvl);
      if (max(c.z, a0.z + dd.z * te) < zmin) {
        prev = te;
        t = te + epsT;
        lvl = min(lvl + 1, uMaxLvl);
        continue;
      }
      if (lvl > 0) { lvl--; continue; }
      float seg = length(proj(k, o + d * te).xy - q);
      int n = clamp(int(ceil(seg / uStride)), 1, 16);
      bool hit = false;
      for (int i = 0; i <= 16; i++) {
        if (i > n) break;
        float tt = mix(t, te, float(i) / float(n));
        if (behind(k, o + d * tt)) { refine(k, o, d, prev, tt, status, th, px); hit = true; break; }
        prev = tt;
      }
      if (hit) break;
      t = te + epsT;
    }
  }
  if (status == 0 && gUnknown) status = -1;
  // No surface, but the ray leaves the view's image (cropped frames): the view
  // does not know what is there, so it does not vote.
  if (status == 0 && ta < tb) {
    vec2 p0 = proj(k, o + d * ta).xy, p1 = proj(k, o + d * tb).xy;
    if (any(lessThan(min(p0, p1), vec2(0.0))) || any(greaterThan(max(p0, p1), uImg[k]))) status = -1;
  }
}

void main() {
  vec3 o = uEye;
  vec3 d = normalize(vWorld.xyz / vWorld.w - uEye);
  vec3 oc = o - uCentre;
  float b = dot(oc, d);
  float disc = b * b - (dot(oc, oc) - uRadius * uRadius);
  if (disc <= 0.0) discard;
  float s = sqrt(disc);
  float t0 = max(-b - s, 0.0), t1 = -b + s;
#ifdef HULL
  // Front face of the hull (the nearest, thanks to the pre-pass): the ray starts on
  // it. Back face: the eye is inside the hull or the near plane clipped it.
  if (gl_FrontFacing) t0 = max(t0, dot(vWorld.xyz / vWorld.w - o, d) - uHullEps);
#endif
  vec4 acc = vec4(0.0);
  float wsum = 0.0, tacc = 0.0, tw = 0.0;
  for (int k = 0; k < K; k++) {
    int status = 0; // 1 hit, 0 empty, -1 rejected (occluded in the view)
    float th = -1.0;
    vec2 px;
    marchView(k, o, d, t0, t1, status, th, px);
    if (status < 0) continue;
    vec2 cp = clamp(px, uCrop[k].xy + 0.5, uCrop[k].zw - 0.5) + uOff[k];
    vec4 col = status == 1 ? texture(uColor, vec3(cp / uPage, float(uLayer[k]))) : vec4(0.0);
    acc += uW[k] * col;
    wsum += uW[k];
    if (col.a > 0.0) { tacc += uW[k] * col.a * th; tw += uW[k] * col.a; }
  }
  if (wsum <= 0.0) discard;
  outColor = acc / wsum;
  // Where most views were rejected (occlusion) a single view decides, and the
  // capture's inconsistencies show raw: fade by the share of weight that voted.
  if (uConf.x < uConf.y) {
    float allW = 0.0;
    for (int k = 0; k < K; k++) allW += uW[k];
    outColor *= smoothstep(uConf.x, uConf.y, wsum / max(allW, 1e-6));
  }
  if (outColor.a < 1.0 / 255.0 || tw <= 0.0) discard;
#ifndef HULL
  vec4 cl = uVP * vec4(o + d * (tacc / tw), 1.0);
  gl_FragDepth = clamp(0.5 * cl.z / cl.w + 0.5, 0.0, 1.0);
#endif
}`,p=`#version 300 es
precision highp float;
uniform mat4 uVP;
layout(location = 0) in vec3 aPos;
invariant gl_Position;
void main() { gl_Position = uVP * vec4(aPos, 1.0); }`,m=`#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`,h={k:3,stride:1.5,steps:128,thick:.03,hiz:!0,hizMin:32,maxLvl:5,hull:!0,silR:1.5,silDepth:.15,confLo:.3,confHi:.6};function g(e){return{bc7:!!e.getExtension(`EXT_texture_compression_bptc`),astc:!!e.getExtension(`WEBGL_compressed_texture_astc`)}}var _=36492,v=37808,y=class{gl;meta;centre;up;viewDirs;camHeight;gpuBytes;options={...h};rects;page;pages;u8;zq;zRange;tile;tilesN;tileLevels;progs=new Map;pre;tex=[];buffers=[];quadVao;hull;constructor(n,i){this.gl=n;let{meta:o}=i;this.meta=o;let s=o.size,c=o.views.length;this.centre=o.centre,this.up=r(o.up),this.viewDirs=o.views.map(t=>r(e(a(t.R,t.t),this.centre))),this.camHeight=o.views.reduce((n,r)=>n+t(e(a(r.R,r.t),this.centre),this.up),0)/c;let l=o.atlas;this.page=l.page,this.pages=l.pages,this.u8=l.depth===`u8`,this.rects=o.views.map(e=>e.rect),this.zq=new Float32Array(o.views.flatMap(e=>e.zr)),this.zRange=new Float32Array(2*c);for(let e=0;e<c;e++){let t=this.zq[2*e],n=this.zq[2*e+1],r=.01*o.radius+(n-t)/254+n*.001;this.zRange[2*e]=Math.max(t-r,0),this.zRange[2*e+1]=n+r}this.pre=this.program(p,m);let u=i.colorFormat??`rgba8`;if(u!==`rgba8`&&!g(n)[u])throw Error(`this GPU cannot sample ${u.toUpperCase()} textures`);let d=u===`bc7`?_:u===`astc`?v:n.RGBA8;this.tex.push(this.arrayTexture(d,n.LINEAR,()=>u===`rgba8`?n.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,this.page,this.page,this.pages,n.RGBA,n.UNSIGNED_BYTE,i.color):n.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,this.page,this.page,this.pages,d,i.color)),this.u8?this.arrayTexture(n.R8,n.NEAREST,()=>n.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,this.page,this.page,this.pages,n.RED,n.UNSIGNED_BYTE,new Uint8Array(i.depth))):this.arrayTexture(n.R16F,n.NEAREST,()=>n.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,this.page,this.page,this.pages,n.RED,n.HALF_FLOAT,new Uint16Array(i.depth)))),this.gpuBytes=i.color.byteLength+i.depth.byteLength,this.tile=s>1024?16:8,this.tilesN=Math.ceil(s/this.tile),this.tileLevels=Math.floor(Math.log2(this.tilesN))+1;let f=this.buildTiles(i);this.hull=this.buildHull(f),this.quadVao=n.createVertexArray()}program(e,t){let n=this.gl,r=(e,t)=>{let r=n.createShader(e);if(n.shaderSource(r,t),n.compileShader(r),!n.getShaderParameter(r,n.COMPILE_STATUS))throw Error(n.getShaderInfoLog(r)??`shader`);return r},i=n.createProgram();if(n.attachShader(i,r(n.VERTEX_SHADER,e)),n.attachShader(i,r(n.FRAGMENT_SHADER,t)),n.linkProgram(i),!n.getProgramParameter(i,n.LINK_STATUS))throw Error(n.getProgramInfoLog(i)??`link`);return{prog:i,U:new Proxy({},{get:(e,t)=>t in e?e[t]:e[t]=n.getUniformLocation(i,t)})}}getProg(e,t){let n=`${+e}${t}`,r=this.progs.get(n);return r||this.progs.set(n,r=this.program(d,f(e,t))),r}arrayTexture(e,t,n){let r=this.gl,i=r.createTexture();return r.bindTexture(r.TEXTURE_2D_ARRAY,i),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texStorage3D(r.TEXTURE_2D_ARRAY,1,e,this.page,this.page,this.pages),n(),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_MIN_FILTER,t),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_MAG_FILTER,t),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),i}buildTiles(e){let t=this.gl,n=this.meta.views.length,r=this.tilesN,i=this.tile,a=this.page,o=new Float32Array(r*r*n).fill(1e9),s=this.u8?new Uint8Array(e.depth):null,c=s?null:new Uint16Array(e.depth),l=e=>{let t=e>>10&31,n=e&1023;return t===0?n*2**-24:(1+n/1024)*2**(t-15)};for(let e=0;e<n;e++){let[t,n,u,d,f,p,m]=this.rects[e],h=this.zq[2*e],g=this.zq[2*e+1],_=e*r*r;for(let e=0;e<m;e++){let m=(t*a+u+e)*a+n,v=(f+e)/i|0;for(let e=0;e<p;e++){let t=s?s[m+e]:c[m+e];if(!t)continue;let n=s?h+(g-h)*(t-1)/254:t&32768?0:l(t),a=_+v*r+((d+e)/i|0);n<o[a]&&(o[a]=n)}}}for(let e=0;e<o.length;e++)o[e]<1e9&&(o[e]*=.9999);let u=t.createTexture();this.tex.push(u),t.bindTexture(t.TEXTURE_2D_ARRAY,u),t.texStorage3D(t.TEXTURE_2D_ARRAY,this.tileLevels,t.R32F,r,r,n);let d=[],f=o,p=r;for(let e=0;e<this.tileLevels;e++){if(e>0){let e=Math.max(1,p>>1),t=new Float32Array(e*e*n);for(let r=0;r<n;r++)for(let n=0;n<e;n++)for(let i=0;i<e;i++){let a=1e9;for(let e=0;e<2;e++)for(let t=0;t<2;t++){let o=2*i+t,s=2*n+e;o<p&&s<p&&(a=Math.min(a,f[(r*p+s)*p+o]))}t[(r*e+n)*e+i]=a}f=t,p=e}d.push(f),t.texSubImage3D(t.TEXTURE_2D_ARRAY,e,0,0,0,p,p,n,t.RED,t.FLOAT,f)}return t.texParameteri(t.TEXTURE_2D_ARRAY,t.TEXTURE_MIN_FILTER,t.NEAREST_MIPMAP_NEAREST),t.texParameteri(t.TEXTURE_2D_ARRAY,t.TEXTURE_MAG_FILTER,t.NEAREST),d}buildHull(e){let t=this.gl,{meta:n,centre:r}=this,i=n.size,a=this.tile,o=this.tilesN,s=this.tileLevels,c=n.radius,l=2*c/64,u=l*Math.sqrt(3)/2,d=r.map(e=>e-c),f=new Float32Array(64),p=new Float32Array(64),m=new Float32Array(64);for(let e=0;e<64;e++)f[e]=d[0]+(e+.5)*l,p[e]=d[1]+(e+.5)*l,m[e]=d[2]+(e+.5)*l;let h=[];for(let e=0;e<64;e++)for(let t=0;t<64;t++)for(let n=0;n<64;n++)Math.hypot(f[n]-r[0],p[t]-r[1],m[e]-r[2])<=c+u&&h.push((e*64+t)*64+n);let g=Int32Array.from(h);n.views.forEach((t,n)=>{let r=t.R,c=t.t,l=t.w??i,d=t.h??i,h=new Int32Array(g.length),_=0;for(let i of g){let g=i%64,v=(i/64|0)%64,y=i/4096|0,b=f[g],x=p[v],S=m[y],C=r[6]*b+r[7]*x+r[8]*S+c[2];if(C<=u*1.5){h[_++]=i;continue}let w=r[0]*b+r[1]*x+r[2]*S+c[0],T=r[3]*b+r[4]*x+r[5]*S+c[1],E=t.fx*w/C+t.cx,D=t.fy*T/C+t.cy,O=Math.max(t.fx,t.fy)*u/(C-u);if(E-O<0||D-O<0||E+O>=l||D+O>=d){h[_++]=i;continue}let k=0;for(;k<s-1&&a<<k<2*O;)k++;let A=a<<k,j=o>>k,M=e[k],N=Math.floor((E-O)/A),P=Math.floor((E+O)/A),F=Math.floor((D-O)/A),I=Math.floor((D+O)/A),L=1e9;for(let e=F;e<=I;e++)for(let t=N;t<=P;t++)t>=0&&e>=0&&t<j&&e<j&&(L=Math.min(L,M[(n*j+e)*j+t]));C+u>=L&&(h[_++]=i)}g=h.subarray(0,_)});let _=new Uint8Array(262144);for(let e of g){let t=e%64,n=(e/64|0)%64,r=e/4096|0;for(let e=-1;e<=1;e++)for(let i=-1;i<=1;i++)for(let a=-1;a<=1;a++){let o=t+a,s=n+i,c=r+e;o>=0&&s>=0&&c>=0&&o<64&&s<64&&c<64&&(_[(c*64+s)*64+o]=1)}}let v=[],y=[],b=(e,t,n)=>e>=0&&t>=0&&n>=0&&e<64&&t<64&&n<64&&_[(n*64+t)*64+e]===1;for(let e=0;e<64;e++)for(let t=0;t<64;t++)for(let n=0;n<64;n++)if(_[(e*64+t)*64+n])for(let r=0;r<3;r++)for(let i of[-1,1]){let a=[0,0,0];if(a[r]=i,b(n+a[0],t+a[1],e+a[2]))continue;let o=(r+1)%3,s=(r+2)%3,c=v.length/3,u=i>0?[[0,0],[1,0],[1,1],[0,1]]:[[0,0],[0,1],[1,1],[1,0]];for(let[a,c]of u){let u=[n,t,e],f=[0,0,0];f[r]=u[r]+ +(i>0),f[o]=u[o]+a,f[s]=u[s]+c,v.push(d[0]+f[0]*l,d[1]+f[1]*l,d[2]+f[2]*l)}y.push(c,c+1,c+2,c,c+2,c+3)}let x=t.createVertexArray();t.bindVertexArray(x);let S=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,S),t.bufferData(t.ARRAY_BUFFER,new Float32Array(v),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0);let C=t.createBuffer();return t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,C),t.bufferData(t.ELEMENT_ARRAY_BUFFER,new Uint32Array(y),t.STATIC_DRAW),t.bindVertexArray(null),this.buffers.push(S,C),{vao:x,n:y.length,vox:l}}warm(e=this.options.k){for(let t of[!0,!1])this.getProg(t,Math.max(1,Math.min(4,e,this.meta.views.length-1)))}pickViews(n,i){let a=r(e(n,this.centre)),o=this.viewDirs.map((e,n)=>({i:n,a:Math.acos(Math.max(-1,Math.min(1,t(e,a))))}));o.sort((e,t)=>e.a-t.a);let s=o[Math.min(i,o.length-1)].a,c=o.slice(0,i).map(({i:e,a:t})=>({i:e,w:Math.max(0,1-t/s)/Math.max(t,1e-5)})),l=c.reduce((e,t)=>e+t.w,0)||1;return c.map(e=>({i:e.i,w:e.w/l}))}draw(t,n,r,i,a=n){let s=this.gl,c=this.options,u=this.meta;s.viewport(r.x,r.y,r.w,r.h),s.enable(s.SCISSOR_TEST),s.scissor(r.x,r.y,r.w,r.h),s.clearDepth(1),i&&s.clearColor(...i),s.clear(i?s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT:s.DEPTH_BUFFER_BIT),s.disable(s.SCISSOR_TEST),s.enable(s.DEPTH_TEST);let d=c.hull&&this.hull.n>0;if(d){let e=s.getParameter(s.COLOR_WRITEMASK);s.useProgram(this.pre.prog),s.uniformMatrix4fv(this.pre.U.uVP,!1,t),s.colorMask(!1,!1,!1,!1),s.disable(s.BLEND),s.depthFunc(s.LESS),s.enable(s.POLYGON_OFFSET_FILL),s.polygonOffset(1,4),s.bindVertexArray(this.hull.vao),s.drawElements(s.TRIANGLES,this.hull.n,s.UNSIGNED_INT,0),s.disable(s.POLYGON_OFFSET_FILL),s.colorMask(e[0],e[1],e[2],e[3]),s.depthFunc(s.LEQUAL),s.depthMask(!1)}let f=Math.max(1,Math.min(4,c.k,u.views.length-1)),{prog:p,U:m}=this.getProg(d,f);s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.useProgram(p),s.bindVertexArray(d?this.hull.vao:this.quadVao);let[h,g,_]=this.tex;s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D_ARRAY,h),s.activeTexture(s.TEXTURE1),s.bindTexture(s.TEXTURE_2D_ARRAY,g),s.activeTexture(s.TEXTURE2),s.bindTexture(s.TEXTURE_2D_ARRAY,_),s.uniform1i(m.uColor,0),s.uniform1i(m.uDepth,1),s.uniform1i(m.uTiles,2);let v=this.pickViews(a,f);v.forEach(({i:e,w:t},n)=>{let r=u.views[e],[i,a,c,l,d,f,p]=this.rects[e];s.uniform1i(m[`uLayer[${n}]`],i),s.uniform1i(m[`uVi[${n}]`],e),s.uniform2f(m[`uFk[${n}]`],r.fx,r.fy),s.uniform2f(m[`uCk[${n}]`],r.cx,r.cy),s.uniform2f(m[`uImg[${n}]`],r.w,r.h),s.uniform4f(m[`uCrop[${n}]`],l,d,l+f,d+p),s.uniform2f(m[`uOff[${n}]`],a-l,c-d),s.uniform2f(m[`uZq[${n}]`],this.zq[2*e],this.zq[2*e+1]),s.uniformMatrix3fv(m[`uR[${n}]`],!1,o(r.R)),s.uniform3fv(m[`uT[${n}]`],r.t),s.uniform1f(m[`uW[${n}]`],t),s.uniform2f(m[`uZr[${n}]`],this.zRange[2*e],this.zRange[2*e+1])}),s.uniform1f(m.uPage,this.page),s.uniform1i(m.uDepthU8,+!!this.u8),s.uniform3fv(m.uEye,n),s.uniform3fv(m.uCentre,this.centre),s.uniform1f(m.uRadius,u.radius),s.uniform1i(m.uSteps,c.steps),s.uniform1f(m.uStride,c.stride),s.uniform1f(m.uThick,c.thick*u.radius),s.uniform1f(m.uTile,this.tile),s.uniform1i(m.uTilesN,this.tilesN),s.uniform1i(m.uMaxLvl,Math.min(c.maxLvl,this.tileLevels-1)),s.uniform1i(m.uHiz,+!!c.hiz),s.uniform1f(m.uHizMin,c.hizMin);let y=Math.hypot(...e(n,this.centre));return s.uniform1i(m.uFull,+(y<u.radius*1.05)),s.uniform1f(m.uQuad,u.radius*y/Math.sqrt(Math.max(y*y-u.radius*u.radius,1e-6))*1.01),s.uniformMatrix4fv(m.uVP,!1,t),s.uniformMatrix4fv(m.uInvVP,!1,l(t)),s.uniform1i(m.uHull,+!!d),s.uniform1f(m.uHullEps,this.hull.vox*.01),s.uniform1f(m.uSilR,c.silR),s.uniform1f(m.uSilDepth,c.silDepth*u.radius),s.uniform2f(m.uConf,c.confLo,c.confHi),d?(s.drawElements(s.TRIANGLES,this.hull.n,s.UNSIGNED_INT,0),s.depthFunc(s.LESS),s.depthMask(!0)):s.drawArrays(s.TRIANGLE_STRIP,0,4),s.bindVertexArray(null),v}dispose(){let e=this.gl;this.tex.forEach(t=>e.deleteTexture(t)),this.buffers.forEach(t=>e.deleteBuffer(t)),e.deleteVertexArray(this.hull.vao),e.deleteVertexArray(this.quadVao);for(let t of[...this.progs.values(),this.pre])e.deleteProgram(t.prog);this.progs.clear()}},b=(()=>{let e=new Uint32Array(256);for(let t=0;t<256;t++){let n=t;for(let e=0;e<8;e++)n=n&1?3988292384^n>>>1:n>>>1;e[t]=n>>>0}return e})();function x(e,t=0){let n=~t>>>0;for(let t=0;t<e.length;t++)n=b[(n^e[t])&255]^n>>>8;return~n>>>0}var S=67324752,C=33639248,w=134695760,T=101010256,E=101075792,D=117853008,O=4294967295,k=2056,A=33;function j(e,t){let n=new Uint8Array(e);return t(new DataView(n.buffer)),n}var M=class{offset=0;entries=[];sink;constructor(e){this.sink=e}async out(e){await this.sink(e),this.offset+=e instanceof Blob?e.size:e.length}async add(e,t,n,r){let i=new TextEncoder().encode(e),a=this.offset;if(a>O)throw Error(`the package exceeds 4 GB, the web version's limit`);await this.out(j(30+i.length,e=>{e.setUint32(0,S,!0),e.setUint16(4,20,!0),e.setUint16(6,k,!0),e.setUint16(8,0,!0),e.setUint16(12,A,!0),e.setUint16(26,i.length,!0),new Uint8Array(e.buffer).set(i,30)}));let o=new Uint8Array(await t.arrayBuffer()),s=x(o),c=o.length,l=o.length;if(r?.(c),await this.out(o),c>O||l>O)throw Error(`"${e}" exceeds 4 GB, the web version's limit`);await this.out(j(16,e=>{e.setUint32(0,w,!0),e.setUint32(4,s,!0),e.setUint32(8,l,!0),e.setUint32(12,c,!0)})),this.entries.push({name:i,method:0,crc:s,csize:l,size:c,offset:a})}async finish(){let e=this.offset;for(let e of this.entries)await this.out(j(46+e.name.length,t=>{t.setUint32(0,C,!0),t.setUint16(4,20,!0),t.setUint16(6,20,!0),t.setUint16(8,k,!0),t.setUint16(10,e.method,!0),t.setUint16(14,A,!0),t.setUint32(16,e.crc,!0),t.setUint32(20,e.csize,!0),t.setUint32(24,e.size,!0),t.setUint16(28,e.name.length,!0),t.setUint32(42,e.offset,!0),new Uint8Array(t.buffer).set(e.name,46)}));let t=this.offset-e;if(this.offset>O||this.entries.length>65535)throw Error(`the package exceeds the web version's limit (4 GB)`);return await this.out(j(22,n=>{n.setUint32(0,T,!0),n.setUint16(8,this.entries.length,!0),n.setUint16(10,this.entries.length,!0),n.setUint32(12,t,!0),n.setUint32(16,e,!0)})),this.offset}},N=async e=>new DataView(await e.arrayBuffer()),P=(e,t)=>Number(e.getBigUint64(t,!0));async function F(e){let t=()=>Error(`the file is not a valid ZIP`),n=Math.max(0,e.size-22-65535),r=await N(e.slice(n)),i=-1;for(let e=r.byteLength-22;e>=0;e--)if(r.getUint32(e,!0)===T){i=e;break}if(i<0)throw t();let a=r.getUint16(i+10,!0),o=r.getUint32(i+12,!0),s=r.getUint32(i+16,!0);if((a===65535||o===O||s===O)&&i>=20&&r.getUint32(i-20,!0)===D){let n=P(r,i-12),c=await N(e.slice(n,n+56));if(c.getUint32(0,!0)!==E)throw t();a=P(c,32),o=P(c,40),s=P(c,48)}let c=await N(e.slice(s,s+o)),l=new Map,u=new TextDecoder,d=0;for(let e=0;e<a;e++){if(c.getUint32(d,!0)!==C)throw t();let e=c.getUint16(d+28,!0),n=c.getUint16(d+30,!0),r=c.getUint16(d+32,!0),i=u.decode(new Uint8Array(c.buffer,c.byteOffset+d+46,e)),a=c.getUint32(d+24,!0),o=c.getUint32(d+20,!0),s=c.getUint32(d+42,!0);for(let t=d+46+e;t+4<=d+46+e+n;){let e=c.getUint16(t,!0),n=c.getUint16(t+2,!0);if(e===1){let e=t+4;a===O&&(a=P(c,e),e+=8),o===O&&(o=P(c,e),e+=8),s===O&&(s=P(c,e))}t+=4+n}l.set(i,{name:i,method:c.getUint16(d+10,!0),size:a,csize:o,offset:s}),d+=46+e+n+r}return l}async function I(e,t){let n=await N(e.slice(t.offset,t.offset+30));if(n.getUint32(0,!0)!==S)throw Error(`corrupt package at ${t.name}`);let r=t.offset+30+n.getUint16(26,!0)+n.getUint16(28,!0),i=e.slice(r,r+t.csize);if(t.method===0)return i;if(t.method!==8)throw Error(`unsupported compression in ${t.name}`);return new Response(i.stream().pipeThrough(new DecompressionStream(`deflate-raw`))).blob()}export{g as a,l as c,u as d,y as i,r as l,I as n,t as o,F as r,i as s,M as t,e as u};