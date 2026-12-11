import{S as Ut,u as Oe,v as kt,a as mt,t as Vs,m as js,f as be,M as $s,b as ht,s as qt,c as Wt,d as Ne,e as Ls,i as ns,g as Ns,h as Ds,j as Us,k as Ct,l as Ws,T as ft,n as Ys,N as Tt,o as os,p as ls,q as Xs}from"./three.webgpu-w9f1JzaE.js";import{V as de,h as Re,Q as cs,K as Ms,a1 as nt,H as ss,U as Yt,M as Bt,k as Ce,a4 as At,a as ot,B as Xt,aN as Pt,a3 as vt,a0 as qs,_ as Ks,d as Hs,A as ds,am as Qs,a6 as lt,aO as Bs,an as Ps,D as St,t as Kt,ai as Js,aa as Zs,a8 as ea,G as us,L as ta,v as sa}from"./three.core-CDyKP9g_.js";var Rs=`
struct Params {
  boxSize: vec3f, h: f32,
  gravity: vec3f, dt: f32,
  mouse: vec3f, mouseRadius: f32,
  mouseVel: vec3f, mouseStrength: f32,
  gridDim: vec3u, numParticles: u32,
  rho0: f32, eps: f32, scorrK: f32, xsph: f32,
  poly6: f32, spikyGrad: f32, wDeltaQ: f32, margin: f32,
  numCells: u32, vmax: f32, maxDp: f32, cell: f32,
  omega: f32, vort: f32, pumpTop: f32, pad3: f32,
  obstacle: vec4f, // sphere centre, radius (0 = none)
  pump: vec4f, // x, z, radius, upward speed (0 = off)
  // three.js library: colliders that follow scene objects (tank space). Per collider three vec4:
  // a = centre, kind (1 sphere, 2 box); b = radius or half extents; c = rotation quaternion (box)
  numColliders: vec4u,
  colliders: array<vec4f, 48>,
}
@group(0) @binding(0) var<uniform> params: Params;

fn cellCoord(p: vec3f) -> vec3i {
  return clamp(vec3i(floor(p / params.cell)), vec3i(0), vec3i(params.gridDim) - vec3i(1));
}
fn cellIndex(c: vec3i) -> u32 {
  return u32(c.x) + params.gridDim.x * (u32(c.y) + params.gridDim.y * u32(c.z));
}
// poly6 kernel, taking r^2
fn Wpoly6(r2: f32) -> f32 {
  let x = params.h * params.h - r2;
  return params.poly6 * x * x * x;
}
fn hash(x: u32) -> u32 {
  var v = x * 747796405u + 2891336453u;
  v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u;
  return (v >> 22u) ^ v;
}
fn hash3(x: u32) -> vec3f {
  let a = hash(x); let b = hash(a); let c = hash(b);
  return vec3f(f32(a), f32(b), f32(c)) / 4294967295.0 * 2.0 - 1.0;
}
// spiky kernel gradient, taking rv = pi - pj and r = |rv|. Coincident particles (e.g. two that
// were both projected onto the same wall corner) get an antisymmetric pseudo-random direction:
// with a zero gradient they could never separate again, and piles of them grow without bound.
fn gradSpiky(rv: vec3f, r: f32, i: u32, j: u32) -> vec3f {
  let x = params.h - r;
  if (r < 1e-5 * params.h) {
    let u = normalize(hash3(hash(min(i, j)) ^ max(i, j)) + vec3f(1e-3));
    return (-params.spikyGrad * params.h * params.h) * select(-u, u, i < j);
  }
  return (-params.spikyGrad * x * x / r) * rv;
}
// Keep particles inside the tank. The per-particle jitter (up to a quarter spacing) stops
// particles pushed into a wall or corner from landing on exactly the same point.
fn clampBox(p: vec3f, i: u32) -> vec3f {
  let m = vec3f(params.margin) + (hash3(i ^ 0x9e3779b9u) * 0.5 + 0.5) * (0.5 * params.margin);
  var q = clamp(p, m, params.boxSize - m);
  // static sphere obstacle: project out to its surface plus the margin
  let r = params.obstacle.w;
  if (r > 0.0) {
    let o = q - params.obstacle.xyz;
    let l = length(o);
    let rr = r + m.x;
    if (l < rr) { q = params.obstacle.xyz + select(vec3f(0.0, 1.0, 0.0), o / l, l > 1e-6) * rr; }
  }
  for (var k = 0u; k < params.numColliders.x; k++) { q = collide(q, k, m.x); }
  return q;
}
fn qrot(q: vec4f, v: vec3f) -> vec3f { let t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
// project p out of collider k (plus the wall margin)
fn collide(p: vec3f, k: u32, m: f32) -> vec3f {
  let a = params.colliders[3u * k]; let b = params.colliders[3u * k + 1u]; let rq = params.colliders[3u * k + 2u];
  if (a.w == 1.0) {
    let o = p - a.xyz; let l = length(o); let rr = b.x + m;
    if (l < rr) { return a.xyz + select(vec3f(0.0, 1.0, 0.0), o / l, l > 1e-6) * rr; }
    return p;
  }
  // box: in its frame, push out through the face of least penetration
  let ql = qrot(vec4f(-rq.xyz, rq.w), p - a.xyz);
  let he = b.xyz + vec3f(m);
  let pen = he - abs(ql);
  if (any(pen <= vec3f(0.0))) { return p; }
  var o = ql;
  if (pen.x <= pen.y && pen.x <= pen.z) { o.x = select(-he.x, he.x, ql.x >= 0.0); }
  else if (pen.y <= pen.z) { o.y = select(-he.y, he.y, ql.y >= 0.0); }
  else { o.z = select(-he.z, he.z, ql.z >= 0.0); }
  return a.xyz + qrot(rq, o);
}
`,aa={pos:"array<vec4f>",vel:"array<vec4f>",pred:"array<vec4f>",posS:"array<vec4f>",velS:"array<vec4f>",predS:"array<vec4f>",predL:"array<vec4f>",foam:"array<f32>",foamS:"array<f32>",cellRank:"array<vec2u>",cellStart:"array<u32>",cellCount:"array<u32>",blockSum:"array<u32>",blockOff:"array<u32>",aniso:"array<vec4f>"},st=(s,t)=>`
  {
    let ci = cellCoord(${s});
    let rc = i32(round(params.h / params.cell));
    let x0 = max(ci.x - rc, 0);
    let x1 = min(ci.x + rc, i32(params.gridDim.x) - 1);
    for (var dz = -rc; dz <= rc; dz++) {
    for (var dy = -rc; dy <= rc; dy++) {
      let cy = ci.y + dy;
      let cz = ci.z + dz;
      if (cy < 0 || cz < 0 || cy >= i32(params.gridDim.y) || cz >= i32(params.gridDim.z)) { continue; }
      let first = cellIndex(vec3i(x0, cy, cz));
      let last = cellIndex(vec3i(x1, cy, cz));
      let start = cellStart[first];
      let end = cellStart[last] + cellCount[last];
      for (var j = start; j < end; j++) {
        ${t}
      }
    }}
  }`,ct={predict:{bindings:["pos:r","vel:rw","pred:rw"],limit:"p",body:`
    let x = pos[i].xyz;
    var v = vel[i].xyz + params.gravity * params.dt;
    if (params.mouseStrength > 0.0) {
      let d = distance(x, params.mouse);
      if (d < params.mouseRadius) {
        let w = 1.0 - d / params.mouseRadius;
        v = mix(v, params.mouseVel, clamp(w * w * params.mouseStrength, 0.0, 1.0));
      }
    }
    // fountain pump: a nozzle in the floor drives the water in it upwards
    if (params.pump.w > 0.0 && x.y < params.pumpTop && distance(x.xz, params.pump.xy) < params.pump.z) {
      v = vec3f(v.x * 0.8, max(v.y, params.pump.w), v.z * 0.8);
    }
    let s = length(v);
    if (s > params.vmax) { v *= params.vmax / s; }
    vel[i] = vec4f(v, vel[i].w); // w: |vorticity| of the last substep
    pred[i] = vec4f(clampBox(x + v * params.dt, i), 0.0);`},clear:{bindings:["cellCount:atomic"],limit:"c",body:"atomicStore(&cellCount[i], 0u);"},count:{bindings:["pred:r","cellRank:rw","cellCount:atomic"],limit:"p",body:`
    let c = cellIndex(cellCoord(pred[i].xyz));
    cellRank[i] = vec2u(c, atomicAdd(&cellCount[c], 1u));`},scatter:{bindings:["pos:r","vel:r","pred:r","cellRank:r","cellStart:r","posS:rw","velS:rw","predS:rw"],limit:"p",body:`
    let cr = cellRank[i];
    let j = cellStart[cr.x] + cr.y;
    posS[j] = pos[i];
    velS[j] = vel[i];
    predS[j] = pred[i];`},scatterFoam:{bindings:["foam:r","cellRank:r","cellStart:r","foamS:rw"],limit:"p",body:`
    let cr = cellRank[i];
    foamS[cellStart[cr.x] + cr.y] = foam[i];`},lambda:{bindings:["predS:r","cellStart:r","cellCount:r","predL:rw"],limit:"p",body:`
    let pi = predS[i].xyz;
    let h2 = params.h * params.h;
    var rho = 0.0;
    var gsum = vec3f(0.0);
    var gsq = 0.0;
    ${st("pi",`
        let rv = pi - predS[j].xyz;
        let r2 = dot(rv, rv);
        if (r2 < h2) {
          rho += Wpoly6(r2);
          if (j != i) {
            let g = gradSpiky(rv, sqrt(r2), i, j) / params.rho0;
            gsum += g;
            gsq += dot(g, g);
          }
        }`)}
    let C = max(rho / params.rho0 - 1.0, 0.0);
    predL[i] = vec4f(pi, -C / (gsq + dot(gsum, gsum) + params.eps));`},delta:{bindings:["predL:r","cellStart:r","cellCount:r","predS:rw"],limit:"p",body:`
    let own = predL[i];
    let pi = own.xyz;
    let li = own.w;
    let h2 = params.h * params.h;
    var d = vec3f(0.0);
    ${st("pi",`
        if (j != i) {
          let pj = predL[j];
          let rv = pi - pj.xyz;
          let r2 = dot(rv, rv);
          if (r2 < h2) {
            let w = Wpoly6(r2) / params.wDeltaQ;
            let w2 = w * w;
            let scorr = -params.scorrK * w2 * w2;
            d += (li + pj.w + scorr) * gradSpiky(rv, sqrt(r2), i, j);
          }
        }`)}
    // Limit each correction: one huge step (a deep collision, a dense clump) otherwise launches
    // particles across the tank.
    d *= params.omega / params.rho0; // ω > 1: over-relaxation (converges faster per iteration)
    let l = length(d);
    if (l > params.maxDp) { d *= params.maxDp / l; }
    predS[i] = vec4f(clampBox(pi + d, i), 0.0);`},velUpdate:{bindings:["posS:r","predS:r","velS:rw"],limit:"p",body:`
    velS[i] = vec4f((predS[i].xyz - posS[i].xyz) / params.dt, velS[i].w);`},final:{bindings:["predS:r","velS:r","cellStart:r","cellCount:r","foamS:r","pos:rw","vel:rw","foam:rw"],limit:"p",body:`
    // Also vorticity confinement (Fedkiw et al. 2001, as in Macklin & Müller 2013) in the same
    // neighbour loop: the curl w_i from the current velocities, and the gradient of |w| from the
    // previous substep's |curl| (carried through the sort in vel.w), so no extra pass is needed.
    let pi = predS[i].xyz;
    let vi = velS[i].xyz;
    let h2 = params.h * params.h;
    let wPrev = velS[i].w;
    var acc = vec3f(0.0);
    var w = vec3f(0.0);
    var eta = vec3f(0.0);
    var rho = Wpoly6(0.0);
    // only fast particles can make foam (the kinetic-energy gate below): the rest skip the sum
    let foamy = 0.5 * dot(vi, vi) > FOAM_KE.x || FOAM_DEBUG == 1;
    var trapped = 0.0; // Ihmsen et al. 2012: trapped-air potential, sum of |v_ij| (1 - v̂_ij·x̂_ij) W
    ${st("pi",`
        if (j != i) {
          let rv = pi - predS[j].xyz;
          let r2 = dot(rv, rv);
          if (r2 < h2) {
            let vij = velS[j].xyz - vi;
            let wp = Wpoly6(r2);
            acc += vij * wp;
            rho += wp;
            let vl = length(vij);
            if (foamy && vl > 1e-6) {
              let r = sqrt(r2);
              trapped += vl * (1.0 - dot(-vij / vl, rv / max(r, 1e-6))) * (1.0 - r / params.h);
            }
            if (params.vort > 0.0) {
              let g = gradSpiky(rv, sqrt(r2), i, j);
              w += cross(g, vij);
              eta += (velS[j].w - wPrev) * g;
            }
          }
        }`)}
    w /= params.rho0;
    var v = vi + params.xsph * acc / params.rho0;
    if (params.vort > 0.0) {
      let el = length(eta);
      if (el > 1e-9) { v += params.dt * params.vort * cross(eta / el, w); }
    }
    let s = length(v);
    if (s > params.vmax) { v *= params.vmax / s; }
    vel[i] = vec4f(v, length(w));
    // foam (whitecaps): generated where air is trapped (fast water moving against its neighbours)
    // and the water itself is fast, then decays (Ihmsen et al. 2012, simplified: one scalar per
    // particle instead of separate diffuse particles)
    let ek = 0.5 * dot(v, v);
    let src = clamp((trapped - FOAM_TA.x) / (FOAM_TA.y - FOAM_TA.x), 0.0, 1.0)
            * clamp((ek - FOAM_KE.x) / (FOAM_KE.y - FOAM_KE.x), 0.0, 1.0);
    foam[i] = clamp(foamS[i] * exp(-params.dt / FOAM_LIFE) + params.dt * FOAM_RATE * src, 0.0, 1.0);
    if (FOAM_DEBUG == 1) { foam[i] = trapped; } else if (FOAM_DEBUG == 2) { foam[i] = ek; }
    pos[i] = vec4f(pi, rho / params.rho0); // w: density ratio (renderer: isolated particles = spray)`},aniso:{bindings:["pos:r","cellStart:r","cellCount:r","aniso:rw"],limit:"p",body:`
    let xi = pos[i].xyz;
    let r = params.h;
    var sw = 0.0; var sx = vec3f(0.0); var cnt = 0u;
    ${st("xi",`
        let d = distance(pos[j].xyz, xi);
        if (d < r) { let q = d / r; let w = 1.0 - q * q * q; sw += w; sx += w * pos[j].xyz; cnt++; }`)}
    let xw = sx / sw;
    var C = mat3x3f(vec3f(0.0), vec3f(0.0), vec3f(0.0));
    ${st("xi",`
        let d = distance(pos[j].xyz, xi);
        if (d < r) { let q = d / r; let w = 1.0 - q * q * q; let e = pos[j].xyz - xw; C += mat3x3f(e * (w * e.x), e * (w * e.y), e * (w * e.z)); }`)}
    C = C * (1.0 / sw);
    // cyclic Jacobi: A' = Rᵀ A R zeroes A[p][q] for tan 2θ = 2 a_pq / (a_qq − a_pp)
    var A = C;
    var V = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0));
    for (var sweep = 0; sweep < 6; sweep++) {
      for (var k = 0; k < 3; k++) {
        let p = select(select(1, 0, k < 2), 0, k == 0); // pairs (0,1) (0,2) (1,2)
        let qq = select(2, 1, k == 0);
        let apq = A[qq][p];
        if (abs(apq) < 1e-14) { continue; }
        let th = 0.5 * atan2(2.0 * apq, A[qq][qq] - A[p][p]);
        let c = cos(th); let s = sin(th);
        var R = mat3x3f(vec3f(1.0, 0.0, 0.0), vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0));
        R[p][p] = c; R[qq][qq] = c; R[qq][p] = s; R[p][qq] = -s;
        A = transpose(R) * A * R;
        V = V * R;
      }
    }
    var G = mat3x3f(vec3f(2.0, 0.0, 0.0), vec3f(0.0, 2.0, 0.0), vec3f(0.0, 0.0, 2.0));
    var Gi = mat3x3f(vec3f(0.5, 0.0, 0.0), vec3f(0.0, 0.5, 0.0), vec3f(0.0, 0.0, 0.5));
    var detG = 8.0;
    if (cnt > 25u) {
      let ev = max(vec3f(A[0][0], A[1][1], A[2][2]), vec3f(1e-12));
      let s1 = max(max(ev.x, ev.y), ev.z);
      let sg = max(ev, vec3f(s1 / 4.0));
      let sn = sg / pow(sg.x * sg.y * sg.z, 1.0 / 3.0);
      let D = mat3x3f(vec3f(1.0 / sn.x, 0.0, 0.0), vec3f(0.0, 1.0 / sn.y, 0.0), vec3f(0.0, 0.0, 1.0 / sn.z));
      let Di = mat3x3f(vec3f(sn.x, 0.0, 0.0), vec3f(0.0, sn.y, 0.0), vec3f(0.0, 0.0, sn.z));
      G = V * D * transpose(V);
      Gi = V * Di * transpose(V);
      detG = 1.0;
    }
    let ext = vec3f(length(vec3f(Gi[0].x, Gi[1].x, Gi[2].x)), length(vec3f(Gi[0].y, Gi[1].y, Gi[2].y)), length(vec3f(Gi[0].z, Gi[1].z, Gi[2].z)));
    aniso[4u * i] = vec4f(0.1 * xi + 0.9 * xw, detG);
    aniso[4u * i + 1u] = vec4f(G[0].x, G[1].x, G[2].x, ext.x);
    aniso[4u * i + 2u] = vec4f(G[0].y, G[1].y, G[2].y, ext.y);
    aniso[4u * i + 3u] = vec4f(G[0].z, G[1].z, G[2].z, ext.z);`}};ct.copyPred={bindings:["pos:r","pred:rw"],limit:"p",body:"pred[i] = pos[i];"};ct.anisoS={...ct.aniso,bindings:["pos:r","posS:r","cellStart:r","cellCount:r","aniso:rw"],body:ct.aniso.body.replaceAll("pos[j]","posS[j]")};function Cs(s,t){const[i,e]=s.split(":"),a=e==="atomic"?"array<atomic<u32>>":aa[i];return`@group(0) @binding(${t}) var<storage, ${e==="r"?"read":"read_write"}> ${i}: ${a};`}var Q={ta:[10,25],ke:[1,4],rate:8,life:2,debug:0};function ia(s){const t=s.bindings.map((e,a)=>Cs(e,a+1)).join(`
`),i=s.limit==="p"?"params.numParticles":"params.numCells";return`${Rs}
const FOAM_TA = vec2f(${Q.ta[0].toFixed(4)}, ${Q.ta[1].toFixed(4)});
const FOAM_KE = vec2f(${Q.ke[0].toFixed(4)}, ${Q.ke[1].toFixed(4)});
const FOAM_RATE = ${Q.rate.toFixed(4)};
const FOAM_LIFE = ${Q.life.toFixed(4)};
const FOAM_DEBUG = ${Q.debug|0}; // 1: foam = trapped-air potential, 2: kinetic energy (calibration)
${t}
@compute @workgroup_size(128)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= ${i}) { return; }
  ${s.body}
}`}var Ee=1024,as=s=>`${Rs}
${s.map((t,i)=>Cs(t,i+1)).join(`
`)}
var<workgroup> part: array<u32, 256>;`,Es=`
  for (var off = 1u; off < 256u; off = off << 1u) {
    var v = 0u;
    if (t >= off) { v = part[t - off]; }
    workgroupBarrier();
    part[t] += v;
    workgroupBarrier();
  }`,We=[{name:"scanReduce",bindings:["cellCount:r","blockSum:rw"],limit:"b",source:""},{name:"scanBlocks",bindings:["blockSum:r","blockOff:rw"],limit:"one",source:""},{name:"scanApply",bindings:["cellCount:r","blockOff:r","cellStart:rw"],limit:"b",source:""}];We[0].source=`${as(We[0].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_index) t: u32) {
  let base = wg.x * ${Ee}u + t * 4u;
  var s = 0u;
  for (var k = 0u; k < 4u; k++) { if (base + k < params.numCells) { s += cellCount[base + k]; } }
  part[t] = s;
  workgroupBarrier();
  for (var off = 128u; off > 0u; off = off >> 1u) {
    if (t < off) { part[t] += part[t + off]; }
    workgroupBarrier();
  }
  if (t == 0u) { blockSum[wg.x] = part[0]; }
}`;We[1].source=`${as(We[1].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) t: u32) {
  let n = (params.numCells + 1023u) / ${Ee}u;
  let chunk = (n + 255u) / 256u;
  let b = t * chunk;
  let e = min(b + chunk, n);
  var s = 0u;
  for (var k = b; k < e; k++) { s += blockSum[k]; }
  part[t] = s;
  workgroupBarrier();${Es}
  var acc = 0u;
  if (t > 0u) { acc = part[t - 1u]; }
  for (var k = b; k < e; k++) {
    blockOff[k] = acc;
    acc += blockSum[k];
  }
}`;We[2].source=`${as(We[2].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_index) t: u32) {
  let base = wg.x * ${Ee}u + t * 4u;
  var c: array<u32, 4>;
  var s = 0u;
  for (var k = 0u; k < 4u; k++) {
    c[k] = select(0u, cellCount[base + k], base + k < params.numCells);
    s += c[k];
  }
  part[t] = s;
  workgroupBarrier();${Es}
  var acc = blockOff[wg.x];
  if (t > 0u) { acc += part[t - 1u]; }
  for (var k = 0u; k < 4u; k++) {
    if (base + k < params.numCells) { cellStart[base + k] = acc; }
    acc += c[k];
  }
}`;var hs=960,ra=class{device;n;d;h;rho0;gridDim;numCells;cell;box;buffers={};substeps;iterations;epsRel=.1;scorrRel=.02;xsph=.05;omega=1;vorticity=.4;gravity=[0,-9.81,0];obstacle=[0,0,0,0];pump=[0,0,0,0];pumpTop=.15;colliders=[];params;hasWgsl;upload;paramData=new ArrayBuffer(hs);f32=new Float32Array(this.paramData);u32=new Uint32Array(this.paramData);passes={};initial;denom;constructor(s,t){this.device=s;const{box:i,block:e}=t;this.box=i,this.substeps=t.substeps,this.iterations=t.iterations;const a=t.blocks??[{o:[0,0,0],s:e}],r=a.reduce((o,l)=>o+l.s[0]*l.s[1]*l.s[2],0),n=Math.cbrt(r/t.targetCount),m=a.map(o=>o.s.map(l=>Math.max(1,Math.floor(l/n))));this.n=m.reduce((o,[l,f,p])=>o+l*f*p,0),this.d=n,this.h=2*n,this.cell=this.h/(t.cellDiv??1),this.gridDim=i.map(o=>Math.ceil(o/this.cell)),this.numCells=this.gridDim[0]*this.gridDim[1]*this.gridDim[2];const z=new Float32Array(this.n*4);let h=0,b=12345;const A=()=>((b=b*1664525+1013904223>>>0)/4294967296-.5)*.02*n;a.forEach((o,l)=>{const[f,p,y]=m[l];for(let V=0;V<y;V++)for(let T=0;T<p;T++)for(let k=0;k<f;k++)z[h++]=o.o[0]+(k+.5)*n+A(),z[h++]=o.o[1]+(T+.5)*n+A(),z[h++]=o.o[2]+(V+.5)*n+A(),z[h++]=0}),this.initial=z;const{rho0:v,denom:S}=na(n,this.h);this.rho0=v,this.denom=S;const c=this.n*16,x=(o,l)=>{if(t.alloc){this.buffers[o]=t.alloc(o,Math.max(16,l),o==="pos"?this.initial:void 0);return}this.buffers[o]=s.createBuffer({label:o,size:Math.max(16,l),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})};for(const o of["pos","vel","pred","posS","velS","predS","predL"])x(o,c);x("foam",this.n*4),x("foamS",this.n*4),x("aniso",this.n*64),x("cellRank",this.n*8),x("cellStart",this.numCells*4),x("cellCount",this.numCells*4);const g=Math.ceil(this.numCells/Ee);x("blockSum",g*4),x("blockOff",g*4),this.hasWgsl=t.wgsl!==!1,this.upload=t.upload,this.hasWgsl&&(this.params=s.createBuffer({label:"simParams",size:hs,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));const d=typeof location<"u"?new URLSearchParams(location.search):new URLSearchParams,u=(o,l)=>d.get(o)?.split(",").map(Number)??l;if(Q.ta=u("fta",Q.ta),Q.ke=u("fke",Q.ke),d.has("fr")&&(Q.rate=Number(d.get("fr"))),d.has("fl")&&(Q.life=Number(d.get("fl"))),d.has("fdbg")&&(Q.debug=Number(d.get("fdbg"))),this.hasWgsl)for(const[o,l]of Object.entries(ct))this.passes[o]=this.makePass(o,ia(l),l.bindings,l.limit);if(this.hasWgsl)for(const o of We)this.passes[o.name]=this.makePass(o.name,o.source,o.bindings,o.limit);this.reset(),this.writeParams([0,0,0],[0,0,0],0,1/60)}makePass(s,t,i,e){const a=this.device.createShaderModule({label:s,code:t}),r=this.device.createComputePipeline({label:s,layout:"auto",compute:{module:a,entryPoint:"main"}}),n=[{binding:0,resource:{buffer:this.params}}];return i.forEach((m,z)=>n.push({binding:z+1,resource:{buffer:this.buffers[m.split(":")[0]]}})),{pipeline:r,bindGroup:this.device.createBindGroup({label:s,layout:r.getBindGroupLayout(0),entries:n}),limit:e}}reset(){if(this.upload){this.upload("pos",this.initial),this.upload("vel",new Float32Array(this.n*4)),this.upload("foam",new Float32Array(this.n));return}this.device.queue.writeBuffer(this.buffers.pos,0,this.initial),this.device.queue.writeBuffer(this.buffers.vel,0,new Float32Array(this.n*4)),this.device.queue.writeBuffer(this.buffers.foam,0,new Float32Array(this.n))}writeParams(s,t,i,e){const a=this.f32,r=this.u32,n=this.h,m=e/this.substeps;a.set(this.box,0),a[3]=n,a.set(this.gravity,4),a[7]=m,a.set(s,8),a[11]=.25,a.set(t,12),a[15]=i,r.set(this.gridDim,16),r[19]=this.n,a[20]=this.rho0,a[21]=this.epsRel*this.denom,a[22]=this.scorrRel/this.denom,a[23]=this.xsph,a[24]=315/(64*Math.PI*n**9),a[25]=45/(Math.PI*n**6),a[26]=Fs(.2*n,n),a[27]=.5*this.d,r[28]=this.numCells,a[29]=.5*n/m*4,a[30]=.5*this.d,a[31]=this.cell,a[32]=this.omega,a[33]=this.vorticity,a[34]=this.pumpTop,a.set(this.obstacle,36),a.set(this.pump,40);const z=Math.min(this.colliders.length,16);r[44]=z;for(let h=0;h<z;h++)a.set(this.colliders[h],48+12*h);this.params&&this.device.queue.writeBuffer(this.params,0,this.paramData)}schedule(){const s=[];for(let t=0;t<this.substeps;t++){s.push("predict","clear","count","scanReduce","scanBlocks","scanApply","scatter","scatterFoam");for(let i=0;i<this.iterations;i++)s.push("lambda","delta");s.push("velUpdate","final")}return s}dispatch(s,t){const i=this.passes[t],e=i.limit==="one"?1:i.limit==="b"?Math.ceil(this.numCells/Ee):Math.ceil((i.limit==="p"?this.n:this.numCells)/128);s.setPipeline(i.pipeline),s.setBindGroup(0,i.bindGroup),s.dispatchWorkgroups(e)}encodeAniso(s){if(this.posSorted){this.dispatch(s,"aniso");return}for(const t of["copyPred","clear","count","scanReduce","scanBlocks","scanApply","scatter","anisoS"])this.dispatch(s,t)}posSorted=!0;encode(s){for(const t of this.schedule())this.dispatch(s,t)}encodeProfiled(s,t){for(const i of this.schedule()){const e=s.beginComputePass({timestampWrites:t.slot("sim."+i)});this.dispatch(e,i),e.end()}}};function Fs(s,t){const i=t*t-s*s;return i>0?315/(64*Math.PI*t**9)*i*i*i:0}function na(s,t){const i=Math.ceil(t/s);let e=0;const a=[];for(let n=-i;n<=i;n++)for(let m=-i;m<=i;m++)for(let z=-i;z<=i;z++){const h=z*s,b=m*s,A=n*s,v=Math.hypot(h,b,A);if(!(v>=t)&&(e+=Fs(v,t),v>0)){const S=-45/(Math.PI*t**6)*(t-v)**2/v;a.push([S*h,S*b,S*A])}}let r=0;for(const n of a)r+=(n[0]**2+n[1]**2+n[2]**2)/(e*e);return{rho0:e,denom:r}}var{Fn:se,If:_,Loop:ke,atomicAdd:oa,atomicStore:la,clamp:_e,floor:fs,instanceIndex:Te,invocationLocalIndex:Et,ivec3:Ke,select:ve,storage:ca,uint:$,uniform:Ae,uvec2:da,vec4:qe,workgroupArray:Ft,workgroupBarrier:He,workgroupId:gt,uniformArray:ua,vec3:J,float:ae,int:Be,length:ge,normalize:ha,dot:Pe,cross:xt,abs:fa,exp:pa,max:at,min:ps,sqrt:bt,Continue:ma}=ft,ms={pos:["vec4",4,"f"],vel:["vec4",4,"f"],pred:["vec4",4,"f"],posS:["vec4",4,"f"],velS:["vec4",4,"f"],predS:["vec4",4,"f"],predL:["vec4",4,"f"],foam:["float",1,"f"],foamS:["float",1,"f"],aniso:["vec4",4,"f"],cellRank:["uvec2",2,"u"],cellStart:["uint",1,"u"],cellCount:["uint",1,"u"],blockSum:["uint",1,"u"],blockOff:["uint",1,"u"]},va=class{renderer;shared;attrs={};constructor(s,t=!0){this.renderer=s,this.shared=t}alloc=(s,t,i)=>{const[,e,a]=ms[s],r=Math.max(1,Math.ceil(t/4/e)),n=a==="f"?new Float32Array(r*e):new Uint32Array(r*e);i&&n.set(i);const m=s==="pos"||s==="foam"?new Ut(n,e):new ht(n,e);if(this.attrs[s]=m,!this.shared)return;const z=this.renderer.backend;return z.createStorageAttribute(m),z.get(m).buffer};live=!1;upload=(s,t)=>{if(!this.live)return;const i=this.attrs[s];i.array.set(t),i.needsUpdate=!0};node(s){const[t,i]=ms[s],e=this.attrs[s];return ca(e,t,e.array.length/i)}},ga=class{sim;bufs;kernels={};buffers;forces=[];sdfs=[];time=Ae(0);dt=Ae(0);n=Ae(0,"uint");numCells=Ae(0,"uint");cell=Ae(0);gx=Ae(0,"uint");gy=Ae(0,"uint");gz=Ae(0,"uint");numColliders=Ae(0,"uint");pv=Array.from({length:60},()=>new Qs);pa=ua(this.pv,"vec4");constructor(s,t){this.sim=s,this.bufs=t,this.buffers=t;const i=t,{n:e,numCells:a}=s,r=h=>i.node(h),n=this;{const h=r("posS"),b=r("predS"),A=r("velS");this.kernels.velUpdate=se(()=>{const v=Te;_(v.lessThan(n.n),()=>{const S=A.element(v);S.assign(qe(b.element(v).xyz.sub(h.element(v).xyz).div(n.dt),S.w))})})().compute(e,[128])}{const h=r("cellCount").toAtomic();this.kernels.clear=se(()=>{const b=Te;_(b.lessThan(n.numCells),()=>{la(h.element(b),$(0))})})().compute(a,[128])}{const h=r("pred"),b=r("cellRank"),A=r("cellCount").toAtomic();this.kernels.count=se(()=>{const v=Te;_(v.lessThan(n.n),()=>{const S=_e(Ke(fs(h.element(v).xyz.div(n.cell))),Ke(0),Ke(n.gx,n.gy,n.gz).sub(1)),c=$(S.x).add(n.gx.mul($(S.y).add(n.gy.mul($(S.z))))).toVar();b.element(v).assign(da(c,oa(A.element(c),$(1))))})})().compute(e,[128])}const m=Math.ceil(a/Ee);{const h=r("cellCount"),b=r("blockSum"),A=Ft("uint",256);this.kernels.scanReduce=se(()=>{const v=Et,S=gt.x.mul(Ee).add(v.mul(4)),c=$(0).toVar();ke(4,({i:g})=>{const d=S.add($(g));_(d.lessThan(n.numCells),()=>{c.addAssign(h.element(d))})}),A.element(v).assign(c),He();const x=$(128).toVar();ke(x.greaterThan(0),()=>{_(v.lessThan(x),()=>{A.element(v).addAssign(A.element(v.add(x)))}),He(),x.shiftRightAssign(1)}),_(v.equal(0),()=>{b.element(gt.x).assign(A.element($(0)))})})().compute(m*256,[256])}const z=(h,b)=>{const A=$(1).toVar();ke(A.lessThan(256),()=>{const v=$(0).toVar();_(b.greaterThanEqual(A),()=>{v.assign(h.element(b.sub(A)))}),He(),h.element(b).addAssign(v),He(),A.shiftLeftAssign(1)})};{const h=r("blockSum"),b=r("blockOff"),A=Ft("uint",256),v=m,S=Math.ceil(v/256);this.kernels.scanBlocks=se(()=>{const c=Et,x=c.mul(S),g=x.add(S).min(v),d=$(0).toVar(),u=x.toVar();ke(u.lessThan(g),()=>{d.addAssign(h.element(u)),u.addAssign(1)}),A.element(c).assign(d),He(),z(A,c);const o=ve(c.greaterThan(0),A.element(c.sub(1).max(0)),$(0)).toVar();u.assign(x),ke(u.lessThan(g),()=>{b.element(u).assign(o),o.addAssign(h.element(u)),u.addAssign(1)})})().compute(256,[256])}{const h=r("cellCount"),b=r("blockOff"),A=r("cellStart"),v=Ft("uint",256);this.kernels.scanApply=se(()=>{const S=Et,c=gt.x.mul(Ee).add(S.mul(4)).toVar(),x=ve(c.lessThan(n.numCells),h.element(c),$(0)).toVar(),g=ve(c.add(1).lessThan(n.numCells),h.element(c.add(1)),$(0)).toVar(),d=ve(c.add(2).lessThan(n.numCells),h.element(c.add(2)),$(0)).toVar(),u=ve(c.add(3).lessThan(n.numCells),h.element(c.add(3)),$(0)).toVar();v.element(S).assign(x.add(g).add(d).add(u)),He(),z(v,S);const o=b.element(gt.x).toVar();_(S.greaterThan(0),()=>{o.addAssign(v.element(S.sub(1)))});const l=(f,p)=>{_(c.add(f).lessThan(n.numCells),()=>{A.element(c.add(f)).assign(o)}),o.addAssign(p)};l(0,x),l(1,g),l(2,d),l(3,u)})().compute(m*256,[256])}this.buildSolver()}helpers(){const s=this,t=this.pa,i=g=>t.element(g),e=i(0).w,a=i(5).x,r=i(6).x,n=i(6).y,m=i(6).w,z=se(([g])=>{const d=e.mul(e).sub(g);return r.mul(d).mul(d).mul(d)}),h=se(([g])=>{const d=g.mul($(747796405)).add($(2891336453)).toVar();return d.assign(d.shiftRight(d.shiftRight($(28)).add($(4))).bitXor(d).mul($(277803737))),d.shiftRight($(22)).bitXor(d)}).setLayout({name:"hash",type:"uint",inputs:[{name:"x",type:"uint"}]}),b=se(([g])=>{const d=h(g).toVar(),u=h(d).toVar(),o=h(u).toVar();return J(ae(d),ae(u),ae(o)).div(4294967295).mul(2).sub(1)}).setLayout({name:"hash3",type:"vec3",inputs:[{name:"x",type:"uint"}]}),A=se(([g,d,u,o])=>{const l=J(0).toVar();return _(d.lessThan(e.mul(1e-5)),()=>{const f=ha(b(h(ps(u,o)).bitXor(at(u,o))).add(J(.001)));l.assign(n.negate().mul(e).mul(e).mul(ve(u.lessThan(o),f,f.negate())))}).Else(()=>{const f=e.sub(d);l.assign(n.negate().mul(f).mul(f).div(d).mul(g))}),l}),v=(g,d)=>{const u=xt(g.xyz,d).mul(2);return d.add(g.w.mul(u)).add(xt(g.xyz,u))},S=se(([g,d])=>{const u=J(m).add(b(d.bitXor($(2654435769))).mul(.5).add(.5).mul(m.mul(.5))).toVar(),o=_e(g,u,i(0).xyz.sub(u)).toVar(),l=i(9);_(l.w.greaterThan(0),()=>{const f=o.sub(l.xyz).toVar(),p=ge(f),y=l.w.add(u.x);_(p.lessThan(y),()=>{o.assign(l.xyz.add(ve(p.greaterThan(1e-6),f.div(p),J(0,1,0)).mul(y)))})}),ke({start:$(0),end:s.numColliders,type:"uint",name:"k"},({k:f})=>{const p=t.element($(12).add(f.mul(3))).toVar(),y=t.element($(13).add(f.mul(3))).toVar(),V=t.element($(14).add(f.mul(3))).toVar(),T=u.x;_(p.w.equal(1),()=>{const k=o.sub(p.xyz).toVar(),w=ge(k),M=y.x.add(T);_(w.lessThan(M),()=>{o.assign(p.xyz.add(ve(w.greaterThan(1e-6),k.div(w),J(0,1,0)).mul(M)))})}).Else(()=>{const k=v(qe(V.xyz.negate(),V.w),o.sub(p.xyz)).toVar(),w=y.xyz.add(J(T)).toVar(),M=w.sub(fa(k)).toVar();_(M.x.greaterThan(0).and(M.y.greaterThan(0)).and(M.z.greaterThan(0)),()=>{const j=k.toVar();_(M.x.lessThanEqual(M.y).and(M.x.lessThanEqual(M.z)),()=>{j.x.assign(ve(k.x.greaterThanEqual(0),w.x,w.x.negate()))}).ElseIf(M.y.lessThanEqual(M.z),()=>{j.y.assign(ve(k.y.greaterThanEqual(0),w.y,w.y.negate()))}).Else(()=>{j.z.assign(ve(k.z.greaterThanEqual(0),w.z,w.z.negate()))}),o.assign(p.xyz.add(v(V,j)))})})});for(const f of s.sdfs){const p=m.mul(.5),y=ae(f(o,s.time)).toVar();_(y.lessThan(u.x),()=>{const V=J(p,0,0),T=J(0,p,0),k=J(0,0,p),w=J(ae(f(o.add(V),s.time)).sub(ae(f(o.sub(V),s.time))),ae(f(o.add(T),s.time)).sub(ae(f(o.sub(T),s.time))),ae(f(o.add(k),s.time)).sub(ae(f(o.sub(k),s.time)))).toVar(),M=ge(w).toVar();_(M.greaterThan(1e-9),()=>{o.subAssign(w.div(M).mul(y.sub(u.x)))})})}return o});return{v:i,h:e,rho0:a,Wpoly6:z,gradSpiky:A,clampBox:S,cellCoord:g=>_e(Ke(fs(g.div(i(7).w))),Ke(0),Ke(s.gx,s.gy,s.gz).sub(1)),cellIndex:(g,d,u)=>$(g).add(s.gx.mul($(d).add(s.gy.mul($(u)))))}}neighbors(s,t,i,e,a){const r=this,n=Math.round(this.sim.h/this.sim.cell),m=s.cellCoord(e).toVar(),z=at(m.x.sub(n),Be(0)).toVar(),h=ps(m.x.add(n),Be(r.gx).sub(1)).toVar();ke({start:Be(-n),end:Be(n),condition:"<=",type:"int",name:"dz"},({dz:b})=>{ke({start:Be(-n),end:Be(n),condition:"<=",type:"int",name:"dy"},({dy:A})=>{const v=m.y.add(A).toVar(),S=m.z.add(b).toVar();_(v.lessThan(0).or(S.lessThan(0)).or(v.greaterThanEqual(Be(r.gy))).or(S.greaterThanEqual(Be(r.gz))),()=>{ma()});const c=s.cellIndex(z,v,S).toVar(),x=s.cellIndex(h,v,S).toVar();ke({start:t.element(c).toVar(),end:t.element(x).add(i.element(x)).toVar(),type:"uint",name:"j"},({j:g})=>{a(g)})})})}buildSolver(){const s=this,t=this.bufs,i=this.sim.n,e=h=>t.node(h),a=this.helpers(),{v:r,h:n,rho0:m}=a,z=r(1).w;{const h=e("pos"),b=e("vel"),A=e("pred");this.kernels.predict=se(()=>{const v=Te;_(v.lessThan(s.n),()=>{const S=h.element(v).xyz.toVar(),c=b.element(v).xyz.add(r(1).xyz.mul(z)).toVar();if(s.forces.length){const d=c.toVar();for(const u of s.forces)c.addAssign(J(u(S,d,s.time)).mul(z))}_(r(3).w.greaterThan(0),()=>{const d=ge(S.sub(r(2).xyz)).toVar();_(d.lessThan(r(2).w),()=>{const u=ae(1).sub(d.div(r(2).w));c.assign(js(c,r(3).xyz,_e(u.mul(u).mul(r(3).w),0,1)))})});const x=r(10);_(x.w.greaterThan(0).and(S.y.lessThan(r(8).z)).and(ge(S.xz.sub(x.xy)).lessThan(x.z)),()=>{c.assign(J(c.x.mul(.8),at(c.y,x.w),c.z.mul(.8)))});const g=ge(c).toVar();_(g.greaterThan(r(7).y),()=>{c.mulAssign(r(7).y.div(g))}),b.element(v).assign(qe(c,b.element(v).w)),A.element(v).assign(qe(a.clampBox(S.add(c.mul(z)),v),0))})})().compute(i,[128])}{const h=e("pos"),b=e("vel"),A=e("pred"),v=e("cellRank"),S=e("cellStart"),c=e("posS"),x=e("velS"),g=e("predS"),d=e("foam"),u=e("foamS");this.kernels.scatter=se(()=>{const o=Te;_(o.lessThan(s.n),()=>{const l=v.element(o).toVar(),f=S.element(l.x).add(l.y).toVar();c.element(f).assign(h.element(o)),x.element(f).assign(b.element(o)),g.element(f).assign(A.element(o))})})().compute(i,[128]),this.kernels.scatterFoam=se(()=>{const o=Te;_(o.lessThan(s.n),()=>{const l=v.element(o).toVar();u.element(S.element(l.x).add(l.y)).assign(d.element(o))})})().compute(i,[128])}{const h=e("predS"),b=e("cellStart"),A=e("cellCount"),v=e("predL");this.kernels.lambda=se(()=>{const S=Te;_(S.lessThan(s.n),()=>{const c=h.element(S).xyz.toVar(),x=n.mul(n).toVar(),g=ae(0).toVar(),d=J(0).toVar(),u=ae(0).toVar();this.neighbors(a,b,A,c,l=>{const f=c.sub(h.element(l).xyz).toVar(),p=Pe(f,f).toVar();_(p.lessThan(x),()=>{g.addAssign(a.Wpoly6(p)),_(l.notEqual(S),()=>{const y=a.gradSpiky(f,bt(p),S,l).div(m).toVar();d.addAssign(y),u.addAssign(Pe(y,y))})})});const o=at(g.div(m).sub(1),0);v.element(S).assign(qe(c,o.negate().div(u.add(Pe(d,d)).add(r(5).y))))})})().compute(i,[128])}{const h=e("predL"),b=e("cellStart"),A=e("cellCount"),v=e("predS");this.kernels.delta=se(()=>{const S=Te;_(S.lessThan(s.n),()=>{const c=h.element(S).toVar(),x=c.xyz.toVar(),g=c.w.toVar(),d=n.mul(n).toVar(),u=J(0).toVar();this.neighbors(a,b,A,x,l=>{_(l.notEqual(S),()=>{const f=h.element(l).toVar(),p=x.sub(f.xyz).toVar(),y=Pe(p,p).toVar();_(y.lessThan(d),()=>{const V=a.Wpoly6(y).div(r(6).z).toVar(),T=V.mul(V).toVar(),k=r(5).z.negate().mul(T).mul(T);u.addAssign(g.add(f.w).add(k).mul(a.gradSpiky(p,bt(y),S,l)))})})}),u.mulAssign(r(8).x.div(m));const o=ge(u).toVar();_(o.greaterThan(r(7).z),()=>{u.mulAssign(r(7).z.div(o))}),v.element(S).assign(qe(a.clampBox(x.add(u),S),0))})})().compute(i,[128])}{if(Q.debug)throw new Error("TSL solver: foam debug modes (fdbg) are WGSL-only");const h=e("predS"),b=e("velS"),A=e("cellStart"),v=e("cellCount"),S=e("foamS"),c=e("pos"),x=e("vel"),g=e("foam"),[d,u]=Q.ta,[o,l]=Q.ke;this.kernels.final=se(()=>{const f=Te;_(f.lessThan(s.n),()=>{const p=h.element(f).xyz.toVar(),y=b.element(f).xyz.toVar(),V=n.mul(n).toVar(),T=b.element(f).w.toVar(),k=J(0).toVar(),w=J(0).toVar(),M=J(0).toVar(),j=a.Wpoly6(ae(0)).toVar(),B=Pe(y,y).mul(.5).greaterThan(o).toVar(),q=ae(0).toVar(),R=r(8).y;this.neighbors(a,A,v,p,G=>{_(G.notEqual(f),()=>{const X=p.sub(h.element(G).xyz).toVar(),ue=Pe(X,X).toVar();_(ue.lessThan(V),()=>{const W=b.element(G).toVar(),D=W.xyz.sub(y).toVar(),K=a.Wpoly6(ue).toVar();k.addAssign(D.mul(K)),j.addAssign(K);const ne=ge(D).toVar();_(B.and(ne.greaterThan(1e-6)),()=>{const H=bt(ue).toVar();q.addAssign(ne.mul(ae(1).sub(Pe(D.negate().div(ne),X.div(at(H,1e-6))))).mul(ae(1).sub(H.div(n))))}),_(R.greaterThan(0),()=>{const H=a.gradSpiky(X,bt(ue),f,G).toVar();w.addAssign(xt(H,D)),M.addAssign(W.w.sub(T).mul(H))})})})}),w.divAssign(m);const E=y.add(r(5).w.mul(k).div(m)).toVar();_(R.greaterThan(0),()=>{const G=ge(M).toVar();_(G.greaterThan(1e-9),()=>{E.addAssign(z.mul(R).mul(xt(M.div(G),w)))})});const I=ge(E).toVar();_(I.greaterThan(r(7).y),()=>{E.mulAssign(r(7).y.div(I))}),x.element(f).assign(qe(E,ge(w)));const L=Pe(E,E).mul(.5).toVar(),N=_e(q.sub(d).div(u-d),0,1).mul(_e(L.sub(o).div(l-o),0,1));g.element(f).assign(_e(S.element(f).mul(pa(z.negate().div(Q.life))).add(z.mul(Q.rate).mul(N)),0,1)),c.element(f).assign(qe(p,j.div(m)))})})().compute(i,[128])}}rebuild(){this.buildSolver()}syncParams(){const s=new Float32Array(this.sim.paramData),t=new Uint32Array(this.sim.paramData);this.dt.value=s[7],this.gx.value=t[16],this.gy.value=t[17],this.gz.value=t[18],this.n.value=t[19],this.numCells.value=t[28],this.cell.value=s[31],this.numColliders.value=t[44];for(let i=0;i<this.pv.length;i++)this.pv[i].fromArray(s,4*i)}},xa=class extends Error{name="FluidUnsupportedError"},vs=class Vt{renderer3;sim;count;spacing;positions;foam;foamTarget;get device(){return this.renderer3.backend.device}wgsl;target;paused=!1;profiler;tsl;tslKernels=new Set;renderer;constructor(t,i,e,a,r,n,m){this.renderer3=t,this.foam=n,this.foamTarget=m,this.wgsl=i,this.sim=e,this.count=e.n,this.spacing=e.d,this.positions=a,this.target=r}static async isSupported(t){return await t.init(),t.backend.isWebGPUBackend===!0}static async create(t,i={}){await t.init();const e=t.backend;if(!Vt.isSupported(t))throw new xa("particle-fluids needs the WebGPU backend; three.js is on its WebGL2 fallback");const a=i.box??[2,1.4,1],r={targetCount:i.count??32768,box:a,block:[.75,1.1,1],blocks:i.blocks,substeps:i.substeps??2,iterations:i.iterations??2,cellDiv:2},n=(i.solver??"tsl")==="tsl",m=!n||!!i.withReference||!!i.wgslPasses,z=n?new va(t,m):void 0;z&&(r.alloc=z.alloc,i.withReference||(r.wgsl=!1,r.upload=z.upload));const h=new ra(m?e.device:void 0,r);let b;if(z){const A=z.attrs.pos,v=z.attrs.foam;b=new Vt(t,m,h,A,h.buffers.pos,v,h.buffers.foam)}else{const A=new Ut(h.n,4);e.createStorageAttribute(A);const v=e.get(A).buffer;if(!v)throw new Error("three.js did not allocate the storage attribute");const S=new Ut(h.n,1);e.createStorageAttribute(S),b=new Vt(t,!0,h,A,v,S,e.get(S).buffer)}return z&&(b.tsl=new ga(h,z),b.tslKernels=new Set(Object.keys(b.tsl.kernels)),b.renderer=t),b.copyOut(),b}frame=null;gravity=new de(0,-9.81,0);colliders=[];addSphereCollider(t,i){return this.add({object:t,kind:"sphere",size:new de(i,i,i)})}addBoxCollider(t,i){const e=Array.isArray(i)?new de(...i):i.clone();return this.add({object:t,kind:"box",size:e})}time=0;addForce(t){return this.needTsl("addForce").forces.push(t),this.tsl.rebuild(),t}removeForce(t){const i=this.needTsl("removeForce"),e=i.forces.indexOf(t);e>=0&&(i.forces.splice(e,1),i.rebuild())}addSdfCollider(t){return this.needTsl("addSdfCollider").sdfs.push(t),this.tsl.rebuild(),t}removeSdfCollider(t){const i=this.needTsl("removeSdfCollider"),e=i.sdfs.indexOf(t);e>=0&&(i.sdfs.splice(e,1),i.rebuild())}needTsl(t){if(!this.tsl)throw new Error(`${t} needs the TSL solver (FluidSimulation.create with solver: 'tsl', the default)`);return this.tsl}removeCollider(t){this.colliders=this.colliders.filter(i=>i!==t)}add(t){if(this.colliders.length>=16)throw new Error("at most 16 colliders");return this.colliders.push(t),t}syncColliders(){const t=new Re,i=new cs;this.frame&&(this.frame.updateWorldMatrix(!0,!1),t.copy(this.frame.matrixWorld).invert(),this.frame.getWorldQuaternion(i));const e=this.gravity.clone().applyQuaternion(i.clone().invert());this.sim.gravity=[e.x,e.y,e.z];const a=new de,r=new cs,n=new de,m=new de(1,1,1);this.frame&&this.frame.getWorldScale(m),this.sim.colliders=this.colliders.map(z=>{z.object.updateWorldMatrix(!0,!1),z.object.matrixWorld.decompose(a,r,n),a.applyMatrix4(t),r.premultiply(i.clone().invert());const h=new Float32Array(12);return h.set([a.x,a.y,a.z,z.kind==="sphere"?1:2],0),z.kind==="sphere"?h[4]=z.size.x/m.x:h.set([.5*z.size.x*n.x/m.x,.5*z.size.y*n.y/m.y,.5*z.size.z*n.z/m.z],4),h.set([r.x,r.y,r.z,r.w],8),h})}reset(){this.sim.reset(),this.copyOut(),this.time=0}step(t=1/60){if(this.paused)return;if(this.syncColliders(),this.sim.writeParams([0,0,0],[0,0,0],0,Math.min(t,1/30)),this.time+=Math.min(t,1/30),this.tsl&&(this.tsl.time.value=this.time),this.tsl&&(this.tslKernels.size||!this.sim.hasWgsl)){this.stepMixed();return}const i=this.device.createCommandEncoder({label:"fluid.step"}),e=this.profiler?.slot("sim"),a=i.beginComputePass({label:"fluid.sim",...e?{timestampWrites:e}:{}});this.sim.encode(a),a.end(),this.target!==this.sim.buffers.pos&&(i.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),i.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4)),this.device.queue.submit([i.finish()])}stepMixed(){const t=this.tsl,i=this.renderer;t.syncParams();let e=null,a=null,r=[];const n=()=>{e&&(a.end(),this.device.queue.submit([e.finish()]),e=null,a=null)},m=()=>{r.length&&(i.compute(r),r=[],t.buffers.live=!0)};for(const z of this.sim.schedule()){if((this.tslKernels.has(z)||!this.sim.hasWgsl)&&t.kernels[z]){n(),r.push(t.kernels[z]);continue}m(),e||(e=this.device.createCommandEncoder({label:"fluid.step"}),a=e.beginComputePass({label:"fluid.sim"})),this.sim.dispatch(a,z)}n(),m()}copyOut(t=!1){if(this.target===this.sim.buffers.pos)return;const i=this.device.createCommandEncoder();i.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),t&&i.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4),this.device.queue.submit([i.finish()])}},{Fn:xe,If:De,Discard:Ht,float:Ve,uint:_t,int:Z,vec2:yt,vec3:jt,vec4:re,uniform:te,storage:Mt,attribute:Rt,varying:$e,instanceIndex:Qt,dot:Je,sqrt:dt,clamp:gs,exp:ba,abs:Ie,select:ie,determinant:zt,mat2:wt,dFdx:xs,dFdy:bs,min:ya,max:It}=ft,za=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);function Jt(s){const t=new Js;return t.setAttribute("corner",new Kt(za,2)),t.setAttribute("position",new Kt(new Float32Array(18),3)),t.instanceCount=s,t}function ut(s,t){const i=new Bt(s,t);return i.frustumCulled=!1,i}var Zt=s=>{s.blending=Zs,s.blendSrc=s.blendDst=s.blendSrcAlpha=s.blendDstAlpha=ea,s.transparent=!0,s.depthTest=s.depthWrite=!1},es=new Ks,wa=class{view=te(new Re);proj=te(new Re);radius=te(0);spray=te(.3);depthScene=new lt;thickScene=new lt;geo;constructor(s,t){const i=this;this.geo=Jt(t);const e=Mt(s,"vec4",t).toReadOnly().element(Qt),a=$e(Rt("corner","vec2"),"vUv"),r=$e(i.view.mul(re(e.xyz,1)).xyz,"vCenter"),n=xe(()=>{const A=re(2,2,2,1).toVar();return De(e.w.greaterThanEqual(i.spray),()=>{const v=i.view.mul(re(e.xyz,1)).xyz.add(jt(Rt("corner","vec2").mul(i.radius),0));A.assign(i.proj.mul(re(v,1)))}),A})(),m=Je(a,a),z=()=>{const A=new Tt;return A.vertexNode=n,A.side=St,A},h=z();h.fragmentNode=xe(()=>{De(m.greaterThan(1),()=>{Ht()});const A=jt(a,dt(Ve(1).sub(m)));return re(r.add(A.mul(i.radius)).z.negate(),0,0,1)})(),h.depthNode=xe(()=>{const A=jt(a,dt(Ve(1).sub(m))),v=i.proj.mul(re(r.add(A.mul(i.radius)),1));return v.z.div(v.w)})(),h.depthFunc=Bs,h.blending=Ps,this.depthScene.add(ut(this.geo,h));const b=z();b.fragmentNode=xe(()=>(De(m.greaterThan(1),()=>{Ht()}),re(dt(Ve(1).sub(m)).mul(2).mul(i.radius),0,0,1)))(),Zt(b),this.thickScene.add(ut(this.geo,b))}},ka=class{L=te(new de);u=te(new de);v=te(new de);box=te(new de);o=te(new Ce);ext=te(new Ce);fsize=te(new Ce);radius=te(0);sMax=te(0);sRange=te(1);spray=te(.3);splat=te(1);nx=te(0,"uint");ny=te(0,"uint");depthScene=new lt;splatScene=new lt;meshScene=new lt;constructor(s,t,i,e,a){const r=this,n=-1e9;{const d=Mt(s,"vec4",t).toReadOnly().element(Qt),u=Rt("corner","vec2"),o=$e(u,"vUv"),l=$e(Je(d.xyz,r.L),"vS"),f=new Tt;f.vertexNode=xe(()=>{const p=re(2,2,2,1).toVar();return De(d.w.greaterThanEqual(r.spray),()=>{const y=yt(Je(d.xyz,r.u),Je(d.xyz,r.v)).add(u.mul(r.radius)).sub(r.o).div(r.ext);p.assign(re(y.x.mul(2).sub(1),Ve(1).sub(y.y.mul(2)),.5,1))}),p})(),f.fragmentNode=re(0),f.depthNode=xe(()=>{const p=Je(o,o);De(p.greaterThan(1),()=>{Ht()});const y=l.add(r.radius.mul(dt(Ve(1).sub(p))));return gs(r.sMax.sub(y).div(r.sRange),0,1)})(),f.depthFunc=Bs,f.blending=Ps,f.side=St,f.colorWrite=!1,this.depthScene.add(ut(Jt(t),f))}const m=a[0]*a[1],z=Mt(i,"float",m).toReadOnly(),h=Mt(e,"vec4",m).toReadOnly(),b=(d,u)=>d.greaterThanEqual(0).and(u.greaterThanEqual(0)).and(d.lessThan(Z(r.nx))).and(u.lessThan(Z(r.ny))),A=(d,u)=>_t(u).mul(r.nx).add(_t(d)),v=(d,u)=>ie(b(d,u),z.element(ie(b(d,u),A(d,u),_t(0))),Ve(n)),S=(d,u)=>h.element(A(d,u)),c=(d,u)=>{const o=ie(d.x.lessThan(0).and(u.x.lessThan(0)),d.x.div(u.x),Ve(0)).toVar(),l=ie(d.y.lessThan(0).and(u.z.lessThan(0)),d.y.div(u.z),Ve(0)).toVar(),f=It(o,l).toVar(),p=yt(d).toVar();return De(f.greaterThan(0),()=>{const y=jt(d.x,0,d.y).sub(u.mul(f)).toVar();De(o.greaterThanEqual(l),()=>{p.assign(yt(y.y.negate(),y.z))}).Else(()=>{p.assign(yt(y.x,y.y.negate()))})}),p},x=d=>c(d,r.L.negate()),g=d=>{const u=d.add(r.box.y).div(r.box.xz.add(r.box.y));return re(u.x.mul(2).sub(1),Ve(1).sub(u.y.mul(2)),0,1)};{const d=Rt("corner","vec2"),u=Qt,o=Z(u.mod(r.nx)),l=Z(u.div(r.nx)),f=(k,w)=>{const M=S(k,w);return ie(v(k,w).greaterThan(n),M.xy,x(M.zw))},p=xe(()=>{const k=S(o,l).toVar(),w=f(o,l).toVar(),M=ie(o.add(1).lessThan(Z(r.nx)),S(o.add(1),l).zw,S(o.sub(1),l).zw),j=ie(l.add(1).lessThan(Z(r.ny)),S(o,l.add(1)).zw,S(o,l.sub(1)).zw),B=r.fsize.div(r.box.xz.add(r.box.y)),q=Ie(zt(wt(M.sub(k.zw).mul(B),j.sub(k.zw).mul(B)))).toVar(),R=ie(o.add(1).lessThan(Z(r.nx)),o.add(1),o.sub(1)),E=ie(l.add(1).lessThan(Z(r.ny)),l.add(1),l.sub(1)),I=Ie(zt(wt(f(R,l).sub(w).mul(B),f(o,E).sub(w).mul(B))));return re(w,q,r.splat.mul(gs(dt(I.div(It(q,1e-6))),.5,2.5)).toVar())})(),y=$e(p,"vSplat");y.w.mul(3);const V=new Tt;V.vertexNode=xe(()=>re(g(p.xy).xy.add(d.mul(p.w.mul(3)).div(r.fsize).mul(2)),0,1))();const T=$e(d.mul(p.w.mul(3)),"vD");V.fragmentNode=xe(()=>{const k=y.w.mul(y.w),w=ba(Je(T,T).negate().div(k.mul(2))).div(k.mul(6.2831853));return re(y.z.mul(w),0,0,0)})(),Zt(V),V.side=St,this.splatScene.add(ut(Jt(m),V))}{const d=(a[0]-1)*(a[1]-1),u=new Xt;u.setAttribute("position",new Kt(new Float32Array(d*6*3),3));const o=Wt,l=new Tt,f=xe(()=>{const y=o.div(3),V=o.mod(3),T=y.div(2),k=Z(T.mod(r.nx.sub(1))),w=Z(T.div(r.nx.sub(1))),M=y.mod(2).equal(1),j=ie(M,Z(1),Z(0)),B=Z(0),q=Z(1),R=ie(M,Z(1),Z(0)),E=Z(0),I=Z(1),L=v(k.add(j),w.add(B)).toVar(),N=v(k.add(q),w.add(R)).toVar(),G=v(k.add(E),w.add(I)).toVar(),X=L.greaterThan(n).and(N.greaterThan(n)).and(G.greaterThan(n)).and(Ie(L.sub(N)).lessThan(r.radius.mul(4))).and(Ie(N.sub(G)).lessThan(r.radius.mul(4))).and(Ie(G.sub(L)).lessThan(r.radius.mul(4))),ue=ie(V.equal(0),j,ie(V.equal(1),q,E)),W=ie(V.equal(0),B,ie(V.equal(1),R,I)),D=S(k.add(ue),w.add(W)).toVar(),K=ie(X,D.xy,x(D.zw));return re(D.zw,K)})();l.vertexNode=g(f.zw);const p=$e(f,"vMesh");l.fragmentNode=xe(()=>{const y=Ie(zt(wt(xs(p.xy),bs(p.xy)))),V=Ie(zt(wt(xs(p.zw),bs(p.zw))));return re(ya(y.div(It(V,1e-12)),12),0,0,0)})(),Zt(l),l.side=St,this.meshScene.add(ut(u,l))}}},is=`
struct Cam {
  view: mat4x4f,
  proj: mat4x4f,
  invView: mat4x4f,
  eye: vec3f, radius: f32,
  boxSize: vec3f, mode: f32,
  lightDir: vec3f, thicknessScale: f32,
  absorb: vec3f, refractScale: f32,
  size: vec2f, focal: vec2f,
  filterRadius: f32, filterFalloff: f32, maxFilterPx: f32, filterMode: f32,
  lightDirView: vec3f, camDist: f32,
  nrfThreshold: f32, nrfClamp: f32, thickBlurPx: f32, sprayDensity: f32,
  normalSource: f32, caustics: f32, foam: f32, anisoScale: f32, // caustics: strength of the floor caustic map (0 = off); foam: 0/1; anisoScale: ellipsoid sprite size
  obstacle: vec4f, // sphere obstacle in the tank: centre, radius (0 = none)
  cfEdge: f32, _p0: f32, _p1: f32, _p2: f32, // cfEdge 1: curvature flow mirrors across slope-relative edges
}
@group(0) @binding(0) var<uniform> cam: Cam;

fn env(d: vec3f) -> vec3f {
  let up = max(d.y, 0.0);
  let sky = mix(vec3f(0.80, 0.86, 0.92), vec3f(0.22, 0.42, 0.78), pow(up, 0.6));
  let gnd = vec3f(0.32, 0.30, 0.27);
  var c = mix(gnd, sky, smoothstep(-0.03, 0.03, d.y));
  let s = max(dot(d, cam.lightDir), 0.0);
  c += vec3f(1.0, 0.95, 0.85) * (pow(s, 900.0) * 8.0 + pow(s, 12.0) * 0.18);
  return c;
}

struct FsIn { @builtin(position) pos: vec4f }
@vertex fn vsTri(@builtin(vertex_index) vi: u32) -> FsIn {
  let p = vec2f(f32((vi << 1u) & 2u), f32(vi & 2u));
  return FsIn(vec4f(p * 2.0 - 1.0, 0.0, 1.0));
}

// view-space position from pixel and linear eye depth
fn viewPos(px: vec2i, z: f32) -> vec3f {
  let ndc = vec2f((f32(px.x) + 0.5) / cam.size.x * 2.0 - 1.0, 1.0 - (f32(px.y) + 0.5) / cam.size.y * 2.0);
  return vec3f(ndc.x * z / cam.focal.x, ndc.y * z / cam.focal.y, -z);
}
`,Ta=`${is}
@group(0) @binding(1) var<storage, read> particles: array<vec4f>;
struct PV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f }
@vertex fn vsParticle(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> PV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  // spray (density ratio below the threshold) is not part of the surface: cull the quad
  if (q.w < cam.sprayDensity) { return PV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c); }
  let p = c + vec3f(uv * cam.radius, 0.0);
  return PV(cam.proj * vec4f(p, 1.0), uv, c);
}
struct DepthOut { @location(0) depth: f32, @builtin(frag_depth) fragDepth: f32 }
@fragment fn fsDepth(in: PV) -> DepthOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let n = vec3f(in.uv, sqrt(1.0 - r2));
  let p = in.center + n * cam.radius;
  let clip = cam.proj * vec4f(p, 1.0);
  return DepthOut(-p.z, clip.z / clip.w);
}
@fragment fn fsThickness(in: PV) -> @location(0) f32 {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  return 2.0 * sqrt(1.0 - r2) * cam.radius * cam.thicknessScale;
}

// Spray: the isolated particles culled above, drawn as small soft droplets over the composite.
// Occlusion is tested by hand against the scene depth and the raw fluid depth (no depth attachment).
@group(0) @binding(2) var sceneDepth: texture_depth_2d;
@group(0) @binding(3) var fluidDepth: texture_2d<f32>;
struct SV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f, @location(2) a: f32 }
@vertex fn vsSpray(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> SV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  if (q.w >= cam.sprayDensity) { return SV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c, 0.0); }
  let p = c + vec3f(uv * cam.radius * 0.45, 0.0);
  // sparser = more transparent, so lone stragglers read as fine mist rather than snowballs
  let a = 0.2 + 0.4 * clamp(q.w / cam.sprayDensity, 0.0, 1.0);
  return SV(cam.proj * vec4f(p, 1.0), uv, c, a);
}
@fragment fn fsSpray(in: SV) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let px = vec2i(in.pos.xy);
  let clip = cam.proj * vec4f(in.center, 1.0);
  if (clip.z / clip.w > textureLoad(sceneDepth, px, 0)) { discard; }
  let fz = textureLoad(fluidDepth, px, 0).r;
  // at or behind the surface: a straggler of the sheet, not airborne spray
  if (fz > 0.0 && -in.center.z > fz - cam.radius) { discard; }
  let n = vec3f(in.uv, sqrt(1.0 - r2));
  let lit = 0.75 + 0.25 * max(dot(n, cam.lightDirView), 0.0);
  return vec4f(vec3f(0.93, 0.96, 1.0) * lit, in.a * (1.0 - r2 * r2));
}

// Foam: particles with a foam amount (sim.ts, final) drawn as soft white patches where they lie at
// or just below the visible surface; deeper ones fade out.
@group(0) @binding(4) var<storage, read> foam: array<f32>;
const FOAM_SURF = vec2f(0.8, 0.95);
struct FV { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) center: vec3f, @location(2) a: f32 }
@vertex fn vsFoam(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> FV {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  // only near the free surface (density below the bulk: fewer neighbours); foam carried inside the
  // bulk (bubbles) stays hidden, else every face of the water turns white
  let a = smoothstep(0.2, 0.7, foam[ii]) * (1.0 - smoothstep(FOAM_SURF.x, FOAM_SURF.y, q.w)) * cam.foam;
  let c = (cam.view * vec4f(q.xyz, 1.0)).xyz;
  if (a <= 0.0 || q.w < cam.sprayDensity) { return FV(vec4f(2.0, 2.0, 2.0, 1.0), uv, c, 0.0); }
  let p = c + vec3f(uv * cam.radius * 3.2, 0.0);
  return FV(cam.proj * vec4f(p, 1.0), uv, c, a);
}
@fragment fn fsFoam(in: FV) -> @location(0) vec4f {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let px = vec2i(in.pos.xy);
  // the depth buffer also holds the fluid spheres (incl. this particle's own): test a point in
  // front of them, so only scene geometry (walls, ball) occludes; the fluid is handled below
  let clip = cam.proj * vec4f(in.center + vec3f(0.0, 0.0, 3.0 * cam.radius), 1.0);
  if (clip.z / clip.w > textureLoad(sceneDepth, px, 0)) { discard; }
  let fz = textureLoad(fluidDepth, px, 0).r;
  var vis = 1.0;
  // depth below the front-most sphere at this pixel; the raw sphere depth is bumpy by about a
  // radius, so the first radius counts as "at the surface" (else foam shows only between spheres)
  if (fz > 0.0) { vis = 1.0 - smoothstep(cam.radius, 4.0 * cam.radius, -in.center.z - cam.radius - fz); }
  let w = (1.0 - r2) * (1.0 - r2);
  return vec4f(vec3f(0.95, 0.97, 1.0), 0.35 * in.a * vis * w);
}`,_s=`
struct Ssm { gw: u32, gh: u32, cell: f32, jump: f32, dir: vec2i, sil: f32, silW: f32 }
@group(0) @binding(1) var<uniform> ssm: Ssm;
fn nodeIdx(i: i32, j: i32) -> u32 { return u32(j) * ssm.gw + u32(i); }
fn inGrid(i: i32, j: i32) -> bool { return i >= 0 && j >= 0 && i < i32(ssm.gw) && j < i32(ssm.gh); }
// view-space position of node (i, j) at eye depth z (as viewPos, but at the node's pixel corner)
fn nodePos(i: i32, j: i32, z: f32) -> vec3f { return pixPos(vec2f(f32(i), f32(j)) * ssm.cell, z); }
fn pixPos(px: vec2f, z: f32) -> vec3f {
  let ndc = vec2f(px.x / cam.size.x * 2.0 - 1.0, 1.0 - px.y / cam.size.y * 2.0);
  return vec3f(ndc.x * z / cam.focal.x, ndc.y * z / cam.focal.y, -z);
}
// Continuity (the module declares zin, the node depths being read). A step counts as a break only
// if it is much larger than the local slope: the smaller one-sided step at either end. Smooth but
// steep (grazing) surfaces stay connected; silhouettes, where one side is flat, are cut.
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return 0.0; } return zin[nodeIdx(i, j)]; }
fn slopeAt(i: i32, j: i32, d: vec2i) -> f32 {
  let z = zAt(i, j);
  let f = zAt(i + d.x, j + d.y); let b = zAt(i - d.x, j - d.y);
  var s = 1e9;
  if (f > 0.0) { s = min(s, abs(f - z)); }
  if (b > 0.0) { s = min(s, abs(b - z)); }
  return select(0.0, s, s < 1e8);
}
fn cont(a: vec2i, b: vec2i) -> bool {
  let za = zAt(a.x, a.y); let zb = zAt(b.x, b.y);
  if (za <= 0.0 || zb <= 0.0) { return false; }
  let d = b - a;
  return abs(zb - za) <= ssm.jump + 1.5 * max(slopeAt(a.x, a.y, d), slopeAt(b.x, b.y, d));
}
// Cell (ci, cj): corners k = 0..3 at (0,0) (1,0) (1,1) (0,1); edge k runs from corner k to k+1.
// Silhouette nodes live per node: .xy on its +x edge, .zw on its +y edge (pixel coordinates).
fn cornerOf(k: u32) -> vec2i { return array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(1, 1), vec2i(0, 1))[k & 3u]; }
fn filledC(c: vec2i, k: u32) -> bool { let p = c + cornerOf(k); return zAt(p.x, p.y) > 0.0; }
// node and component holding edge k of cell c
fn edgeSlot(c: vec2i, k: u32) -> vec3i {
  switch (k & 3u) {
    case 0u: { return vec3i(c, 0); }
    case 1u: { return vec3i(c + vec2i(1, 0), 1); }
    case 2u: { return vec3i(c + vec2i(0, 1), 0); }
    default: { return vec3i(c, 1); }
  }
}
fn hasCross(c: vec2i, k: u32) -> bool { return filledC(c, k) != filledC(c, k + 1u); }`,Aa=`${is}
${_s}
@group(0) @binding(2) var depthRaw: texture_2d<f32>;
@group(0) @binding(3) var<storage, read> zin: array<f32>;
@group(0) @binding(4) var<storage, read_write> zout: array<f32>;
@group(0) @binding(5) var<storage, read_write> nout: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> silOut: array<vec4f>;
@group(0) @binding(7) var<storage, read> silIn: array<vec4f>;

// 1. front-most depth of the pixels around the node
@compute @workgroup_size(8, 8)
fn init(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let c = vec2i(vec2f(g.xy) * ssm.cell);
  let r = i32(ceil(ssm.cell * 0.5));
  let dims = vec2i(textureDimensions(depthRaw)) - vec2i(1);
  var z = 1e9;
  for (var y = -r; y < r; y++) {
    for (var x = -r; x < r; x++) {
      let d = textureLoad(depthRaw, clamp(c + vec2i(x, y), vec2i(0), dims), 0).r;
      if (d > 0.0) { z = min(z, d); }
    }
  }
  zout[nodeIdx(i32(g.x), i32(g.y))] = select(0.0, z, z < 1e8);
}

// 2. one binomial (1 4 6 4 1)/16 pass along ssm.dir; neighbours that are empty or more than
//    ssm.jump away in depth are left out (and the weights renormalised)
@compute @workgroup_size(8, 8)
fn smoothNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zin[nodeIdx(i, j)];
  if (z <= 0.0) { zout[nodeIdx(i, j)] = 0.0; return; }
  // binomial weights; walk outwards on each side and stop at the first break
  var s = 6.0 * z; var ws = 6.0;
  for (var sgn = -1; sgn <= 1; sgn += 2) {
    let d = ssm.dir * sgn;
    let p1 = vec2i(i, j) + d;
    if (!cont(vec2i(i, j), p1)) { continue; }
    s += 4.0 * zAt(p1.x, p1.y); ws += 4.0;
    let p2 = p1 + d;
    if (!cont(p1, p2)) { continue; }
    s += zAt(p2.x, p2.y); ws += 1.0;
  }
  zout[nodeIdx(i, j)] = s / ws;
}

// 3. node normals: per axis the one-sided difference with the smaller depth change
fn side(i: i32, j: i32, di: i32, dj: i32, z: f32) -> vec3f {
  let p = nodePos(i, j, z);
  let zf = zAt(i + di, j + dj); let zb = zAt(i - di, j - dj);
  let okF = cont(vec2i(i, j), vec2i(i + di, j + dj));
  let okB = cont(vec2i(i, j), vec2i(i - di, j - dj));
  if (okF && (!okB || abs(zf - z) <= abs(zb - z))) { return nodePos(i + di, j + dj, zf) - p; }
  if (okB) { return p - nodePos(i - di, j - dj, zb); }
  return vec3f(0.0);
}
@compute @workgroup_size(8, 8)
fn normals(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zin[nodeIdx(i, j)];
  var n = vec3f(0.0, 0.0, 1.0);
  if (z > 0.0) {
    let dx = side(i, j, 1, 0, z);
    let dy = -side(i, j, 0, 1, z); // grid y runs down the screen, view y up
    let c = cross(dx, dy);
    if (dot(c, c) > 0.0) { n = normalize(c); }
  }
  nout[nodeIdx(i, j)] = vec4f(n, 0.0);
}
// 5a. silhouette nodes: walk from the filled node towards the empty one through the band of pixels
//     its init window covered, and stop after the last covered pixel
fn crossing(i: i32, j: i32, d: vec2i) -> vec2f {
  let za = zAt(i, j); let zb = zAt(i + d.x, j + d.y);
  let from_ = select(vec2i(i, j) + d, vec2i(i, j), za > 0.0);
  let dir = select(-d, d, za > 0.0);
  let o = vec2f(from_) * ssm.cell;
  let r = i32(ceil(ssm.cell * 0.5));
  let n = i32(ssm.cell);
  let perp = vec2i(abs(dir.y), abs(dir.x));
  let dims = vec2i(textureDimensions(depthRaw)) - vec2i(1);
  var last = 0.5;
  for (var t = 0; t < n; t++) {
    var hit = false;
    for (var q = -r; q < r; q++) {
      let p = vec2i(o) + dir * t + perp * q;
      if (textureLoad(depthRaw, clamp(p, vec2i(0), dims), 0).r > 0.0) { hit = true; }
    }
    if (hit) { last = f32(t) + 1.0; }
  }
  return o + vec2f(dir) * min(last, ssm.cell - 0.5);
}
@compute @workgroup_size(8, 8)
fn silInit(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  var v = vec4f(0.0);
  let f = zAt(i, j) > 0.0;
  if (i + 1 < i32(ssm.gw) && f != (zAt(i + 1, j) > 0.0)) { v = vec4f(crossing(i, j, vec2i(1, 0)), v.zw); }
  if (j + 1 < i32(ssm.gh) && f != (zAt(i, j + 1) > 0.0)) { v = vec4f(v.xy, crossing(i, j, vec2i(0, 1))); }
  silOut[nodeIdx(i, j)] = v;
}

// 5b. silhouette smoothing: each silhouette node moves towards its two outline neighbours, the
//     silhouette nodes it is joined to in the two cells sharing its edge
fn silAt(c: vec2i, k: u32) -> vec2f {
  let e = edgeSlot(c, k);
  let v = silIn[nodeIdx(e.x, e.y)];
  return select(v.zw, v.xy, e.z == 0);
}
// outline neighbour of edge k inside cell c: across the run of empty corners next to it
fn partner(c: vec2i, k: u32, res: ptr<function, vec2f>) -> bool {
  if (!inGrid(c.x, c.y) || !inGrid(c.x + 1, c.y + 1)) { return false; }
  if (!filledC(c, k + 1u)) {
    for (var m = 1u; m < 4u; m++) { let e = (k + m) & 3u; if (hasCross(c, e)) { *res = silAt(c, e); return true; } }
  } else {
    for (var m = 1u; m < 4u; m++) { let e = (k + 4u - m) & 3u; if (hasCross(c, e)) { *res = silAt(c, e); return true; } }
  }
  return false;
}
fn smoothEdge(i: i32, j: i32, horiz: bool, p: vec2f) -> vec2f {
  // the +x edge of node (i, j) is edge 0 of cell (i, j) and edge 2 of cell (i, j-1);
  // the +y edge is edge 3 of cell (i, j) and edge 1 of cell (i-1, j)
  var a = vec2f(0.0); var b = vec2f(0.0);
  var okA = false; var okB = false;
  if (horiz) { okA = partner(vec2i(i, j), 0u, &a); okB = partner(vec2i(i, j - 1), 2u, &b); }
  else { okA = partner(vec2i(i, j), 3u, &a); okB = partner(vec2i(i - 1, j), 1u, &b); }
  if (!(okA && okB)) { return p; }
  return mix(p, 0.5 * (a + b), ssm.silW);
}
@compute @workgroup_size(8, 8)
fn silSmooth(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= ssm.gw || g.y >= ssm.gh) { return; }
  let i = i32(g.x); let j = i32(g.y);
  var v = silIn[nodeIdx(i, j)];
  let f = zAt(i, j) > 0.0;
  if (i + 1 < i32(ssm.gw) && f != (zAt(i + 1, j) > 0.0)) { v = vec4f(smoothEdge(i, j, true, v.xy), v.zw); }
  if (j + 1 < i32(ssm.gh) && f != (zAt(i, j + 1) > 0.0)) { v = vec4f(v.xy, smoothEdge(i, j, false, v.zw)); }
  silOut[nodeIdx(i, j)] = v;
}`,Sa=`${is}
${_s}
@group(0) @binding(2) var<storage, read> zin: array<f32>;
@group(0) @binding(3) var<storage, read> nrm: array<vec4f>;
@group(0) @binding(4) var<storage, read> sil: array<vec4f>;
struct MV { @builtin(position) pos: vec4f, @location(0) vz: f32, @location(1) n: vec3f }
const NONE = MV(vec4f(2.0, 2.0, 2.0, 1.0), 0.0, vec3f(0.0));
fn emit(px: vec2f, z: f32, n: vec3f) -> MV { return MV(cam.proj * vec4f(pixPos(px, z), 1.0), z, n); }
// 12 vertices (4 triangles) per cell
@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> MV {
  let cellIdx = vi / 12u;
  let local = vi % 12u;
  let tri = local / 3u;
  let corner = local % 3u;
  let ci = i32(cellIdx % (ssm.gw - 1u));
  let cj = i32(cellIdx / (ssm.gw - 1u));
  let c = vec2i(ci, cj);
  var zq: array<f32, 4>;
  var nf = 0u;
  for (var k = 0u; k < 4u; k++) { let p = c + cornerOf(k); zq[k] = zAt(p.x, p.y); if (zq[k] > 0.0) { nf++; } }
  if (nf == 0u) { return NONE; }

  if (nf == 4u) {
    if (tri >= 2u) { return NONE; }
    // triangle 0: (0,0) (1,0) (0,1); triangle 1: (1,0) (1,1) (0,1)
    var o = array<vec2i, 3>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1));
    if (tri == 1u) { o = array<vec2i, 3>(vec2i(1, 0), vec2i(1, 1), vec2i(0, 1)); }
    var zs = array<f32, 3>(zAt(ci + o[0].x, cj + o[0].y), zAt(ci + o[1].x, cj + o[1].y), zAt(ci + o[2].x, cj + o[2].y));
    let a = ci + o[corner].x; let b = cj + o[corner].y;
    var zc = zs[corner];
    var nn = nrm[nodeIdx(a, b)].xyz;
    if (!(cont(c + o[0], c + o[1]) && cont(c + o[1], c + o[2]) && cont(c + o[2], c + o[0]))) {
      // inner silhouette: a nearer sheet ends over a farther surface. Instead of a crack (the
      // original inserts silhouette nodes here), extend the far surface under the near sheet's edge:
      // nodes joined to the far one keep their depth and normal, the near ones drop to the far node.
      var far = 0u;
      if (zs[1] > zs[far]) { far = 1u; }
      if (zs[2] > zs[far]) { far = 2u; }
      if (corner != far && !cont(c + o[corner], c + o[far])) {
        zc = zs[far];
        nn = nrm[nodeIdx(ci + o[far].x, cj + o[far].y)].xyz;
      }
    }
    return emit(vec2f(f32(a), f32(b)) * ssm.cell, zc, nn);
  }

  // outer silhouette: the cell's marching-squares polygon, fanned from its first point
  if (ssm.sil == 0.0) { return NONE; }
  var far = 0u;
  var broken = false;
  for (var k = 0u; k < 4u; k++) {
    if (zq[k] > zq[far]) { far = k; }
    for (var m = k + 1u; m < 4u; m++) {
      if (zq[k] > 0.0 && zq[m] > 0.0 && !cont(c + cornerOf(k), c + cornerOf(m))) { broken = true; }
    }
  }
  var pts: array<vec2f, 6>;
  var src: array<u32, 6>; // corner whose depth and normal the point takes
  var np = 0u;
  for (var k = 0u; k < 4u; k++) {
    if (zq[k] > 0.0) { pts[np] = vec2f(c + cornerOf(k)) * ssm.cell; src[np] = k; np++; }
    if (hasCross(c, k)) {
      let e = edgeSlot(c, k);
      let v = sil[nodeIdx(e.x, e.y)];
      pts[np] = select(v.zw, v.xy, e.z == 0);
      src[np] = select(k + 1u, k, zq[k] > 0.0) & 3u;
      np++;
    }
  }
  if (tri + 2u >= np) { return NONE; }
  let idx = select(select(tri + 2u, tri + 1u, corner == 1u), 0u, corner == 0u);
  var k = src[idx];
  if (broken && k != far && !cont(c + cornerOf(k), c + cornerOf(far))) { k = far; }
  let p = c + cornerOf(k);
  return emit(pts[idx], zq[k], nrm[nodeIdx(p.x, p.y)].xyz);
}
struct MO { @location(0) depth: f32, @location(1) normal: vec4f }
@fragment fn fsMesh(in: MV) -> MO { return MO(in.vz, vec4f(normalize(in.n), 1.0)); }`,{Fn:Ze,If:F,Loop:et,int:P,uint:ee,float:O,vec2:Va,vec3:je,vec4:pe,ivec2:Ue,uniform:Se,storage:Le,textureLoad:Is,select:U,clamp:Gs,min:tt,max:ts,abs:we,ceil:ys,normalize:Os,cross:ja,dot:Ma,mix:qa,globalId:ye}=ft,Ba=class{kernels={};gw=Se(0,"uint");gh=Se(0,"uint");cell=Se(4);jump=Se(0);silW=Se(.5);sizeX=Se(1);sizeY=Se(1);focalX=Se(1);focalY=Se(1);constructor(s,t,i,e){const a=this,r=i*e,n=g=>Le(s[g],"float",r),m=g=>Le(s[g],"vec4",r),z=8,h=g=>g.compute([Math.ceil(i/z),Math.ceil(e/z),1],[z,z,1]),b=g=>{const d=(p,y)=>p.greaterThanEqual(0).and(y.greaterThanEqual(0)).and(p.lessThan(P(a.gw))).and(y.lessThan(P(a.gh))),u=(p,y)=>ee(y).mul(a.gw).add(ee(p)),o=(p,y)=>U(d(p,y),g.element(U(d(p,y),u(p,y),ee(0))),O(0)),l=(p,y,V,T)=>{const k=o(p,y).toVar(),w=o(p.add(V),y.add(T)).toVar(),M=o(p.sub(V),y.sub(T)).toVar(),j=O(1e9).toVar();return F(w.greaterThan(0),()=>{j.assign(tt(j,we(w.sub(k))))}),F(M.greaterThan(0),()=>{j.assign(tt(j,we(M.sub(k))))}),U(j.lessThan(1e8),j,O(0))};return{inGrid:d,idx:u,zAt:o,cont:(p,y,V,T)=>{const k=o(p,y).toVar(),w=o(V,T).toVar(),M=V.sub(p),j=T.sub(y),B=k.greaterThan(0).and(w.greaterThan(0)).toVar(),q=B.toVar();return F(B,()=>{q.assign(we(w.sub(k)).lessThanEqual(a.jump.add(ts(l(p,y,M,j),l(V,T,M,j)).mul(1.5))))}),q}}},A=(g,d,u)=>{const o=g.div(a.sizeX).mul(2).sub(1),l=O(1).sub(d.div(a.sizeY).mul(2));return je(o.mul(u).div(a.focalX),l.mul(u).div(a.focalY),u.negate())},v=(g,d,u)=>A(O(g).mul(a.cell),O(d).mul(a.cell),u),S=(g,d)=>Is(t,Gs(Ue(g,d),Ue(0,0),Ue(P(a.sizeX).sub(1),P(a.sizeY).sub(1))),P(0)).r;{const g=n("zA");this.kernels.init=h(Ze(()=>{const d=ye.x,u=ye.y;F(d.lessThan(a.gw).and(u.lessThan(a.gh)),()=>{const o=P(O(d).mul(a.cell)),l=P(O(u).mul(a.cell)),f=P(ys(a.cell.mul(.5))).toVar(),p=O(1e9).toVar();et({start:f.negate(),end:f,type:"int",name:"y"},({y})=>{et({start:f.negate(),end:f,type:"int",name:"x"},({x:V})=>{const T=S(o.add(V),l.add(y)).toVar();F(T.greaterThan(0),()=>{p.assign(tt(p,T))})})}),g.element(u.mul(a.gw).add(d)).assign(U(p.lessThan(1e8),p,O(0)))})})())}const c=(g,d,u,o)=>{const l=n(g),f=n(d),p=b(l);return h(Ze(()=>{const y=ye.x,V=ye.y;F(y.lessThan(a.gw).and(V.lessThan(a.gh)),()=>{const T=P(y).toVar(),k=P(V).toVar(),w=p.idx(T,k),M=l.element(w).toVar();F(M.lessThanEqual(0),()=>{f.element(w).assign(0)}).Else(()=>{const j=M.mul(6).toVar(),B=O(6).toVar();for(const q of[-1,1]){const R=P(u*q),E=P(o*q),I=T.add(R),L=k.add(E);F(p.cont(T,k,I,L),()=>{j.addAssign(p.zAt(I,L).mul(4)),B.addAssign(4);const N=I.add(R),G=L.add(E);F(p.cont(I,L,N,G),()=>{j.addAssign(p.zAt(N,G)),B.addAssign(1)})})}f.element(w).assign(j.div(B))})})})())};this.kernels.smoothX=c("zA","zB",1,0),this.kernels.smoothY=c("zB","zA",0,1);{const g=n("zA"),d=m("n"),u=b(g),o=(l,f,p,y,V)=>{const T=v(l,f,V).toVar(),k=l.add(p),w=f.add(y),M=l.sub(p),j=f.sub(y),B=u.zAt(k,w).toVar(),q=u.zAt(M,j).toVar(),R=u.cont(l,f,k,w).toVar(),E=u.cont(l,f,M,j).toVar(),I=je(0).toVar();return F(R.and(E.not().or(we(B.sub(V)).lessThanEqual(we(q.sub(V))))),()=>{I.assign(v(k,w,B).sub(T))}).ElseIf(E,()=>{I.assign(T.sub(v(M,j,q)))}),I};this.kernels.normals=h(Ze(()=>{const l=ye.x,f=ye.y;F(l.lessThan(a.gw).and(f.lessThan(a.gh)),()=>{const p=P(l).toVar(),y=P(f).toVar(),V=g.element(u.idx(p,y)).toVar(),T=je(0,0,1).toVar();F(V.greaterThan(0),()=>{const k=ja(o(p,y,1,0,V).toVar(),o(p,y,0,1,V).negate().toVar()).toVar();F(Ma(k,k).greaterThan(0),()=>{T.assign(Os(k))})}),d.element(u.idx(p,y)).assign(pe(T,0))})})())}{const g=n("zA"),d=m("silA"),u=b(g),o=(l,f,p,y)=>{const V=u.zAt(l,f).toVar().greaterThan(0),T=U(V,l,l.add(p)),k=U(V,f,f.add(y)),w=U(V,P(p),P(-p)).toVar(),M=U(V,P(y),P(-y)).toVar(),j=O(T).mul(a.cell).toVar(),B=O(k).mul(a.cell).toVar(),q=P(ys(a.cell.mul(.5))).toVar(),R=P(a.cell).toVar(),E=we(M),I=we(w),L=O(.5).toVar();et({start:P(0),end:R,type:"int",name:"t"},({t:G})=>{const X=os(!1).toVar();et({start:q.negate(),end:q,type:"int",name:"q"},({q:ue})=>{const W=P(j).add(w.mul(G)).add(E.mul(ue)),D=P(B).add(M.mul(G)).add(I.mul(ue));F(S(W,D).greaterThan(0),()=>{X.assign(!0)})}),F(X,()=>{L.assign(O(G).add(1))})});const N=tt(L,a.cell.sub(.5));return Va(j.add(O(w).mul(N)),B.add(O(M).mul(N)))};this.kernels.silInit=h(Ze(()=>{const l=ye.x,f=ye.y;F(l.lessThan(a.gw).and(f.lessThan(a.gh)),()=>{const p=P(l).toVar(),y=P(f).toVar(),V=pe(0).toVar(),T=u.zAt(p,y).greaterThan(0).toVar();F(p.add(1).lessThan(P(a.gw)).and(T.notEqual(u.zAt(p.add(1),y).greaterThan(0))),()=>{V.assign(pe(o(p,y,1,0),V.zw))}),F(y.add(1).lessThan(P(a.gh)).and(T.notEqual(u.zAt(p,y.add(1)).greaterThan(0))),()=>{V.assign(pe(V.xy,o(p,y,0,1)))}),d.element(u.idx(p,y)).assign(V)})})())}const x=(g,d)=>{const u=n("zA"),o=m(g),l=m(d),f=b(u),p=[0,1,1,0],y=[0,0,1,1],V=(j,B,q)=>f.zAt(j.add(p[q&3]),B.add(y[q&3])).greaterThan(0),T=(j,B,q)=>V(j,B,q).notEqual(V(j,B,q+1)),k=(j,B,q)=>{const R=[0,1,0,0][q&3],E=[0,0,1,0][q&3],I=[0,1,0,1][q&3],L=o.element(f.idx(j.add(R),B.add(E)));return I===0?L.xy:L.zw},w=(j,B,q)=>{const R=je(0).toVar();return F(f.inGrid(j,B).and(f.inGrid(j.add(1),B.add(1))),()=>{const E=os(!1).toVar();F(V(j,B,q+1).not(),()=>{for(let I=1;I<4;I++){const L=q+I&3;F(E.not().and(T(j,B,L)),()=>{R.assign(je(k(j,B,L),1)),E.assign(!0)})}}).Else(()=>{for(let I=1;I<4;I++){const L=q+4-I&3;F(E.not().and(T(j,B,L)),()=>{R.assign(je(k(j,B,L),1)),E.assign(!0)})}})}),R},M=(j,B,q,R)=>{const E=(q?w(j,B,0):w(j,B,3)).toVar(),I=(q?w(j,B.sub(1),2):w(j.sub(1),B,1)).toVar();return U(E.z.greaterThan(0).and(I.z.greaterThan(0)),qa(R,E.xy.add(I.xy).mul(.5),a.silW),R)};return h(Ze(()=>{const j=ye.x,B=ye.y;F(j.lessThan(a.gw).and(B.lessThan(a.gh)),()=>{const q=P(j).toVar(),R=P(B).toVar(),E=o.element(f.idx(q,R)).toVar(),I=f.zAt(q,R).greaterThan(0).toVar();F(q.add(1).lessThan(P(a.gw)).and(I.notEqual(f.zAt(q.add(1),R).greaterThan(0))),()=>{E.assign(pe(M(q,R,!0,E.xy),E.zw))}),F(R.add(1).lessThan(P(a.gh)).and(I.notEqual(f.zAt(q,R.add(1)).greaterThan(0))),()=>{E.assign(pe(E.xy,M(q,R,!1,E.zw)))}),l.element(f.idx(q,R)).assign(E)})})())};this.kernels.silAB=x("silA","silB"),this.kernels.silBA=x("silB","silA")}};function Pa(s,t,i,e,a,r,n){const m=ft,z=i*e,h=Le(t.zA,"float",z).toReadOnly(),b=Le(t.n,"vec4",z).toReadOnly(),A=Le(t.silA,"vec4",z).toReadOnly(),v=Le(a.pos,"vec4",a.capacity),S=Le(a.nrm,"vec4",a.capacity),c=s,x=(T,k)=>T.greaterThanEqual(0).and(k.greaterThanEqual(0)).and(T.lessThan(P(c.gw))).and(k.lessThan(P(c.gh))),g=(T,k)=>ee(k).mul(c.gw).add(ee(T)),d=(T,k)=>U(x(T,k),h.element(U(x(T,k),g(T,k),ee(0))),O(0)),u=(T,k,w,M)=>{const j=d(T,k).toVar(),B=d(T.add(w),k.add(M)).toVar(),q=d(T.sub(w),k.sub(M)).toVar(),R=O(1e9).toVar();return F(B.greaterThan(0),()=>{R.assign(tt(R,we(B.sub(j))))}),F(q.greaterThan(0),()=>{R.assign(tt(R,we(q.sub(j))))}),U(R.lessThan(1e8),R,O(0))},o=(T,k,w,M)=>{const j=d(T,k).toVar(),B=d(w,M).toVar(),q=j.greaterThan(0).and(B.greaterThan(0)).toVar();return F(q,()=>{q.assign(we(B.sub(j)).lessThanEqual(c.jump.add(ts(u(T,k,w.sub(T),M.sub(k)),u(w,M,w.sub(T),M.sub(k))).mul(1.5))))}),q},l=[0,1,1,0],f=[0,0,1,1],p=T=>U(T.equal(1).or(T.equal(2)),P(1),P(0)),y=T=>U(T.greaterThanEqual(2),P(1),P(0)),V=(T,k,w)=>{const M=T.div(c.sizeX).mul(2).sub(1),j=O(1).sub(k.div(c.sizeY).mul(2));return je(M.mul(w).div(c.focalX),j.mul(w).div(c.focalY),w.negate())};return Ze(()=>{const T=m.instanceIndex;F(T.lessThan(n.nVerts),()=>{const k=T.mod(3),w=T.sub(k).add(U(k.equal(0),ee(0),U(k.equal(1),ee(2),ee(1)))).toVar(),M=O(0).toVar(),j=O(0).toVar(),B=O(0).toVar(),q=je(0).toVar(),R=w.div(12),E=w.mod(12),I=E.div(3).toVar(),L=E.mod(3).toVar(),N=P(R.mod(c.gw.sub(1))).toVar(),G=P(R.div(c.gw.sub(1))).toVar(),X=[0,1,2,3].map(W=>d(N.add(l[W]),G.add(f[W])).toVar()),ue=ee(0).toVar();for(const W of X)F(W.greaterThan(0),()=>{ue.addAssign(1)});F(ue.equal(4),()=>{F(I.lessThan(2),()=>{const W=I.equal(1),D=[U(W,P(1),P(0)),P(1),P(0)],K=[P(0),U(W,P(1),P(0)),P(1)],ne=[0,1,2].map(C=>d(N.add(D[C]),G.add(K[C])).toVar()),H=(C,Y)=>U(Y.equal(0),C[0],U(Y.equal(1),C[1],C[2])),Ye=H(D,L).toVar(),Fe=H(K,L).toVar(),Me=N.add(Ye).toVar(),me=G.add(Fe).toVar();B.assign(H(ne,L)),q.assign(b.element(g(Me,me)).xyz),F(o(N.add(D[0]),G.add(K[0]),N.add(D[1]),G.add(K[1])).and(o(N.add(D[1]),G.add(K[1]),N.add(D[2]),G.add(K[2]))).and(o(N.add(D[2]),G.add(K[2]),N.add(D[0]),G.add(K[0]))).not(),()=>{const C=ee(0).toVar();F(ne[1].greaterThan(H(ne,C)),()=>{C.assign(1)}),F(ne[2].greaterThan(H(ne,C)),()=>{C.assign(2)});const Y=N.add(H(D,C)).toVar(),le=G.add(H(K,C)).toVar();F(L.notEqual(C).and(o(Me,me,Y,le).not()),()=>{B.assign(H(ne,C)),q.assign(b.element(g(Y,le)).xyz)})}),M.assign(O(Me).mul(c.cell)),j.assign(O(me).mul(c.cell))})}).ElseIf(ue.greaterThan(0).and(n.sil.notEqual(0)),()=>{const W=ee(0).toVar(),D=m.bool(!1).toVar(),K=C=>U(C.equal(0),X[0],U(C.equal(1),X[1],U(C.equal(2),X[2],X[3])));for(let C=0;C<4;C++){F(X[C].greaterThan(K(W)),()=>{W.assign(C)});for(let Y=C+1;Y<4;Y++)F(X[C].greaterThan(0).and(X[Y].greaterThan(0)).and(o(N.add(l[C]),G.add(f[C]),N.add(l[Y]),G.add(f[Y])).not()),()=>{D.assign(!0)})}const ne=[0,1,2,3,4,5].map(()=>O(0).toVar()),H=[0,1,2,3,4,5].map(()=>O(0).toVar()),Ye=[0,1,2,3,4,5].map(()=>ee(0).toVar()),Fe=ee(0).toVar(),Me=(C,Y,le)=>{for(let he=0;he<6;he++)F(Fe.equal(he),()=>{ne[he].assign(C),H[he].assign(Y),Ye[he].assign(le)});Fe.addAssign(1)},me=C=>X[C&3].greaterThan(0);for(let C=0;C<4;C++)F(me(C),()=>{Me(O(N.add(l[C])).mul(c.cell),O(G.add(f[C])).mul(c.cell),ee(C))}),F(me(C).notEqual(me(C+1)),()=>{const Y=[0,1,0,0][C],le=[0,0,1,0][C],he=A.element(g(N.add(Y),G.add(le))).toVar(),Xe=C===0||C===2?he.xy:he.zw;Me(Xe.x,Xe.y,U(me(C),ee(C),ee(C+1&3)))});F(I.add(2).lessThan(Fe),()=>{const C=U(L.equal(0),ee(0),U(L.equal(1),I.add(1),I.add(2))).toVar(),Y=he=>{let Xe=he[5];for(let pt=4;pt>=0;pt--)Xe=U(C.equal(pt),he[pt],Xe);return Xe},le=Y(Ye).toVar();F(D.and(le.notEqual(W)).and(o(N.add(p(le)),G.add(y(le)),N.add(p(W)),G.add(y(W))).not()),()=>{le.assign(W)}),B.assign(K(le)),q.assign(b.element(g(N.add(p(le)),G.add(y(le)))).xyz),M.assign(Y(ne)),j.assign(Y(H))})}),F(B.lessThanEqual(0),()=>{v.element(T).assign(pe(0)),S.element(T).assign(pe(0,0,1,0))}).Else(()=>{const W=n.proj.mul(pe(V(M,j,B),1)).toVar(),D=W.xy.div(W.w).toVar(),K=je(D.x.mul(B).div(c.focalX),D.y.mul(B).div(c.focalY),B.negate());v.element(T).assign(pe(n.invView.mul(pe(K,1)).xyz,1));const ne=D.x.mul(.5).add(.5).mul(c.sizeX),H=O(.5).sub(D.y.mul(.5)).mul(c.sizeY),Ye=ts(P(1),P(c.cell.div(3))).toVar(),Fe=Ue(P(c.sizeX).sub(1),P(c.sizeY).sub(1)),Me=Ue(P(ne),P(H)).toVar(),me=O(0).toVar();et({start:P(-3),end:P(3),condition:"<=",type:"int",name:"y"},({y:C})=>{et({start:P(-3),end:P(3),condition:"<=",type:"int",name:"x"},({x:Y})=>{me.addAssign(Is(r,Gs(Me.add(Ue(Y,C).mul(Ye)),Ue(0,0),Fe),P(0)).r)})}),S.element(T).assign(pe(Os(q),me.div(49)))})})})().compute(a.capacity,[64])}var zs=class{device;camBuf;renderer;cellPx720=4;iterations=3;jumpRel=4;silhouette=!0;silIterations=4;silWeight=.5;gw=0;gh=0;uX;uY;pInit;pSmooth;pNormals;pSilInit;pSilSmooth;silA;silB;zA;zB;n;bg;cell=4;tsl;attrs={};constructor(s,t,i){if(this.device=s,this.camBuf=t,this.renderer=i,!s)return;const e=s,a=()=>e.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=a(),this.uY=a();const r=e.createShaderModule({label:"ssmCompute",code:Aa}),n=m=>e.createComputePipeline({label:"ssm."+m,layout:"auto",compute:{module:r,entryPoint:m}});this.pInit=n("init"),this.pSmooth=n("smoothNodes"),this.pNormals=n("normals"),this.pSilInit=n("silInit"),this.pSilSmooth=n("silSmooth")}resize(s,t,i,e){const a=this.device;this.cell=Math.max(2,Math.round(this.cellPx720*t/720)),this.gw=Math.ceil(s/this.cell)+1,this.gh=Math.ceil(t/this.cell)+1;for(const v of[this.zA,this.zB,this.n,this.silA,this.silB])v?.destroy();const r=this.gw*this.gh,n=this.renderer?.backend,m=(v,S)=>{if(!e)return a.createBuffer({size:v,usage:GPUBufferUsage.STORAGE});const c=new ht(new Float32Array(v/4),v/4/r);if(this.attrs[S]=c,!(!a||!n))return n.createStorageAttribute(c),n.get(c).buffer};if(this.zA=m(r*4,"zA"),this.zB=m(r*4,"zB"),this.n=m(r*16,"n"),this.silA=m(r*16,"silA"),this.silB=m(r*16,"silB"),e&&(this.tsl=new Ba(this.attrs,e,this.gw,this.gh)),!a||!i)return;const z={binding:0,resource:{buffer:this.camBuf}},h=(v,S)=>a.createBindGroup({layout:v.getBindGroupLayout(0),entries:S}),b=v=>({binding:1,resource:{buffer:v}}),A=(v,S)=>({binding:v,resource:{buffer:S}});this.bg={init:h(this.pInit,[b(this.uX),{binding:2,resource:i.createView()},A(4,this.zA)]),x:h(this.pSmooth,[b(this.uX),A(3,this.zA),A(4,this.zB)]),y:h(this.pSmooth,[b(this.uY),A(3,this.zB),A(4,this.zA)]),normals:h(this.pNormals,[z,b(this.uX),A(3,this.zA),A(5,this.n)]),silInit:h(this.pSilInit,[b(this.uX),{binding:2,resource:i.createView()},A(3,this.zA),A(6,this.silA)]),silAB:h(this.pSilSmooth,[b(this.uX),A(3,this.zA),A(7,this.silA),A(6,this.silB)]),silBA:h(this.pSilSmooth,[b(this.uX),A(3,this.zA),A(7,this.silB),A(6,this.silA)])}}writeParams(s,t,i){if(this.tsl){const a=this.tsl;a.gw.value=this.gw,a.gh.value=this.gh,a.cell.value=this.cell,a.jump.value=this.jumpRel*s,a.silW.value=this.silWeight,t&&(a.sizeX.value=t[0],a.sizeY.value=t[1]),i&&(a.focalX.value=i[0],a.focalY.value=i[1])}const e=(a,r)=>{const n=new ArrayBuffer(32),m=new Uint32Array(n),z=new Float32Array(n),h=new Int32Array(n);return m[0]=this.gw,m[1]=this.gh,z[2]=this.cell,z[3]=this.jumpRel*s,h[4]=a,h[5]=r,z[6]=this.silhouette?1:0,z[7]=this.silWeight,n};this.device&&(this.device.queue.writeBuffer(this.uX,0,e(1,0)),this.device.queue.writeBuffer(this.uY,0,e(0,1)))}encodeNodes(s,t){const i=this.bg,e=Math.ceil(this.gw/8),a=Math.ceil(this.gh/8),r=s.beginComputePass(t?{timestampWrites:t}:{});r.setPipeline(this.pInit),r.setBindGroup(0,i.init),r.dispatchWorkgroups(e,a),r.setPipeline(this.pSmooth);for(let n=0;n<this.iterations;n++)r.setBindGroup(0,i.x),r.dispatchWorkgroups(e,a),r.setBindGroup(0,i.y),r.dispatchWorkgroups(e,a);if(r.setPipeline(this.pNormals),r.setBindGroup(0,i.normals),r.dispatchWorkgroups(e,a),this.silhouette){r.setPipeline(this.pSilInit),r.setBindGroup(0,i.silInit),r.dispatchWorkgroups(e,a),r.setPipeline(this.pSilSmooth);for(let n=0;n<Math.ceil(this.silIterations/2);n++)r.setBindGroup(0,i.silAB),r.dispatchWorkgroups(e,a),r.setBindGroup(0,i.silBA),r.dispatchWorkgroups(e,a)}r.end()}tslNodes(){const s=this.tsl.kernels,t=[s.init];for(let i=0;i<this.iterations;i++)t.push(s.smoothX,s.smoothY);if(t.push(s.normals),this.silhouette){t.push(s.silInit);for(let i=0;i<Math.ceil(this.silIterations/2);i++)t.push(s.silAB,s.silBA)}return t}},Ra=Sa.replace("@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> MV","fn vsMesh(vi: u32) -> MV").replace(/struct MO[\s\S]*$/,"")+`
@group(0) @binding(5) var<storage, read_write> outPos: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> outNrm: array<vec4f>;
@group(0) @binding(7) var<uniform> nVerts: vec4u;
@group(0) @binding(8) var thick: texture_2d<f32>;
// water thickness along the view ray at a pixel: the app's thickness pass (sphere chords, summed),
// averaged over 7×7 taps a third of a node cell apart, in place of the app's half-resolution blur
fn thicknessAt(px: vec2f) -> f32 {
  let dims = vec2i(textureDimensions(thick)) - vec2i(1);
  let st = max(1, i32(ssm.cell / 3.0));
  var s = 0.0;
  for (var y = -3; y <= 3; y++) { for (var x = -3; x <= 3; x++) {
    s += textureLoad(thick, clamp(vec2i(px) + st * vec2i(x, y), vec2i(0), dims), 0).r;
  } }
  return s / 49.0;
}
@compute @workgroup_size(64)
fn bake(@builtin(global_invocation_id) g: vec3u) {
  let vi = g.x + g.y * 65535u * 64u;
  if (vi >= nVerts.x) { return; }
  // the grid's y runs down the screen, so its triangles wind clockwise: swap two corners so they
  // face the camera under three.js's default back-face culling
  let corner = vi % 3u;
  let v = vsMesh(vi - corner + select(select(1u, 2u, corner == 1u), 0u, corner == 0u));
  if (v.vz <= 0.0) { outPos[vi] = vec4f(0.0); outNrm[vi] = vec4f(0.0, 0.0, 1.0, 0.0); return; }
  let ndc = v.pos.xy / v.pos.w;
  let pv = vec3f(ndc.x * v.vz / cam.focal.x, ndc.y * v.vz / cam.focal.y, -v.vz);
  outPos[vi] = vec4f((cam.invView * vec4f(pv, 1.0)).xyz, 1.0);
  let px = vec2f((ndc.x * 0.5 + 0.5) * cam.size.x, (0.5 - ndc.y * 0.5) * cam.size.y);
  outNrm[vi] = vec4f(normalize(v.n), thicknessAt(px));
}`,Ca=class extends Bt{renderer;fluid;ssm;radiusRel;thicknessScale=Oe(1);inputs;lookFn;profiler;device;wgsl;camBuf;camData=new Float32Array(92);pDepth;bgDepth;bgThick;pBake;pThick;thick;nBuf;raw;zbuf;w=0;h=0;verts=0;capacity=0;posAttr;nrmAttr;bgBake;size=new Ce;depthTexture=new Ms(new Float32Array(4),1,1,nt,At);m=new Re;clearTmp=new ot;tslBake;uProj=Oe(new Re);uInvView=Oe(new Re);uSil=Oe(1);uNVerts=Oe(0,"uint");tslPasses;rawRT;thickRT;sprites;tslRaster;constructor(s,t,i={}){const e=i.absorption??[11.25,4,2.25],a=i.material??new $s({color:new ot(i.color??16777215),roughness:.04,metalness:0,ior:1.33,transmission:1,thickness:.3,attenuationDistance:1,attenuationColor:new ot().setRGB(Math.exp(-e[0]),Math.exp(-e[1]),Math.exp(-e[2])),specularIntensity:1,transparent:!0,depthWrite:!1});super(new Xt,a),this.renderer=s,this.fluid=t,this.radiusRel=i.radiusRel??.6,this.lookFn=i.look,this.frustumCulled=!1;const r=t.tsl?i.passes??"tsl":"wgsl";if(this.wgsl=r!=="tsl",this.wgsl&&!t.wgsl)throw new Error("FluidSurface passes 'wgsl' / 'both' need FluidSimulation.create({ wgslPasses: true })");if(this.tslPasses=this.tslRaster=r!=="wgsl",t.tsl&&(this.sprites=new wa(t.tsl.buffers.attrs.pos,t.count)),!this.wgsl){this.ssm=new zs(void 0,void 0,s),i.cellPx720&&(this.ssm.cellPx720=i.cellPx720),this.initVertices();return}const n=this.device=t.device;this.camBuf=n.createBuffer({label:"fluidCam",size:368,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.nBuf=n.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.ssm=new zs(n,this.camBuf,s),i.cellPx720&&(this.ssm.cellPx720=i.cellPx720);const m=n.createShaderModule({label:"fluidParticles",code:Ta});this.pDepth=n.createRenderPipeline({label:"fluid.sphereDepth",layout:"auto",vertex:{module:m,entryPoint:"vsParticle"},fragment:{module:m,entryPoint:"fsDepth",targets:[{format:"r32float"}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}}),this.pThick=n.createRenderPipeline({label:"fluid.thickness",layout:"auto",vertex:{module:m,entryPoint:"vsParticle"},fragment:{module:m,entryPoint:"fsThickness",targets:[{format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}}]}}),this.bgThick=n.createBindGroup({layout:this.pThick.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:t.sim.buffers.pos}}]}),this.bgDepth=n.createBindGroup({layout:this.pDepth.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:t.sim.buffers.pos}}]}),this.pBake=n.createComputePipeline({label:"fluid.bake",layout:"auto",compute:{module:n.createShaderModule({label:"fluidBake",code:Ra}),entryPoint:"bake"}}),this.initVertices()}initVertices(){this.renderer.getDrawingBufferSize(this.size);const s=Math.max(2,Math.round(this.ssm.cellPx720*this.size.y/720));this.allocVertices(Math.ceil((this.size.x/s+2)*(this.size.y/s+2)*12*1.5))}resize(s,t){const i=this.device,e=this.renderer.backend;this.w=s,this.h=t,this.zbuf?.destroy(),this.thickRT?.dispose(),this.thickRT=new Pt(s,t,{type:ss,format:nt,depthBuffer:!1,magFilter:vt,minFilter:vt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.thickRT),this.wgsl&&(this.thick=e.get(this.thickRT.texture).texture),this.rawRT?.dispose(),this.rawRT=new Pt(s,t,{type:At,format:nt,depthBuffer:!0,depthTexture:new qs(s,t,At),magFilter:vt,minFilter:vt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.rawRT),this.wgsl&&(this.raw=e.get(this.rawRT.texture).texture,this.zbuf=i.createTexture({size:[s,t],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT})),this.ssm.resize(s,t,this.raw,this.rawRT.texture),this.depthTexture=this.rawRT.texture,this.onResize?.(),this.verts=(this.ssm.gw-1)*(this.ssm.gh-1)*12,this.verts>this.capacity&&this.allocVertices(Math.ceil(this.verts*1.25)),this.geometry.setDrawRange(0,this.verts),this.bgBake=void 0,this.tslBake=void 0}allocVertices(s){if(this.capacity=s,this.tslBake=void 0,this.posAttr=new ht(s,4),this.nrmAttr=new ht(s,4),this.wgsl){const r=this.renderer.backend;r.createStorageAttribute(this.posAttr),r.createStorageAttribute(this.nrmAttr)}const t=new Xt;t.setAttribute("position",this.posAttr),this.geometry.dispose(),this.geometry=t;const i=qt(this.posAttr,"vec4",s).toReadOnly().element(Wt),e=qt(this.nrmAttr,"vec4",s).toReadOnly().element(Wt),a=be(e.w);this.inputs={thickness:a.mul(this.thicknessScale),thicknessRaw:a,normalView:Ne(e.x,e.y,e.z),positionTank:Ne(i.x,i.y,i.z)},this.applyNodes()}applyNodes(){const s=this.material;s.positionNode=this.inputs.positionTank,s.normalNode=this.inputs.normalView,("thicknessNode"in s||s.isMeshPhysicalNodeMaterial)&&(s.thicknessNode=this.inputs.thickness),this.lookFn?.(this.inputs,s),s.needsUpdate=!0}look(s){return this.lookFn=s,this.applyNodes(),this}setMaterial(s,t){return this.material=s,this.lookFn=t,this.applyNodes(),this}setAbsorption(s,t,i){const e=this.material;return e.attenuationColor?.setRGB(Math.exp(-s),Math.exp(-t),Math.exp(-i)),e.attenuationDistance!==void 0&&(e.attenuationDistance=1),this}gpuBuffer(s){return this.renderer.backend.get(s).buffer}onResize;onBeforeRender=(s,t,i)=>{this.update(i)};update(s){this.renderer.getDrawingBufferSize(this.size);const t=Math.max(1,Math.floor(this.size.x)),i=Math.max(1,Math.floor(this.size.y));(t!==this.w||i!==this.h)&&this.resize(t,i);const e=this.parent;this.m.multiplyMatrices(s.matrixWorldInverse,e?e.matrixWorld:new Re);const a=this.m.elements,r=s.projectionMatrix.clone();if(s.coordinateSystem!==2001){const c=r.elements;for(const x of[0,1,2,3])c[x*4+2]=.5*c[x*4+2]+.5*c[x*4+3]}const n=this.m.clone().invert(),m=this.radiusRel*this.fluid.spacing;this.ssm.writeParams(m,[t,i],[r.elements[0],r.elements[5]]);const z=this.device;let h;if(this.wgsl){const c=this.camData;if(c.set(a,0),c.set(r.elements,16),c.set(n.elements,32),c.set([n.elements[12],n.elements[13],n.elements[14]],48),c[51]=m,c[59]=1,c.set([t,i],64),c.set([r.elements[0],r.elements[5]],66),c[79]=.3,z.queue.writeBuffer(this.camBuf,0,c),z.queue.writeBuffer(this.nBuf,0,new Uint32Array([this.verts,0,0,0])),!this.bgBake){const x=(d,u)=>({binding:d,resource:{buffer:u}}),g=this.ssm;this.bgBake=z.createBindGroup({layout:this.pBake.getBindGroupLayout(0),entries:[x(0,this.camBuf),x(1,g.uX),x(2,g.zA),x(3,g.n),x(4,g.silA),x(5,this.gpuBuffer(this.posAttr)),x(6,this.gpuBuffer(this.nrmAttr)),x(7,this.nBuf),{binding:8,resource:this.thick.createView()}]})}}const b=this.profiler;if(this.tslRaster&&this.sprites){const c=this.sprites;c.view.value.copy(this.m),c.proj.value.copy(r),c.radius.value=m;const x=this.renderer,g=x.getRenderTarget(),d=x.autoClear,u=x.getClearAlpha();x.getClearColor(this.clearTmp),x.setClearColor(0,0),x.autoClear=!0,x.setRenderTarget(this.rawRT),x.render(c.depthScene,es),x.setRenderTarget(this.thickRT),x.render(c.thickScene,es),x.setRenderTarget(g),x.autoClear=d,x.setClearColor(this.clearTmp,u)}else{h=z.createCommandEncoder({label:"fluid.surface"});const c=b?.slot("surface.depth"),x=h.beginRenderPass({...c?{timestampWrites:c}:{},colorAttachments:[{view:this.raw.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:this.zbuf.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:1}});x.setPipeline(this.pDepth),x.setBindGroup(0,this.bgDepth),x.draw(6,this.fluid.count),x.end();const g=h.beginRenderPass({colorAttachments:[{view:this.thick.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});g.setPipeline(this.pThick),g.setBindGroup(0,this.bgThick),g.draw(6,this.fluid.count),g.end()}if(this.tslPasses&&this.ssm.tsl){h&&z.queue.submit([h.finish()]),this.tslBake||(this.tslBake=Pa(this.ssm.tsl,this.ssm.attrs,this.ssm.gw,this.ssm.gh,{pos:this.posAttr,nrm:this.nrmAttr,capacity:this.capacity},this.thickRT.texture,{proj:this.uProj,invView:this.uInvView,sil:this.uSil,nVerts:this.uNVerts})),this.uProj.value.copy(r),this.uInvView.value.copy(n),this.uSil.value=this.ssm.silhouette?1:0,this.uNVerts.value=this.verts,this.renderer.compute([...this.ssm.tslNodes(),this.tslBake]);return}h??=z.createCommandEncoder({label:"fluid.surface.nodes"}),this.ssm.encodeNodes(h,b?.slot("surface.nodes"));const A=b?.slot("surface.bake"),v=h.beginComputePass({label:"fluid.bake",...A?{timestampWrites:A}:{}});v.setPipeline(this.pBake),v.setBindGroup(0,this.bgBake);const S=Math.ceil(this.verts/64);v.dispatchWorkgroups(Math.min(S,65535),Math.ceil(S/65535)),v.end(),z.queue.submit([h.finish()])}},Ea=class extends Hs{inputs;constructor(s,t,i=.6){const e=new Ls({transparent:!0,depthWrite:!1,blending:ds}),a=s.count,r=i*s.spacing,n=qt(s.positions,"vec4",a).toReadOnly().element(ns),m=qt(s.foam,"float",a).toReadOnly().element(ns),z=Ne(n.x,n.y,n.z),h=Ns.mul(kt(Ds,1)).xyz;e.positionNode=z.add(h.sub(z).normalize().mul(1.5*r));const b=Vs(t.depthTexture,Ys);t.onResize=()=>{b.value=t.depthTexture};const A=Us.mul(kt(z,1)).z.negate(),v=b.r,S=v.greaterThan(0).select(be(1).sub(Ct(r,4*r,A.sub(r).sub(v))),be(1));e.scaleNode=be(r*2.2*2);const c=Ct(.2,.7,m).mul(be(1).sub(Ct(.8,.95,n.w))).mul(n.w.greaterThanEqual(.3).select(1,0)),x=Ws().sub(.5).mul(2),g=x.dot(x),d=be(1).sub(g).max(0).pow(2);super(e),this.inputs={amount:c,foamRaw:m,density:n.w,visibility:S,falloff:d,positionTank:z},this.look(),this.count=a,this.frustumCulled=!1,this.renderOrder=1}look(s){const t=this.material,i=this.inputs;return t.blending=ds,t.colorNode=kt(.95,.97,1,1),t.opacityNode=i.amount.mul(i.falloff).mul(i.visibility).mul(.35),s?.(i,t),t.needsUpdate=!0,this}},rs=`
struct Cau {
  L: vec3f, radius: f32,
  u: vec3f, sMax: f32,
  v: vec3f, sRange: f32,
  o: vec2f, ext: vec2f,       // light-map rectangle in (a, b)
  box: vec3f, spray: f32,
  lsize: vec2f, cell: f32, jump: f32, // light-map size in texels, node spacing in texels, depth jump (in s)
  nodes: vec2u, dir: vec2i,   // node grid size, smoothing direction
  fsize: vec2f, eta: f32, splat: f32, // floor-map size in texels, refraction ratio, splat σ in texels
}
@group(0) @binding(0) var<uniform> cau: Cau;
fn nodeIdx(i: i32, j: i32) -> u32 { return u32(j) * cau.nodes.x + u32(i); }
fn inGrid(i: i32, j: i32) -> bool { return i >= 0 && j >= 0 && i < i32(cau.nodes.x) && j < i32(cau.nodes.y); }
// (a, b) of node (i, j)
fn nodeAB(i: i32, j: i32) -> vec2f { return cau.o + vec2f(f32(i), f32(j)) * cau.cell / cau.lsize * cau.ext; }
fn world(ab: vec2f, s: f32) -> vec3f { return ab.x * cau.u + ab.y * cau.v + s * cau.L; }
// where the unrefracted light ray through (a, b) meets the floor y = 0
fn straightFloor(ab: vec2f) -> vec2f {
  let s0 = -(ab.x * cau.u.y + ab.y * cau.v.y) / cau.L.y;
  return world(ab, s0).xz;
}
const EMPTY = -1e9;
// where a ray that reaches the floor plane at f (travelling along t, t.y < 0) really lands, unfolded:
// back up to the last wall plane it crossed (the first it met)
fn fold(f: vec2f, t: vec3f) -> vec2f {
  let sx = select(0.0, f.x / t.x, f.x < 0.0 && t.x < 0.0);
  let sz = select(0.0, f.y / t.z, f.y < 0.0 && t.z < 0.0);
  let s = max(sx, sz);
  if (s <= 0.0) { return f; }
  let q = vec3f(f.x, 0.0, f.y) - s * t;
  if (sx >= sz) { return vec2f(-q.y, q.z); }
  return vec2f(q.x, -q.y);
}
fn foldStraight(f: vec2f) -> vec2f { return fold(f, -cau.L); }
`,Fa=`${rs}
@group(0) @binding(1) var<storage, read> particles: array<vec4f>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) s: f32 }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let uv = corners[vi];
  let q = particles[ii];
  if (q.w < cau.spray) { return V(vec4f(2.0, 2.0, 2.0, 1.0), uv, 0.0); }
  let ab = vec2f(dot(q.xyz, cau.u), dot(q.xyz, cau.v)) + uv * cau.radius;
  let t = (ab - cau.o) / cau.ext;
  return V(vec4f(t.x * 2.0 - 1.0, 1.0 - t.y * 2.0, 0.5, 1.0), uv, dot(q.xyz, cau.L));
}
@fragment fn fs(in: V) -> @builtin(frag_depth) f32 {
  let d2 = dot(in.uv, in.uv);
  if (d2 > 1.0) { discard; }
  let s = in.s + cau.radius * sqrt(1.0 - d2);
  return clamp((cau.sMax - s) / cau.sRange, 0.0, 1.0);
}`,_a=`${rs}
@group(0) @binding(1) var ldepth: texture_depth_2d;
@group(0) @binding(2) var<storage, read> zin: array<f32>;
@group(0) @binding(3) var<storage, read_write> zout: array<f32>;
@group(0) @binding(4) var<storage, read_write> hits: array<vec4f>;
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return EMPTY; } return zin[nodeIdx(i, j)]; }
fn joined(a: f32, b: f32) -> bool { return a > EMPTY && b > EMPTY && abs(a - b) < cau.jump; }

// highest surface (smallest depth) in the node's footprint
@compute @workgroup_size(8, 8)
fn init(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let c = vec2i(vec2f(g.xy) * cau.cell);
  let r = i32(ceil(cau.cell * 0.5));
  let dims = vec2i(cau.lsize) - vec2i(1);
  var d = 1.0;
  for (var y = -r; y < r; y++) { for (var x = -r; x < r; x++) {
    d = min(d, textureLoad(ldepth, clamp(c + vec2i(x, y), vec2i(0), dims), 0));
  }}
  zout[nodeIdx(i32(g.x), i32(g.y))] = select(cau.sMax - d * cau.sRange, EMPTY, d >= 1.0);
}

// binomial (1 4 6 4 1) pass along cau.dir, stopping at depth jumps
@compute @workgroup_size(8, 8)
fn smoothNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let z = zAt(i, j);
  if (z <= EMPTY) { zout[nodeIdx(i, j)] = EMPTY; return; }
  var s = 6.0 * z; var w = 6.0;
  for (var sg = -1; sg <= 1; sg += 2) {
    let d = cau.dir * sg;
    let z1 = zAt(i + d.x, j + d.y);
    if (!joined(z, z1)) { continue; }
    s += 4.0 * z1; w += 4.0;
    let z2 = zAt(i + 2 * d.x, j + 2 * d.y);
    if (!joined(z1, z2)) { continue; }
    s += z2; w += 1.0;
  }
  zout[nodeIdx(i, j)] = s / w;
}

// refracted floor hit (xy) and straight floor hit (zw) per node
fn side(i: i32, j: i32, di: i32, dj: i32, z: f32) -> vec3f {
  let p = world(nodeAB(i, j), z);
  let zf = zAt(i + di, j + dj); let zb = zAt(i - di, j - dj);
  if (joined(z, zf) && joined(z, zb)) { return 0.5 * (world(nodeAB(i + di, j + dj), zf) - world(nodeAB(i - di, j - dj), zb)); }
  if (joined(z, zf)) { return world(nodeAB(i + di, j + dj), zf) - p; }
  if (joined(z, zb)) { return p - world(nodeAB(i - di, j - dj), zb); }
  return vec3f(0.0);
}
@compute @workgroup_size(8, 8)
fn refractNodes(@builtin(global_invocation_id) g: vec3u) {
  if (g.x >= cau.nodes.x || g.y >= cau.nodes.y) { return; }
  let i = i32(g.x); let j = i32(g.y);
  let ab = nodeAB(i, j);
  let o = straightFloor(ab);
  let z = zAt(i, j);
  var f = o;
  // light that reaches the water through a glass wall facing the light (the light-view "surface" is
  // then the water's side face at that wall) passes straight: the flat glass interface is ignored
  let pw = world(ab, z);
  let m = 4.0 * cau.radius;
  let throughWall = (cau.L.x > 0.0 && pw.x > cau.box.x - m) || (cau.L.x < 0.0 && pw.x < m)
                 || (cau.L.z > 0.0 && pw.z > cau.box.z - m) || (cau.L.z < 0.0 && pw.z < m);
  if (z > EMPTY && !throughWall) {
    let p = pw;
    let da = side(i, j, 1, 0, z);
    let db = side(i, j, 0, 1, z);
    var n = cau.L;
    let c = cross(da, db);
    if (dot(c, c) > 1e-12) { n = normalize(c); if (dot(n, cau.L) < 0.0) { n = -n; } }
    var t = refract(-cau.L, n, cau.eta);
    if (dot(t, t) < 1e-6 || t.y > -1e-3) { t = -cau.L; }
    if (p.y > 0.0) { f = fold((p + t * (-p.y / t.y)).xz, t); }
    else { f = foldStraight(o); }
  } else { f = foldStraight(o); }
  hits[nodeIdx(i, j)] = vec4f(f, o);
}`,Ia=`${rs}
@group(0) @binding(1) var<storage, read> zs: array<f32>;
@group(0) @binding(2) var<storage, read> hits: array<vec4f>;
fn toClip(xz: vec2f) -> vec4f { let t = (xz + cau.box.y) / (cau.box.xz + cau.box.y); return vec4f(t.x * 2.0 - 1.0, 1.0 - t.y * 2.0, 0.0, 1.0); }
fn zAt(i: i32, j: i32) -> f32 { if (!inGrid(i, j)) { return EMPTY; } return zs[nodeIdx(i, j)]; }

struct M { @builtin(position) pos: vec4f, @location(0) old: vec2f, @location(1) nw: vec2f }
// caustic mesh: two triangles per grid cell, no index buffer
@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> M {
  let tri = vi / 3u; let corner = vi % 3u; let cellIdx = tri / 2u;
  let ci = i32(cellIdx % (cau.nodes.x - 1u)); let cj = i32(cellIdx / (cau.nodes.x - 1u));
  var o = array<vec2i, 3>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1));
  if (tri % 2u == 1u) { o = array<vec2i, 3>(vec2i(1, 0), vec2i(1, 1), vec2i(0, 1)); }
  let z0 = zAt(ci + o[0].x, cj + o[0].y); let z1 = zAt(ci + o[1].x, cj + o[1].y); let z2 = zAt(ci + o[2].x, cj + o[2].y);
  // all water and connected: refracted; otherwise (no water, edges, jumps) the light passes straight
  let water = z0 > EMPTY && z1 > EMPTY && z2 > EMPTY
    && abs(z0 - z1) < cau.jump && abs(z1 - z2) < cau.jump && abs(z2 - z0) < cau.jump;
  let h = hits[nodeIdx(ci + o[corner].x, cj + o[corner].y)];
  let nw = select(foldStraight(h.zw), h.xy, water);
  return M(toClip(nw), h.zw, nw);
}
@fragment fn fsMesh(in: M) -> @location(0) vec4f {
  let a0 = abs(determinant(mat2x2f(dpdx(in.old), dpdy(in.old))));
  let a1 = abs(determinant(mat2x2f(dpdx(in.nw), dpdy(in.nw))));
  return vec4f(min(a0 / max(a1, 1e-12), 12.0), 0.0, 0.0, 0.0);
}

// photon splats: one Gaussian per node at its (refracted) floor hit
struct S { @builtin(position) pos: vec4f, @location(0) d: vec2f, @location(1) e: f32, @location(2) sigma: f32 }
// where node (i, j)'s light lands (map coordinates)
fn land(i: i32, j: i32) -> vec2f { let h = hits[nodeIdx(i, j)]; return select(foldStraight(h.zw), h.xy, zAt(i, j) > EMPTY); }
@vertex fn vsSplat(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> S {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
                                vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let k = corners[vi];
  let i = i32(ii % cau.nodes.x); let j = i32(ii / cau.nodes.x);
  let h = hits[ii];
  let p = land(i, j);
  // energy: the node's cell on the floor in floor-map texels² (light 1 per unit area)
  let ex = select(hits[nodeIdx(i - 1, j)].zw, hits[nodeIdx(i + 1, j)].zw, i + 1 < i32(cau.nodes.x));
  let ey = select(hits[nodeIdx(i, j - 1)].zw, hits[nodeIdx(i, j + 1)].zw, j + 1 < i32(cau.nodes.y));
  let px = cau.fsize / (cau.box.xz + cau.box.y); // map texels per metre
  let cellArea = abs(determinant(mat2x2f((ex - h.zw) * px, (ey - h.zw) * px)));
  // adaptive width: σ follows the spacing of the neighbours' landing points relative to straight light,
  // so focused light stays sharp and light spread over a wall at a grazing angle stays smooth
  let i1 = select(i - 1, i + 1, i + 1 < i32(cau.nodes.x)); let j1 = select(j - 1, j + 1, j + 1 < i32(cau.nodes.y));
  let landArea = abs(determinant(mat2x2f((land(i1, j) - p) * px, (land(i, j1) - p) * px)));
  let sigma = cau.splat * clamp(sqrt(landArea / max(cellArea, 1e-6)), 0.5, 2.5);
  let r = 3.0 * sigma; // quad half-size in texels
  let c = toClip(p);
  return S(vec4f(c.xy + k * r / cau.fsize * 2.0, 0.0, 1.0), k * r, cellArea, sigma);
}
@fragment fn fsSplat(in: S) -> @location(0) vec4f {
  let s2 = in.sigma * in.sigma;
  let w = exp(-dot(in.d, in.d) / (2.0 * s2)) / (6.2831853 * s2);
  return vec4f(in.e * w, 0.0, 0.0, 0.0);
}`,{Fn:Gt,If:ce,Loop:ws,int:fe,uint:Ot,float:ze,vec2:it,vec3:$t,vec4:Ga,ivec2:Lt,uniform:oe,storage:ks,textureLoad:Oa,select:rt,clamp:$a,min:La,abs:Na,ceil:Da,normalize:Ua,cross:Wa,dot:Nt,refract:Ya,globalId:Qe}=ft,Ge=-1e9,Xa=class{kernels={};L=oe(new de);u=oe(new de);v=oe(new de);box=oe(new de);o=oe(new Ce);ext=oe(new Ce);lsize=oe(new Ce);radius=oe(0);sMax=oe(0);sRange=oe(0);cell=oe(4);jump=oe(0);eta=oe(1/1.33);nx=oe(0,"uint");ny=oe(0,"uint");constructor(s,t,i){const e=this,a=i[0]*i[1],r=c=>ks(s[c],"float",a),n=8,m=c=>c.compute([Math.ceil(i[0]/n),Math.ceil(i[1]/n),1],[n,n,1]),z=c=>{const x=(o,l)=>o.greaterThanEqual(0).and(l.greaterThanEqual(0)).and(o.lessThan(fe(e.nx))).and(l.lessThan(fe(e.ny))),g=(o,l)=>Ot(l).mul(e.nx).add(Ot(o));return{inGrid:x,idx:g,zAt:(o,l)=>rt(x(o,l),c.element(rt(x(o,l),g(o,l),Ot(0))),ze(Ge)),joined:(o,l)=>o.greaterThan(Ge).and(l.greaterThan(Ge)).and(Na(o.sub(l)).lessThan(e.jump))}},h=(c,x)=>e.o.add(it(ze(c),ze(x)).mul(e.cell).div(e.lsize).mul(e.ext)),b=(c,x)=>e.u.mul(c.x).add(e.v.mul(c.y)).add(e.L.mul(x)),A=(c,x)=>{const g=rt(c.x.lessThan(0).and(x.x.lessThan(0)),c.x.div(x.x),ze(0)).toVar(),d=rt(c.y.lessThan(0).and(x.z.lessThan(0)),c.y.div(x.z),ze(0)).toVar(),u=g.max(d).toVar(),o=it(c).toVar();return ce(u.greaterThan(0),()=>{const l=$t(c.x,0,c.y).sub(x.mul(u)).toVar();ce(g.greaterThanEqual(d),()=>{o.assign(it(l.y.negate(),l.z))}).Else(()=>{o.assign(it(l.x,l.y.negate()))})}),o},v=c=>{const x=c.x.mul(e.u.y).add(c.y.mul(e.v.y)).negate().div(e.L.y);return b(c,x).xz};{const c=r("zA");this.kernels.init=m(Gt(()=>{const x=Qe.x,g=Qe.y;ce(x.lessThan(e.nx).and(g.lessThan(e.ny)),()=>{const d=fe(ze(x).mul(e.cell)),u=fe(ze(g).mul(e.cell)),o=fe(Da(e.cell.mul(.5))).toVar(),l=fe(e.lsize.x).sub(1),f=fe(e.lsize.y).sub(1),p=ze(1).toVar();ws({start:o.negate(),end:o,type:"int",name:"y"},({y})=>{ws({start:o.negate(),end:o,type:"int",name:"x"},({x:V})=>{const T=$a(Lt(d.add(V),u.add(y)),Lt(0,0),Lt(l,f));p.assign(La(p,Oa(t,T,fe(0)).x))})}),c.element(g.mul(e.nx).add(x)).assign(rt(p.greaterThanEqual(1),ze(Ge),e.sMax.sub(p.mul(e.sRange))))})})())}const S=(c,x,g,d)=>{const u=r(c),o=r(x),l=z(u);return m(Gt(()=>{const f=Qe.x,p=Qe.y;ce(f.lessThan(e.nx).and(p.lessThan(e.ny)),()=>{const y=fe(f).toVar(),V=fe(p).toVar(),T=l.zAt(y,V).toVar();ce(T.lessThanEqual(Ge),()=>{o.element(l.idx(y,V)).assign(Ge)}).Else(()=>{const k=T.mul(6).toVar(),w=ze(6).toVar();for(const M of[-1,1]){const j=g*M,B=d*M,q=l.zAt(y.add(j),V.add(B)).toVar();ce(l.joined(T,q),()=>{k.addAssign(q.mul(4)),w.addAssign(4);const R=l.zAt(y.add(2*j),V.add(2*B)).toVar();ce(l.joined(q,R),()=>{k.addAssign(R),w.addAssign(1)})})}o.element(l.idx(y,V)).assign(k.div(w))})})})())};this.kernels.smoothX=S("zA","zB",1,0),this.kernels.smoothY=S("zB","zA",0,1);{const c=r("zA"),x=ks(s.hits,"vec4",a),g=z(c),d=(u,o,l,f,p)=>{const y=b(h(u,o),p).toVar(),V=u.add(l),T=o.add(f),k=u.sub(l),w=o.sub(f),M=g.zAt(V,T).toVar(),j=g.zAt(k,w).toVar(),B=g.joined(p,M).toVar(),q=g.joined(p,j).toVar(),R=$t(0).toVar();return ce(B.and(q),()=>{R.assign(b(h(V,T),M).sub(b(h(k,w),j)).mul(.5))}).ElseIf(B,()=>{R.assign(b(h(V,T),M).sub(y))}).ElseIf(q,()=>{R.assign(y.sub(b(h(k,w),j)))}),R};this.kernels.refract=m(Gt(()=>{const u=Qe.x,o=Qe.y;ce(u.lessThan(e.nx).and(o.lessThan(e.ny)),()=>{const l=fe(u).toVar(),f=fe(o).toVar(),p=h(l,f).toVar(),y=v(p).toVar(),V=g.zAt(l,f).toVar(),T=it(y).toVar(),k=b(p,V).toVar(),w=e.radius.mul(4),M=e.L.x.greaterThan(0).and(k.x.greaterThan(e.box.x.sub(w))).or(e.L.x.lessThan(0).and(k.x.lessThan(w))).or(e.L.z.greaterThan(0).and(k.z.greaterThan(e.box.z.sub(w)))).or(e.L.z.lessThan(0).and(k.z.lessThan(w)));ce(V.greaterThan(Ge).and(M.not()),()=>{const j=d(l,f,1,0,V),B=d(l,f,0,1,V),q=$t(e.L).toVar(),R=Wa(j,B).toVar();ce(Nt(R,R).greaterThan(1e-12),()=>{q.assign(Ua(R)),ce(Nt(q,e.L).lessThan(0),()=>{q.assign(q.negate())})});const E=Ya(e.L.negate(),q,e.eta).toVar();ce(Nt(E,E).lessThan(1e-6).or(E.y.greaterThan(-.001)),()=>{E.assign(e.L.negate())}),ce(k.y.greaterThan(0),()=>{T.assign(A(k.add(E.mul(k.y.negate().div(E.y))).xz,E))}).Else(()=>{T.assign(A(y,e.L.negate()))})}).Else(()=>{T.assign(A(y,e.L.negate()))}),x.element(g.idx(l,f)).assign(Ga(T,y))})})())}}},Dt=(s,t)=>s[0]*t[0]+s[1]*t[1]+s[2]*t[2],Ts=(s,t)=>[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]],As=s=>{const t=Math.hypot(...s);return[s[0]/t,s[1]/t,s[2]/t]},Ka=class{device;sim;renderer;lightWidth=512;cellPx=4;iterations=3;floorRes=256;splatRel=.6;map;mapRT;scenes;tslRaster=!0;clearTmp=new ot;fsize;lsize;nodes;depth;uX;uY;zA;zB;hits;pDepth;pMesh;pSplat;pInit;pSmooth;pRefract;bg={};tsl;tslPasses=!0;depthRT;L;u;v;o;ext;sMax;sRange;constructor(s,t,i,e,a){this.device=s,this.sim=t,this.renderer=e;const r=s,n=t.box,m=new URLSearchParams(location.search);m.has("cc")&&(this.cellPx=Number(m.get("cc"))),m.has("ci")&&(this.iterations=Number(m.get("ci"))),m.has("cw")&&(this.lightWidth=Number(m.get("cw"))),this.L=As(i),this.u=As(Ts([0,1,0],this.L)),this.v=Ts(this.L,this.u);const z=[];for(const w of[0,n[0]])for(const M of[0,n[1]])for(const j of[0,n[2]])z.push([w,M,j]);const h=z.map(w=>Dt(w,this.u)),b=z.map(w=>Dt(w,this.v)),A=z.map(w=>Dt(w,this.L)),v=.05;if(this.o=[Math.min(...h)-v,Math.min(...b)-v],this.ext=[Math.max(...h)-this.o[0]+v,Math.max(...b)-this.o[1]+v],this.sMax=Math.max(...A)+v,this.sRange=this.sMax-Math.min(...A)+v,this.lsize=[this.lightWidth,Math.round(this.lightWidth*this.ext[1]/this.ext[0])],this.nodes=[Math.ceil(this.lsize[0]/this.cellPx)+1,Math.ceil(this.lsize[1]/this.cellPx)+1],!(this.L[0]>0&&this.L[2]>0))throw new Error("caustics: the wall unfolding assumes light from +x, +z");this.fsize=[Math.round((n[0]+n[1])*this.floorRes),Math.round((n[2]+n[1])*this.floorRes)];const S=s?e?.backend:void 0;if(e){const w=new qs(this.lsize[0],this.lsize[1],At);this.depthRT=new Pt(this.lsize[0],this.lsize[1],{depthTexture:w,depthBuffer:!0}),e.initRenderTarget(this.depthRT),S&&(this.depth=S.get(w).texture)}else this.depth=r.createTexture({label:"cauDepth",size:this.lsize,format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});e?(this.mapRT=new Pt(this.fsize[0],this.fsize[1],{type:ss,format:nt,depthBuffer:!1,magFilter:Yt,minFilter:Yt,generateMipmaps:!1}),e.initRenderTarget(this.mapRT),S&&(this.map=S.get(this.mapRT.texture).texture)):this.map=r.createTexture({label:"causticMap",size:this.fsize,format:"r16float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});const c=this.nodes[0]*this.nodes[1],x={},g=(w,M)=>{if(!e)return r.createBuffer({size:w,usage:GPUBufferUsage.STORAGE});const j=new ht(new Float32Array(w/4),w/4/c);if(x[M]=j,!!S)return S.createStorageAttribute(j),S.get(j).buffer};if(this.zA=g(c*4,"zA"),this.zB=g(c*4,"zB"),this.hits=g(c*16,"hits"),this.depthRT&&(this.tsl=new Xa(x,this.depthRT.depthTexture,this.nodes),a&&(this.scenes=new ka(a,t.n,x.zA,x.hits,this.nodes))),!s){this.tslPasses=this.tslRaster=!0;return}const d=()=>r.createBuffer({size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=d(),this.uY=d();const u=r.createShaderModule({label:"cauDepth",code:Fa});this.pDepth=r.createRenderPipeline({label:"cauDepth",layout:"auto",vertex:{module:u,entryPoint:"vs"},fragment:{module:u,entryPoint:"fs",targets:[]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}});const o=r.createShaderModule({label:"cauNodes",code:_a}),l=w=>r.createComputePipeline({label:"cau."+w,layout:"auto",compute:{module:o,entryPoint:w}});this.pInit=l("init"),this.pSmooth=l("smoothNodes"),this.pRefract=l("refractNodes");const f=r.createShaderModule({label:"cauMap",code:Ia}),p={format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}},y=(w,M)=>r.createRenderPipeline({label:"cau."+w,layout:"auto",vertex:{module:f,entryPoint:w},fragment:{module:f,entryPoint:M,targets:[p]},primitive:{cullMode:"none"}});this.pMesh=y("vsMesh","fsMesh"),this.pSplat=y("vsSplat","fsSplat");const V=(w,M)=>r.createBindGroup({layout:w.getBindGroupLayout(0),entries:M}),T=w=>({binding:0,resource:{buffer:w}}),k=(w,M)=>({binding:w,resource:{buffer:M}});this.bg.depth=V(this.pDepth,[T(this.uX),k(1,t.buffers.pos)]),this.bg.init=V(this.pInit,[T(this.uX),{binding:1,resource:this.depth.createView()},k(3,this.zA)]),this.bg.x=V(this.pSmooth,[T(this.uX),k(2,this.zA),k(3,this.zB)]),this.bg.y=V(this.pSmooth,[T(this.uY),k(2,this.zB),k(3,this.zA)]),this.bg.refract=V(this.pRefract,[T(this.uX),k(2,this.zA),k(4,this.hits)]),this.bg.mesh=V(this.pMesh,[T(this.uX),k(1,this.zA),k(2,this.hits)]),this.bg.splat=V(this.pSplat,[T(this.uX),k(1,this.zA),k(2,this.hits)])}writeParams(s,t){const i=(e,a)=>{const r=new ArrayBuffer(128),n=new Float32Array(r),m=new Uint32Array(r),z=new Int32Array(r);n.set(this.L,0),n[3]=s,n.set(this.u,4),n[7]=this.sMax,n.set(this.v,8),n[11]=this.sRange,n.set(this.o,12),n.set(this.ext,14),n.set(this.sim.box,16),n[19]=t,n.set(this.lsize,20),n[22]=this.cellPx,n[23]=4*s,m[24]=this.nodes[0],m[25]=this.nodes[1],z[26]=e,z[27]=a;const h=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);return n.set(this.fsize,28),n[30]=.7518796992481203,n[31]=this.splatRel*h,r};if(this.tsl){const e=this.tsl;e.L.value.fromArray(this.L),e.u.value.fromArray(this.u),e.v.value.fromArray(this.v),e.box.value.fromArray(this.sim.box),e.o.value.fromArray(this.o),e.ext.value.fromArray(this.ext),e.lsize.value.fromArray(this.lsize),e.radius.value=s,e.sMax.value=this.sMax,e.sRange.value=this.sRange,e.cell.value=this.cellPx,e.jump.value=4*s,e.nx.value=this.nodes[0],e.ny.value=this.nodes[1]}if(this.scenes){const e=this.scenes;for(const r of["L","u","v","o","ext","fsize"])e[r].value.fromArray(this[r]);e.box.value.fromArray(this.sim.box);const a=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);Object.assign(this.scenes.radius,{value:s}),Object.assign(this.scenes.sMax,{value:this.sMax}),Object.assign(this.scenes.sRange,{value:this.sRange}),Object.assign(this.scenes.spray,{value:t}),Object.assign(this.scenes.splat,{value:this.splatRel*a}),Object.assign(this.scenes.nx,{value:this.nodes[0]}),Object.assign(this.scenes.ny,{value:this.nodes[1]})}this.device&&(this.device.queue.writeBuffer(this.uX,0,i(1,0)),this.device.queue.writeBuffer(this.uY,0,i(0,1)))}encode(s,t,i,e){const a=this.renderer,r=this.tslRaster?this.scenes:void 0,n=()=>s??=this.device.createCommandEncoder({label:"fluid.caustics"}),m=()=>{s&&(this.device.queue.submit([s.finish()]),s=void 0)},z=(b,A)=>{m();const v=a.getRenderTarget(),S=a.autoClear,c=a.getClearAlpha();a.getClearColor(this.clearTmp),a.setClearColor(0,0),a.autoClear=!0,a.setRenderTarget(b),a.render(A,es),a.setRenderTarget(v),a.autoClear=S,a.setClearColor(this.clearTmp,c)};if(r)z(this.depthRT,r.depthScene);else{const b=n().beginRenderPass({...e?{timestampWrites:e}:{},colorAttachments:[],depthStencilAttachment:{view:this.depth.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});b.setPipeline(this.pDepth),b.setBindGroup(0,this.bg.depth),b.draw(6,this.sim.n),b.end()}if(this.tsl&&this.tslPasses){m();const b=this.tsl.kernels,A=[b.init];for(let v=0;v<this.iterations;v++)A.push(b.smoothX,b.smoothY);A.push(b.refract),a.compute(A)}else this.encodeNodes(n(),i);if(r)return z(this.mapRT,t===2?r.splatScene:r.meshScene),s;const h=n().beginRenderPass({colorAttachments:[{view:this.map.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});return t===2?(h.setPipeline(this.pSplat),h.setBindGroup(0,this.bg.splat),h.draw(6,this.nodes[0]*this.nodes[1])):(h.setPipeline(this.pMesh),h.setBindGroup(0,this.bg.mesh),h.draw((this.nodes[0]-1)*(this.nodes[1]-1)*6)),h.end(),s}encodeNodes(s,t){const i=Math.ceil(this.nodes[0]/8),e=Math.ceil(this.nodes[1]/8),a=s.beginComputePass(t?{timestampWrites:t}:{});a.setPipeline(this.pInit),a.setBindGroup(0,this.bg.init),a.dispatchWorkgroups(i,e),a.setPipeline(this.pSmooth);for(let r=0;r<this.iterations;r++)a.setBindGroup(0,this.bg.x),a.dispatchWorkgroups(i,e),a.setBindGroup(0,this.bg.y),a.dispatchWorkgroups(i,e);a.setPipeline(this.pRefract),a.setBindGroup(0,this.bg.refract),a.dispatchWorkgroups(i,e),a.end()}},Ha=class{renderer;fluid;caustics;map;strength=Oe(1);enabled=!0;profiler;toTank=Oe(new Re);light;target;mode=2;constructor(s,t,i=[.4,.8,.35]){this.renderer=s,this.fluid=t,this.caustics=new Ka(t.wgsl?t.device:void 0,t.sim,i,t.tsl?s:void 0,t.tsl?.buffers.attrs.pos);const e=Math.hypot(...i);this.light=[i[0]/e,i[1]/e,i[2]/e];const[a,r]=this.caustics.fsize;if(this.caustics.mapRT)this.map=this.caustics.mapRT.texture;else{const n=new Ms(new Uint16Array(a*r),a,r,nt,ss);n.magFilter=n.minFilter=Yt,n.needsUpdate=!0,this.map=n}}tankPosition(s){return this.toTank.mul(kt(s,1)).xyz}insideNode(s){const t=this.fluid.sim.box,i=this.tankPosition(s);return i.x.greaterThan(0).and(i.z.greaterThan(0)).and(i.x.lessThan(t[0])).and(i.z.lessThan(t[2])).and(i.y.lessThan(.05)).select(1,0)}factor(s,t="floor"){const i=this.fluid.sim.box,e=this.tankPosition(s),a=i[1],r=this.light;let n,m,z;t==="floor"?(n=mt(e.x,e.z),m=e.x.greaterThan(0).and(e.z.greaterThan(0)).and(e.x.lessThan(i[0])).and(e.z.lessThan(i[2])).and(e.y.lessThan(.05)),z=1):(n=t==="wallX0"?mt(e.y.negate(),e.z.max(.025)):mt(e.x.max(.025),e.y.negate()),m=e.y.greaterThan(0).and(e.y.lessThan(a)),z=r[1]/Math.max(t==="wallX0"?r[0]:r[2],.05));const h=n.add(a).div(mt(i[0]+a,i[2]+a)),b=Vs(this.map,h).r.mul(z);return m.select(js(be(1),b,this.strength),be(1))}update(s=this.fluid.frame){if(s&&(s.updateWorldMatrix(!0,!1),this.toTank.value.copy(s.matrixWorld).invert()),!this.enabled){this.strength.value=0;return}if(this.strength.value=1,!this.target&&!this.caustics.mapRT&&(this.renderer.initTexture(this.map),this.target=this.renderer.backend.get(this.map).texture,!this.target))return;this.caustics.writeParams(.6*this.fluid.spacing,.3);let t=this.caustics.encode(void 0,this.mode,this.profiler?.slot("caustics.nodes"),this.profiler?.slot("caustics.depth"));this.caustics.mapRT||(t??=this.fluid.device.createCommandEncoder({label:"fluid.caustics.copy"}),t.copyTextureToTexture({texture:this.caustics.map},{texture:this.target},this.caustics.fsize)),t&&this.fluid.device.queue.submit([t.finish()])}};const Ss={count:32768,R:1,wall:.14,floorY:.32,rimY:.72,fill:.25,pump:{r:.07,h:.25,accel:70},stone:15195339,thicknessScale:4};async function Za({renderer:s,scene:t,garden:i,keyDir:e}){if(!await vs.isSupported(s))return null;const a=Ss,r=2*a.R+.1,n=[r,1.6,r],m=r/2,z=a.R*Math.SQRT1_2*.98,h=await vs.create(s,{count:a.count,box:n,blocks:[{o:[m-z,0,m-z],s:[2*z,a.fill,2*z]}]}),b=new us;b.position.set(-m,a.floorY,-m),b.userData.noBake=!0,t.add(b),h.frame=b,h.addSdfCollider(f=>be(a.R).sub(Ne(f.x.sub(m),0,f.z.sub(m)).length()));const A=a.pump;h.addForce(f=>{const y=Ne(f.x.sub(m),0,f.z.sub(m)).length().lessThan(A.r).and(f.y.lessThan(A.h));return Ne(0,y.select(be(A.accel),be(0)),0)});const v=new Ha(s,h,[Math.abs(e.x)||.01,e.y,Math.abs(e.z)||.01]),S=new ls({color:a.stone,roughness:.6}),c=[[a.R+a.wall,0],[a.R+a.wall,a.rimY],[a.R,a.rimY],[a.R,a.floorY]].map(([f,p])=>new Ce(f,p)),x=new Bt(new ta(c,96),S);x.castShadow=x.receiveShadow=!0;const g=new ls({roughness:.7});g.colorNode=Ne(new ot(9411214)).mul(v.factor(Xs,"floor"));const d=new Bt(new sa(a.R+.01,96),g);d.rotation.x=-Math.PI/2,d.position.y=a.floorY+.001,d.receiveShadow=!0;const u=new us;u.add(x,d),u.userData.noBake=!0,t.add(u);const o=new Ca(s,h);o.material.ior=1.2,o.thicknessScale.value=Ss.thicknessScale,b.add(o);const l=new Ea(h,o);return b.add(l),i.poolProbe.exclude.push(b),i.poolProbe.dirty(),{fluid:h,water:o,foam:l,caustics:v,tank:b,basin:u,update(f){h.step(Math.min(f,1/30)),v.update()}}}export{Ss as FOUNTAIN,Za as buildFountain};
