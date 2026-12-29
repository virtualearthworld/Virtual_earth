import{n as e}from"./rolldown-runtime-Dd_uD5pT.js";import{n as t,r as n,t as r}from"./zip-ZJJwhkAp.js";var i=`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> outb: array<vec4u>;
@group(0) @binding(2) var<uniform> dims: vec4u; // blocks x, blocks y

fn setBits(v: ptr<function, array<u32, 4>>, pos: u32, n: u32, val: u32) {
  for (var i = 0u; i < n; i++) {
    let b = pos + i;
    if (((val >> i) & 1u) != 0u) { (*v)[b >> 5u] |= 1u << (b & 31u); }
  }
}
// Texels of the block, its mean and principal axis.
fn loadBlock(g: vec3u, px: ptr<function, array<vec4f, 16>>, axis: ptr<function, vec4f>) -> vec4f {
  var mean = vec4f(0.);
  for (var i = 0u; i < 16u; i++) {
    (*px)[i] = round(textureLoad(src, vec2u(g.x * 4u + (i & 3u), g.y * 4u + (i >> 2u)), 0) * 255.0);
    mean += (*px)[i];
  }
  mean /= 16.0;
  var cov: array<vec4f, 4>;
  for (var i = 0u; i < 16u; i++) {
    let d = (*px)[i] - mean;
    cov[0] += d.x * d; cov[1] += d.y * d; cov[2] += d.z * d; cov[3] += d.w * d;
  }
  var ax = vec4f(0.577, 0.577, 0.577, 0.1);
  for (var it = 0; it < 8; it++) {
    let n = vec4f(dot(cov[0], ax), dot(cov[1], ax), dot(cov[2], ax), dot(cov[3], ax));
    let l = length(n);
    if (l < 1e-6) { break; }
    ax = n / l;
  }
  *axis = ax;
  return mean;
}
`,a=`${i}
const W = array<f32, 16>(0., 4., 9., 13., 17., 21., 26., 30., 34., 38., 43., 47., 51., 55., 60., 64.);

fn fit(px: ptr<function, array<vec4f, 16>>, e0: vec4f, e1: vec4f, idx: ptr<function, array<u32, 16>>) -> f32 {
  var pal: array<vec4f, 16>;
  for (var i = 0u; i < 16u; i++) { pal[i] = floor(((64.0 - W[i]) * e0 + W[i] * e1 + 32.0) / 64.0); }
  var err = 0.0;
  for (var p = 0u; p < 16u; p++) {
    var best = 1e30; var bi = 0u;
    for (var i = 0u; i < 16u; i++) { let d = (*px)[p] - pal[i]; let e = dot(d, d); if (e < best) { best = e; bi = i; } }
    (*idx)[p] = bi; err += best;
  }
  return err;
}
// 7-bit endpoints + p-bits: tries the four p-bit pairs.
fn quantFit(px: ptr<function, array<vec4f, 16>>, a: vec4f, b: vec4f, q0: ptr<function, vec4u>, q1: ptr<function, vec4u>,
            p: ptr<function, vec2u>, idx: ptr<function, array<u32, 16>>) -> f32 {
  var bestErr = 1e30;
  var tidx: array<u32, 16>;
  for (var c = 0u; c < 4u; c++) {
    let p0 = f32(c & 1u); let p1 = f32(c >> 1u);
    let t0 = vec4u(clamp(round((clamp(a, vec4f(0.), vec4f(255.)) - p0) * 0.5), vec4f(0.), vec4f(127.)));
    let t1 = vec4u(clamp(round((clamp(b, vec4f(0.), vec4f(255.)) - p1) * 0.5), vec4f(0.), vec4f(127.)));
    let err = fit(px, vec4f(t0) * 2.0 + p0, vec4f(t1) * 2.0 + p1, &tidx);
    if (err < bestErr) { bestErr = err; *q0 = t0; *q1 = t1; *p = vec2u(c & 1u, c >> 1u); *idx = tidx; }
  }
  return bestErr;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= dims.x || g.y >= dims.y) { return; }
  var px: array<vec4f, 16>;
  var ax: vec4f;
  let mean = loadBlock(g, &px, &ax);
  var tmin = 1e30; var tmax = -1e30;
  for (var i = 0u; i < 16u; i++) { let t = dot(px[i] - mean, ax); tmin = min(tmin, t); tmax = max(tmax, t); }
  var q0: vec4u; var q1: vec4u; var pb: vec2u; var idx: array<u32, 16>;
  var err = quantFit(&px, mean + ax * tmin, mean + ax * tmax, &q0, &q1, &pb, &idx);
  for (var it = 0; it < 2; it++) {
    var s00 = 0.0; var s01 = 0.0; var s11 = 0.0; var r0 = vec4f(0.); var r1 = vec4f(0.);
    for (var i = 0u; i < 16u; i++) {
      let w = W[idx[i]] / 64.0;
      s00 += (1.0 - w) * (1.0 - w); s01 += (1.0 - w) * w; s11 += w * w;
      r0 += (1.0 - w) * px[i]; r1 += w * px[i];
    }
    let det = s00 * s11 - s01 * s01;
    if (abs(det) < 1e-6) { break; }
    var tq0: vec4u; var tq1: vec4u; var tpb: vec2u; var tidx: array<u32, 16>;
    let e2 = quantFit(&px, (s11 * r0 - s01 * r1) / det, (s00 * r1 - s01 * r0) / det, &tq0, &tq1, &tpb, &tidx);
    if (e2 < err) { err = e2; q0 = tq0; q1 = tq1; pb = tpb; idx = tidx; } else { break; }
  }
  // The anchor texel's weight must have its top bit clear: swap and mirror.
  if (idx[0] >= 8u) {
    let t = q0; q0 = q1; q1 = t; pb = pb.yx;
    for (var i = 0u; i < 16u; i++) { idx[i] = 15u - idx[i]; }
  }
  var v: array<u32, 4>;
  setBits(&v, 6u, 1u, 1u); // mode 6
  for (var c = 0u; c < 4u; c++) { setBits(&v, 7u + c * 14u, 7u, q0[c]); setBits(&v, 14u + c * 14u, 7u, q1[c]); }
  setBits(&v, 63u, 1u, pb.x); setBits(&v, 64u, 1u, pb.y);
  setBits(&v, 65u, 3u, idx[0]);
  for (var i = 1u; i < 16u; i++) { setBits(&v, 68u + (i - 1u) * 4u, 4u, idx[i]); }
  outb[g.y * dims.x + g.x] = vec4u(v[0], v[1], v[2], v[3]);
}
`,o=`${i}
@group(0) @binding(3) var<storage, read> tables: array<u32>; // unquant[192], nearest q[256], trits→T[243]

const W = array<f32, 8>(0., 9., 18., 27., 37., 46., 55., 64.);

// LDR decoding to UNORM8: endpoints widened to 16 bits.
fn interp(e0: vec4f, e1: vec4f, w: f32) -> vec4f {
  return floor(floor((e0 * 257.0 * (64.0 - w) + e1 * 257.0 * w + 32.0) / 64.0) / 256.0);
}
fn quant(x: vec4f) -> vec4u {
  let c = vec4u(clamp(round(x), vec4f(0.), vec4f(255.)));
  return vec4u(tables[192u + c.x], tables[192u + c.y], tables[192u + c.z], tables[192u + c.w]);
}
fn dq(q: vec4u) -> vec4f { return vec4f(f32(tables[q.x]), f32(tables[q.y]), f32(tables[q.z]), f32(tables[q.w])); }
fn fit(px: ptr<function, array<vec4f, 16>>, e0: vec4f, e1: vec4f, idx: ptr<function, array<u32, 16>>) -> f32 {
  var pal: array<vec4f, 8>;
  for (var i = 0u; i < 8u; i++) { pal[i] = interp(e0, e1, W[i]); }
  var err = 0.0;
  for (var p = 0u; p < 16u; p++) {
    var best = 1e30; var bi = 0u;
    for (var i = 0u; i < 8u; i++) { let d = (*px)[p] - pal[i]; let e = dot(d, d); if (e < best) { best = e; bi = i; } }
    (*idx)[p] = bi; err += best;
  }
  return err;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= dims.x || g.y >= dims.y) { return; }
  var px: array<vec4f, 16>;
  var ax: vec4f;
  let mean = loadBlock(g, &px, &ax);
  var tmin = 1e30; var tmax = -1e30;
  for (var i = 0u; i < 16u; i++) { let t = dot(px[i] - mean, ax); tmin = min(tmin, t); tmax = max(tmax, t); }
  var q0 = quant(mean + ax * tmin); var q1 = quant(mean + ax * tmax);
  var idx: array<u32, 16>;
  var err = fit(&px, dq(q0), dq(q1), &idx);
  for (var it = 0; it < 2; it++) {
    var s00 = 0.0; var s01 = 0.0; var s11 = 0.0; var r0 = vec4f(0.); var r1 = vec4f(0.);
    for (var i = 0u; i < 16u; i++) {
      let w = W[idx[i]] / 64.0;
      s00 += (1.0 - w) * (1.0 - w); s01 += (1.0 - w) * w; s11 += w * w;
      r0 += (1.0 - w) * px[i]; r1 += w * px[i];
    }
    let det = s00 * s11 - s01 * s01;
    if (abs(det) < 1e-6) { break; }
    let na = quant((s11 * r0 - s01 * r1) / det); let nb = quant((s00 * r1 - s01 * r0) / det);
    var tidx: array<u32, 16>;
    let e2 = fit(&px, dq(na), dq(nb), &tidx);
    if (e2 < err) { err = e2; q0 = na; q1 = nb; idx = tidx; } else { break; }
  }
  // Mode 12 applies "blue contraction" when the second endpoint's RGB sum is the
  // smaller one (decoded values): swap the endpoints and mirror the weights.
  let d0 = dq(q0); let d1 = dq(q1);
  if (d1.x + d1.y + d1.z < d0.x + d0.y + d0.z) {
    let t = q0; q0 = q1; q1 = t;
    for (var i = 0u; i < 16u; i++) { idx[i] = 7u - idx[i]; }
  }
  // Endpoints r0 r1 g0 g1 b0 b1 a0 a1 as two trit groups (5 + 3 values):
  // m0 T[1:0] m1 T[3:2] m2 T[4] m3 T[6:5] m4 T[7], the last one truncated.
  let vals = array<u32, 8>(q0.x, q1.x, q0.y, q1.y, q0.z, q1.z, q0.w, q1.w);
  var v: array<u32, 4>;
  setBits(&v, 0u, 11u, 0x053u); // block mode: 4×4 grid, 8 weight levels, one plane
  setBits(&v, 13u, 4u, 12u);    // one partition (bits 11-12 = 0), endpoint mode 12
  var pos = 17u;
  let tb = array<u32, 5>(2u, 2u, 1u, 2u, 1u);
  let ts = array<u32, 5>(0u, 2u, 4u, 5u, 7u);
  for (var gi = 0u; gi < 2u; gi++) {
    let base = gi * 5u;
    let cnt = select(5u, 3u, gi == 1u);
    var t: array<u32, 5>;
    for (var j = 0u; j < 5u; j++) { t[j] = select(0u, vals[base + j] >> 6u, j < cnt); }
    let T = tables[448u + t[0] + 3u * t[1] + 9u * t[2] + 27u * t[3] + 81u * t[4]];
    for (var j = 0u; j < cnt; j++) {
      setBits(&v, pos, 6u, vals[base + j] & 63u); pos += 6u;
      setBits(&v, pos, tb[j], (T >> ts[j]) & ((1u << tb[j]) - 1u)); pos += tb[j];
    }
  }
  // Weights are read from bit 127 downwards, least significant bit first.
  for (var i = 0u; i < 16u; i++) {
    for (var b = 0u; b < 3u; b++) { setBits(&v, 127u - (3u * i + b), 1u, (idx[i] >> b) & 1u); }
  }
  outb[g.y * dims.x + g.x] = vec4u(v[0], v[1], v[2], v[3]);
}
`;function s(e){let t=(e,t)=>e>>t&1,n,r,i;(e>>2&7)==7?(n=(e>>5&7)<<2|e&3,i=r=2):(n=e&31,(e>>5&3)==3?[i,r]=[2,t(e,7)]:[i,r]=[t(e,7),e>>5&3]);let a,o,s;return(n&3)==3?[s,o,a]=[2,t(n,4),t(n,3)<<1|t(n,2)&1-t(n,3)]:(n>>2&3)==3?[s,o,a]=[2,2,n&3]:[s,o,a]=[t(n,4),n>>2&3,t(n,1)<<1|t(n,0)&1-t(n,1)],[a,o,s,r,i]}function c(){let e=new Uint32Array(691);for(let t=0;t<192;t++){let n=t&63,r=4*(n>>1)+(t>>6);e[t]=n&1?255-r:r}for(let t=0;t<256;t++){let n=0;for(let r=1;r<192;r++)Math.abs(e[r]-t)<Math.abs(e[n]-t)&&(n=r);e[192+t]=n}let t=new Set;for(let n=0;n<256;n++){let r=s(n),i=r[0]+3*r[1]+9*r[2]+27*r[3]+81*r[4];t.has(i)||(t.add(i),e[448+i]=n)}return e}async function l(e,t,n,r,i){let s=n/4,l=s*s*16,u=e.createShaderModule({code:i===`bc7`?a:o}),d=await e.createComputePipelineAsync({layout:`auto`,compute:{module:u,entryPoint:`main`}}),f=e.createTexture({size:[n,n],format:`rgba8unorm`,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),p=e.createBuffer({size:l,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),m=e.createBuffer({size:l,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),h=e.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(h,0,new Uint32Array([s,s,0,0]));let g=[{binding:0,resource:f.createView()},{binding:1,resource:{buffer:p}},{binding:2,resource:{buffer:h}}],_=null;if(i===`astc`){let t=c();_=e.createBuffer({size:t.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(_,0,t),g.push({binding:3,resource:{buffer:_}})}let v=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:g}),y=new Uint8Array(l*r);try{for(let i=0;i<r;i++){e.queue.writeTexture({texture:f},t.subarray(i*n*n*4,(i+1)*n*n*4),{bytesPerRow:n*4},[n,n]);let r=e.createCommandEncoder(),a=r.beginComputePass();a.setPipeline(d),a.setBindGroup(0,v),a.dispatchWorkgroups(Math.ceil(s/8),Math.ceil(s/8)),a.end(),r.copyBufferToBuffer(p,0,m,0,l),e.queue.submit([r.finish()]),await m.mapAsync(GPUMapMode.READ),y.set(new Uint8Array(m.getMappedRange()),i*l),m.unmap()}}finally{[f].forEach(e=>e.destroy()),[p,m,h,_].forEach(e=>e?.destroy())}return y}async function u(){let e=await navigator.gpu?.requestAdapter({powerPreference:`high-performance`});return e?e.requestDevice():null}var d=e({PACKAGE_EXT:()=>f,readPackage:()=>y,writePackage:()=>g}),f={compact:`.ovz`,gpu:`.ovi`},p=`gausify-orbit-impostor`;async function m(e){let t=[],n=new r(e=>{t.push(e)});for(let t of e)await n.add(t.name,t.blob,t.deflate);return await n.finish(),new Blob(t,{type:`application/zip`})}function h(e,t){let n=e.atlas.page,r=new Uint16Array(t),i=new Uint8Array(r.length),a=e=>{let t=e>>10&31,n=e&1023;return t===0?n*2**-24:(1+n/1024)*2**(t-15)};for(let t of e.views){let[e,o,s,,,c,l]=t.rect,[u,d]=t.zr,f=Math.max(d-u,1e-6);for(let t=0;t<l;t++)for(let l=0;l<c;l++){let c=(e*n+s+t)*n+o+l,d=r[c]&&!(r[c]&32768)?a(r[c]):0;d>0&&(i[c]=Math.min(255,Math.max(1,1+Math.round((d-u)/f*254))))}}return i}async function g(e,t,n=()=>{}){let{page:r,pages:i}=e.meta.atlas,a=e.meta.atlas.depth===`u8`?new Uint8Array(e.depth):h(e.meta,e.depth),o={...e.meta,atlas:{...e.meta.atlas,color:`rgba8`,depth:`u8`}},s=[{name:`depth.u8`,blob:new Blob([a]),deflate:!0}],c={format:p,version:1,kind:t,meta:o,color:{},depth:`depth.u8`};if(t===`gpu`){let t=await u();if(!t)throw Error(`WebGPU is needed to compress the colour pages`);try{for(let[a,o]of[`bc7`,`astc`].entries()){let u=await l(t,e.color,r,i,o);s.push({name:`color.${o}`,blob:new Blob([u]),deflate:!0}),c.color[o]=`color.${o}`,n(.45*(a+1))}}finally{t.destroy()}}else{c.color.pages=[],c.color.alpha=[];let t=new OffscreenCanvas(r,r),a=t.getContext(`2d`),o=new ImageData(r,r);for(let l=0;l<i;l++){let u=e.color.subarray(l*r*r*4,(l+1)*r*r*4);for(let e=0;e<r*r;e++)o.data[4*e]=u[4*e],o.data[4*e+1]=u[4*e+1],o.data[4*e+2]=u[4*e+2],o.data[4*e+3]=255;a.putImageData(o,0,0);let d=await t.convertToBlob({type:`image/webp`,quality:.92});for(let e=0;e<r*r;e++)o.data[4*e]=o.data[4*e+1]=o.data[4*e+2]=u[4*e+3];a.putImageData(o,0,0);let f=await t.convertToBlob({type:`image/png`});s.push({name:`color-${l}.webp`,blob:d,deflate:!1},{name:`alpha-${l}.png`,blob:f,deflate:!1}),c.color.pages.push(`color-${l}.webp`),c.color.alpha.push(`alpha-${l}.png`),n(.9*(l+1)/i)}}s.unshift({name:`manifest.json`,blob:new Blob([JSON.stringify(c)]),deflate:!0});let d=await m(s);return n(1),d}async function _(e,t){let n=await createImageBitmap(e,{premultiplyAlpha:`none`,colorSpaceConversion:`none`}),r=new OffscreenCanvas(t,t).getContext(`2d`,{willReadFrequently:!0});return r.drawImage(n,0,0),n.close(),r.getImageData(0,0,t,t).data}function v(e,t,n){let r=new Uint8Array(t*t*4*n),i=[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64],a=t/4,o=(e,t,n,r)=>{let i=0;for(let a=0;a<r;a++)i|=(e.getUint8(t+(n+a>>3))>>(n+a&7)&1)<<a;return i},s=new DataView(e.buffer,e.byteOffset,e.byteLength);for(let e=0;e<n;e++)for(let n=0;n<a;n++)for(let c=0;c<a;c++){let l=((e*a+n)*a+c)*16,u=o(s,l,63,1),d=o(s,l,64,1),f=[0,1,2,3].map(e=>o(s,l,7+e*14,7)<<1|u),p=[0,1,2,3].map(e=>o(s,l,14+e*14,7)<<1|d);for(let a=0;a<16;a++){let u=i[a===0?o(s,l,65,3):o(s,l,68+(a-1)*4,4)],d=((e*t+n*4+(a>>2))*t+c*4+(a&3))*4;for(let e=0;e<4;e++)r[d+e]=(64-u)*f[e]+u*p[e]+32>>6}}return r}async function y(e,r,i=()=>{}){let a=await n(e),o=async n=>{let r=a.get(n);if(!r)throw Error(`the impostor package lacks ${n}`);return t(e,r)},s=JSON.parse(await(await o(`manifest.json`)).text());if(s.format!==p)throw Error(`not an impostor package`);let{meta:c}=s,{page:d,pages:f}=c.atlas,m=await(await o(s.depth)).arrayBuffer(),h=r.astc?`astc`:r.bc7?`bc7`:null;if(s.kind===`gpu`){let e=h&&s.color[h]?h:null;if(e)return i(.5,`reading`),{meta:c,depth:m,color:new Uint8Array(await(await o(s.color[e])).arrayBuffer()),colorFormat:e};if(!s.color.bc7)throw Error(`this GPU cannot load the package's textures`);return{meta:c,depth:m,color:v(new Uint8Array(await(await o(s.color.bc7)).arrayBuffer()),d,f),colorFormat:`rgba8`}}let g=new Uint8Array(d*d*4*f);for(let e=0;e<f;e++){let[t,n]=await Promise.all([_(await o(s.color.pages[e]),d),_(await o(s.color.alpha[e]),d)]),r=g.subarray(e*d*d*4);for(let e=0;e<d*d;e++)r[4*e]=t[4*e],r[4*e+1]=t[4*e+1],r[4*e+2]=t[4*e+2],r[4*e+3]=n[4*e];i(.5*(e+1)/f,`reading`)}let y=h?await u():null;if(!h||!y)return{meta:c,depth:m,color:g,colorFormat:`rgba8`};try{return i(.5,`compressing`),{meta:c,depth:m,color:await l(y,g,d,f,h),colorFormat:h}}finally{y.destroy()}}export{y as n,d as t};