import{S as Jt,f as ve,v as ot,u as de,a as jt,b as mt,m as Mt,t as Gs,M as Js,c as vt,s as Et,d as Zt,e as Zs,i as ms,g as ei,h as ti,j as si,k as Ot,l as ii,T as tt,n as ai,o as ri,N as Bt,p as vs,q as gs,r as ni}from"./three.webgpu-Cxyzrlk7.js";import{V as X,h as Fe,Q as xs,K as Is,a1 as lt,H as ds,U as es,M as _t,k as Te,a4 as qt,a as ct,B as ts,aN as $t,a3 as xt,a0 as Os,_ as oi,d as li,A as bs,am as ci,af as ui,a6 as ut,aO as Ls,an as Ds,D as Pt,t as ss,ai as di,aa as hi,a8 as fi,G as ys,L as pi,v as mi}from"./three.core-DTcvnwAT.js";var Ns=`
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
`,vi={pos:"array<vec4f>",vel:"array<vec4f>",pred:"array<vec4f>",posS:"array<vec4f>",velS:"array<vec4f>",predS:"array<vec4f>",predL:"array<vec4f>",foam:"array<f32>",foamS:"array<f32>",cellRank:"array<vec2u>",cellStart:"array<u32>",cellCount:"array<u32>",blockSum:"array<u32>",blockOff:"array<u32>",aniso:"array<vec4f>"},st=(s,t)=>`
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
  }`,dt={predict:{bindings:["pos:r","vel:rw","pred:rw"],limit:"p",body:`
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
    aniso[4u * i + 3u] = vec4f(G[0].z, G[1].z, G[2].z, ext.z);`}};dt.copyPred={bindings:["pos:r","pred:rw"],limit:"p",body:"pred[i] = pos[i];"};dt.anisoS={...dt.aniso,bindings:["pos:r","posS:r","cellStart:r","cellCount:r","aniso:rw"],body:dt.aniso.body.replaceAll("pos[j]","posS[j]")};function Ws(s,t){const[i,e]=s.split(":"),a=e==="atomic"?"array<atomic<u32>>":vi[i];return`@group(0) @binding(${t}) var<storage, ${e==="r"?"read":"read_write"}> ${i}: ${a};`}var Z={ta:[10,25],ke:[1,4],rate:8,life:2,debug:0};function gi(s){const t=s.bindings.map((e,a)=>Ws(e,a+1)).join(`
`),i=s.limit==="p"?"params.numParticles":"params.numCells";return`${Ns}
const FOAM_TA = vec2f(${Z.ta[0].toFixed(4)}, ${Z.ta[1].toFixed(4)});
const FOAM_KE = vec2f(${Z.ke[0].toFixed(4)}, ${Z.ke[1].toFixed(4)});
const FOAM_RATE = ${Z.rate.toFixed(4)};
const FOAM_LIFE = ${Z.life.toFixed(4)};
const FOAM_DEBUG = ${Z.debug|0}; // 1: foam = trapped-air potential, 2: kinetic energy (calibration)
${t}
@compute @workgroup_size(128)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let i = gid.x;
  if (i >= ${i}) { return; }
  ${s.body}
}`}var Ee=1024,hs=s=>`${Ns}
${s.map((t,i)=>Ws(t,i+1)).join(`
`)}
var<workgroup> part: array<u32, 256>;`,Us=`
  for (var off = 1u; off < 256u; off = off << 1u) {
    var v = 0u;
    if (t >= off) { v = part[t - off]; }
    workgroupBarrier();
    part[t] += v;
    workgroupBarrier();
  }`,We=[{name:"scanReduce",bindings:["cellCount:r","blockSum:rw"],limit:"b",source:""},{name:"scanBlocks",bindings:["blockSum:r","blockOff:rw"],limit:"one",source:""},{name:"scanApply",bindings:["cellCount:r","blockOff:r","cellStart:rw"],limit:"b",source:""}];We[0].source=`${hs(We[0].bindings)}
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
}`;We[1].source=`${hs(We[1].bindings)}
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) t: u32) {
  let n = (params.numCells + 1023u) / ${Ee}u;
  let chunk = (n + 255u) / 256u;
  let b = t * chunk;
  let e = min(b + chunk, n);
  var s = 0u;
  for (var k = b; k < e; k++) { s += blockSum[k]; }
  part[t] = s;
  workgroupBarrier();${Us}
  var acc = 0u;
  if (t > 0u) { acc = part[t - 1u]; }
  for (var k = b; k < e; k++) {
    blockOff[k] = acc;
    acc += blockSum[k];
  }
}`;We[2].source=`${hs(We[2].bindings)}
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
  workgroupBarrier();${Us}
  var acc = blockOff[wg.x];
  if (t > 0u) { acc += part[t - 1u]; }
  for (var k = 0u; k < 4u; k++) {
    if (base + k < params.numCells) { cellStart[base + k] = acc; }
    acc += c[k];
  }
}`;var ws=960,xi=class{device;n;d;h;rho0;gridDim;numCells;cell;box;buffers={};substeps;iterations;epsRel=.1;scorrRel=.02;xsph=.05;omega=1;vorticity=.4;gravity=[0,-9.81,0];obstacle=[0,0,0,0];pump=[0,0,0,0];pumpTop=.15;colliders=[];params;hasWgsl;upload;paramData=new ArrayBuffer(ws);f32=new Float32Array(this.paramData);u32=new Uint32Array(this.paramData);passes={};initial;denom;constructor(s,t){this.device=s;const{box:i,block:e}=t;this.box=i,this.substeps=t.substeps,this.iterations=t.iterations;const a=t.blocks??[{o:[0,0,0],s:e}],r=a.reduce((o,d)=>o+d.s[0]*d.s[1]*d.s[2],0),n=t.fillMask,v=(o,d)=>{let f=0;for(const y of a){const[V,A,T]=y.s.map(S=>Math.max(1,Math.floor(S/o)));for(let S=0;S<T;S++)for(let M=0;M<A;M++)for(let j=0;j<V;j++){const q=y.o[0]+(j+.5)*o,B=y.o[1]+(M+.5)*o,P=y.o[2]+(S+.5)*o;n&&!n(q,B,P)||(f++,d?.(q,B,P))}}return f};let h=Math.cbrt(r/t.targetCount);if(n)for(let o=0;o<4;o++){const d=v(h);if(!d)break;h*=Math.cbrt(d/t.targetCount)}if(this.n=v(h),!this.n)throw new Error("particle-fluids: the initial water is empty (blocks / fillMask)");this.d=h,this.h=2*h,this.cell=this.h/(t.cellDiv??1),this.gridDim=i.map(o=>Math.ceil(o/this.cell)),this.numCells=this.gridDim[0]*this.gridDim[1]*this.gridDim[2];const l=new Float32Array(this.n*4);let x=0,w=12345;const b=()=>((w=w*1664525+1013904223>>>0)/4294967296-.5)*.02*h;v(h,(o,d,f)=>{l[x++]=o+b(),l[x++]=d+b(),l[x++]=f+b(),l[x++]=0}),this.initial=l;const{rho0:k,denom:c}=bi(h,this.h);this.rho0=k,this.denom=c;const z=this.n*16,g=(o,d)=>{if(t.alloc){this.buffers[o]=t.alloc(o,Math.max(16,d),o==="pos"?this.initial:void 0);return}this.buffers[o]=s.createBuffer({label:o,size:Math.max(16,d),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})};for(const o of["pos","vel","pred","posS","velS","predS","predL"])g(o,z);g("foam",this.n*4),g("foamS",this.n*4),g("aniso",this.n*64),g("cellRank",this.n*8),g("cellStart",this.numCells*4),g("cellCount",this.numCells*4);const m=Math.ceil(this.numCells/Ee);g("blockSum",m*4),g("blockOff",m*4),this.hasWgsl=t.wgsl!==!1,this.upload=t.upload,this.hasWgsl&&(this.params=s.createBuffer({label:"simParams",size:ws,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}));const u=typeof location<"u"?new URLSearchParams(location.search):new URLSearchParams,p=(o,d)=>u.get(o)?.split(",").map(Number)??d;if(Z.ta=p("fta",Z.ta),Z.ke=p("fke",Z.ke),u.has("fr")&&(Z.rate=Number(u.get("fr"))),u.has("fl")&&(Z.life=Number(u.get("fl"))),u.has("fdbg")&&(Z.debug=Number(u.get("fdbg"))),this.hasWgsl)for(const[o,d]of Object.entries(dt))this.passes[o]=this.makePass(o,gi(d),d.bindings,d.limit);if(this.hasWgsl)for(const o of We)this.passes[o.name]=this.makePass(o.name,o.source,o.bindings,o.limit);this.reset(),this.writeParams([0,0,0],[0,0,0],0,1/60)}makePass(s,t,i,e){const a=this.device.createShaderModule({label:s,code:t}),r=this.device.createComputePipeline({label:s,layout:"auto",compute:{module:a,entryPoint:"main"}}),n=[{binding:0,resource:{buffer:this.params}}];return i.forEach((v,h)=>n.push({binding:h+1,resource:{buffer:this.buffers[v.split(":")[0]]}})),{pipeline:r,bindGroup:this.device.createBindGroup({label:s,layout:r.getBindGroupLayout(0),entries:n}),limit:e}}reset(){if(this.upload){this.upload("pos",this.initial),this.upload("vel",new Float32Array(this.n*4)),this.upload("foam",new Float32Array(this.n));return}this.device.queue.writeBuffer(this.buffers.pos,0,this.initial),this.device.queue.writeBuffer(this.buffers.vel,0,new Float32Array(this.n*4)),this.device.queue.writeBuffer(this.buffers.foam,0,new Float32Array(this.n))}writeParams(s,t,i,e){const a=this.f32,r=this.u32,n=this.h,v=e/this.substeps;a.set(this.box,0),a[3]=n,a.set(this.gravity,4),a[7]=v,a.set(s,8),a[11]=.25,a.set(t,12),a[15]=i,r.set(this.gridDim,16),r[19]=this.n,a[20]=this.rho0,a[21]=this.epsRel*this.denom,a[22]=this.scorrRel/this.denom,a[23]=this.xsph,a[24]=315/(64*Math.PI*n**9),a[25]=45/(Math.PI*n**6),a[26]=Ys(.2*n,n),a[27]=.5*this.d,r[28]=this.numCells,a[29]=.5*n/v*4,a[30]=.5*this.d,a[31]=this.cell,a[32]=this.omega,a[33]=this.vorticity,a[34]=this.pumpTop,a.set(this.obstacle,36),a.set(this.pump,40);const h=Math.min(this.colliders.length,16);r[44]=h;for(let l=0;l<h;l++)a.set(this.colliders[l],48+12*l);this.params&&this.device.queue.writeBuffer(this.params,0,this.paramData)}schedule(){const s=[];for(let t=0;t<this.substeps;t++){s.push("predict","clear","count","scanReduce","scanBlocks","scanApply","scatter","scatterFoam");for(let i=0;i<this.iterations;i++)s.push("lambda","delta");s.push("velUpdate","final")}return s}dispatch(s,t){const i=this.passes[t],e=i.limit==="one"?1:i.limit==="b"?Math.ceil(this.numCells/Ee):Math.ceil((i.limit==="p"?this.n:this.numCells)/128);s.setPipeline(i.pipeline),s.setBindGroup(0,i.bindGroup),s.dispatchWorkgroups(e)}encodeAniso(s){if(this.posSorted){this.dispatch(s,"aniso");return}for(const t of["copyPred","clear","count","scanReduce","scanBlocks","scanApply","scatter","anisoS"])this.dispatch(s,t)}posSorted=!0;encode(s){for(const t of this.schedule())this.dispatch(s,t)}encodeProfiled(s,t){for(const i of this.schedule()){const e=s.beginComputePass({timestampWrites:t.slot("sim."+i)});this.dispatch(e,i),e.end()}}};function Ys(s,t){const i=t*t-s*s;return i>0?315/(64*Math.PI*t**9)*i*i*i:0}function bi(s,t){const i=Math.ceil(t/s);let e=0;const a=[];for(let n=-i;n<=i;n++)for(let v=-i;v<=i;v++)for(let h=-i;h<=i;h++){const l=h*s,x=v*s,w=n*s,b=Math.hypot(l,x,w);if(!(b>=t)&&(e+=Ys(b,t),b>0)){const k=-45/(Math.PI*t**6)*(t-b)**2/b;a.push([k*l,k*x,k*w])}}let r=0;for(const n of a)r+=(n[0]**2+n[1]**2+n[2]**2)/(e*e);return{rho0:e,denom:r}}var{Fn:ie,If:_,Loop:Ae,atomicAdd:yi,atomicStore:wi,clamp:$e,floor:zs,instanceIndex:Se,invocationLocalIndex:Lt,ivec3:Xe,select:xe,storage:zi,uint:O,uniform:Ve,uvec2:ki,vec4:Pe,workgroupArray:Dt,workgroupBarrier:Ke,workgroupId:bt,uniformArray:Ti,vec3:ee,float:ae,int:Re,length:be,normalize:Ai,dot:Ce,cross:yt,abs:Si,exp:Vi,max:it,min:ks,sqrt:wt,Continue:ji}=tt,Ts={pos:["vec4",4,"f"],vel:["vec4",4,"f"],pred:["vec4",4,"f"],posS:["vec4",4,"f"],velS:["vec4",4,"f"],predS:["vec4",4,"f"],predL:["vec4",4,"f"],foam:["float",1,"f"],foamS:["float",1,"f"],aniso:["vec4",4,"f"],cellRank:["uvec2",2,"u"],cellStart:["uint",1,"u"],cellCount:["uint",1,"u"],blockSum:["uint",1,"u"],blockOff:["uint",1,"u"]},Mi=class{renderer;shared;attrs={};constructor(s,t=!0){this.renderer=s,this.shared=t}alloc=(s,t,i)=>{const[,e,a]=Ts[s],r=Math.max(1,Math.ceil(t/4/e)),n=a==="f"?new Float32Array(r*e):new Uint32Array(r*e);i&&n.set(i);const v=s==="pos"||s==="foam"?new Jt(n,e):new vt(n,e);if(this.attrs[s]=v,!this.shared)return;const h=this.renderer.backend;return h.createStorageAttribute(v),h.get(v).buffer};live=!1;upload=(s,t)=>{if(!this.live)return;const i=this.attrs[s];i.array.set(t),i.needsUpdate=!0};node(s){const[t,i]=Ts[s],e=this.attrs[s];return zi(e,t,e.array.length/i)}},Bi=class{sim;bufs;kernels={};buffers;forces=[];sdfs=[];time=Ve(0);dt=Ve(0);n=Ve(0,"uint");numCells=Ve(0,"uint");cell=Ve(0);gx=Ve(0,"uint");gy=Ve(0,"uint");gz=Ve(0,"uint");numColliders=Ve(0,"uint");pv=Array.from({length:60},()=>new ci);pa=Ti(this.pv,"vec4");constructor(s,t){this.sim=s,this.bufs=t,this.buffers=t;const i=t,{n:e,numCells:a}=s,r=l=>i.node(l),n=this;{const l=r("posS"),x=r("predS"),w=r("velS");this.kernels.velUpdate=ie(()=>{const b=Se;_(b.lessThan(n.n),()=>{const k=w.element(b);k.assign(Pe(x.element(b).xyz.sub(l.element(b).xyz).div(n.dt),k.w))})})().compute(e,[128])}{const l=r("cellCount").toAtomic();this.kernels.clear=ie(()=>{const x=Se;_(x.lessThan(n.numCells),()=>{wi(l.element(x),O(0))})})().compute(a,[128])}{const l=r("pred"),x=r("cellRank"),w=r("cellCount").toAtomic();this.kernels.count=ie(()=>{const b=Se;_(b.lessThan(n.n),()=>{const k=$e(Xe(zs(l.element(b).xyz.div(n.cell))),Xe(0),Xe(n.gx,n.gy,n.gz).sub(1)),c=O(k.x).add(n.gx.mul(O(k.y).add(n.gy.mul(O(k.z))))).toVar();x.element(b).assign(ki(c,yi(w.element(c),O(1))))})})().compute(e,[128])}const v=Math.ceil(a/Ee);{const l=r("cellCount"),x=r("blockSum"),w=Dt("uint",256);this.kernels.scanReduce=ie(()=>{const b=Lt,k=bt.x.mul(Ee).add(b.mul(4)),c=O(0).toVar();Ae(4,({i:g})=>{const m=k.add(O(g));_(m.lessThan(n.numCells),()=>{c.addAssign(l.element(m))})}),w.element(b).assign(c),Ke();const z=O(128).toVar();Ae(z.greaterThan(0),()=>{_(b.lessThan(z),()=>{w.element(b).addAssign(w.element(b.add(z)))}),Ke(),z.shiftRightAssign(1)}),_(b.equal(0),()=>{x.element(bt.x).assign(w.element(O(0)))})})().compute(v*256,[256])}const h=(l,x)=>{const w=O(1).toVar();Ae(w.lessThan(256),()=>{const b=O(0).toVar();_(x.greaterThanEqual(w),()=>{b.assign(l.element(x.sub(w)))}),Ke(),l.element(x).addAssign(b),Ke(),w.shiftLeftAssign(1)})};{const l=r("blockSum"),x=r("blockOff"),w=Dt("uint",256),b=v,k=Math.ceil(b/256);this.kernels.scanBlocks=ie(()=>{const c=Lt,z=c.mul(k),g=z.add(k).min(b),m=O(0).toVar(),u=z.toVar();Ae(u.lessThan(g),()=>{m.addAssign(l.element(u)),u.addAssign(1)}),w.element(c).assign(m),Ke(),h(w,c);const p=xe(c.greaterThan(0),w.element(c.sub(1).max(0)),O(0)).toVar();u.assign(z),Ae(u.lessThan(g),()=>{x.element(u).assign(p),p.addAssign(l.element(u)),u.addAssign(1)})})().compute(256,[256])}{const l=r("cellCount"),x=r("blockOff"),w=r("cellStart"),b=Dt("uint",256);this.kernels.scanApply=ie(()=>{const k=Lt,c=bt.x.mul(Ee).add(k.mul(4)).toVar(),z=xe(c.lessThan(n.numCells),l.element(c),O(0)).toVar(),g=xe(c.add(1).lessThan(n.numCells),l.element(c.add(1)),O(0)).toVar(),m=xe(c.add(2).lessThan(n.numCells),l.element(c.add(2)),O(0)).toVar(),u=xe(c.add(3).lessThan(n.numCells),l.element(c.add(3)),O(0)).toVar();b.element(k).assign(z.add(g).add(m).add(u)),Ke(),h(b,k);const p=x.element(bt.x).toVar();_(k.greaterThan(0),()=>{p.addAssign(b.element(k.sub(1)))});const o=(d,f)=>{_(c.add(d).lessThan(n.numCells),()=>{w.element(c.add(d)).assign(p)}),p.addAssign(f)};o(0,z),o(1,g),o(2,m),o(3,u)})().compute(v*256,[256])}this.buildSolver()}helpers(){const s=this,t=this.pa,i=g=>t.element(g),e=i(0).w,a=i(5).x,r=i(6).x,n=i(6).y,v=i(6).w,h=ie(([g])=>{const m=e.mul(e).sub(g);return r.mul(m).mul(m).mul(m)}),l=ie(([g])=>{const m=g.mul(O(747796405)).add(O(2891336453)).toVar();return m.assign(m.shiftRight(m.shiftRight(O(28)).add(O(4))).bitXor(m).mul(O(277803737))),m.shiftRight(O(22)).bitXor(m)}).setLayout({name:"hash",type:"uint",inputs:[{name:"x",type:"uint"}]}),x=ie(([g])=>{const m=l(g).toVar(),u=l(m).toVar(),p=l(u).toVar();return ee(ae(m),ae(u),ae(p)).div(4294967295).mul(2).sub(1)}).setLayout({name:"hash3",type:"vec3",inputs:[{name:"x",type:"uint"}]}),w=ie(([g,m,u,p])=>{const o=ee(0).toVar();return _(m.lessThan(e.mul(1e-5)),()=>{const d=Ai(x(l(ks(u,p)).bitXor(it(u,p))).add(ee(.001)));o.assign(n.negate().mul(e).mul(e).mul(xe(u.lessThan(p),d,d.negate())))}).Else(()=>{const d=e.sub(m);o.assign(n.negate().mul(d).mul(d).div(m).mul(g))}),o}),b=(g,m)=>{const u=yt(g.xyz,m).mul(2);return m.add(g.w.mul(u)).add(yt(g.xyz,u))},k=ie(([g,m])=>{const u=ee(v).add(x(m.bitXor(O(2654435769))).mul(.5).add(.5).mul(v.mul(.5))).toVar(),p=$e(g,u,i(0).xyz.sub(u)).toVar(),o=i(9);_(o.w.greaterThan(0),()=>{const d=p.sub(o.xyz).toVar(),f=be(d),y=o.w.add(u.x);_(f.lessThan(y),()=>{p.assign(o.xyz.add(xe(f.greaterThan(1e-6),d.div(f),ee(0,1,0)).mul(y)))})}),Ae({start:O(0),end:s.numColliders,type:"uint",name:"k"},({k:d})=>{const f=t.element(O(12).add(d.mul(3))).toVar(),y=t.element(O(13).add(d.mul(3))).toVar(),V=t.element(O(14).add(d.mul(3))).toVar(),A=u.x;_(f.w.equal(1),()=>{const T=p.sub(f.xyz).toVar(),S=be(T),M=y.x.add(A);_(S.lessThan(M),()=>{p.assign(f.xyz.add(xe(S.greaterThan(1e-6),T.div(S),ee(0,1,0)).mul(M)))})}).Else(()=>{const T=b(Pe(V.xyz.negate(),V.w),p.sub(f.xyz)).toVar(),S=y.xyz.add(ee(A)).toVar(),M=S.sub(Si(T)).toVar();_(M.x.greaterThan(0).and(M.y.greaterThan(0)).and(M.z.greaterThan(0)),()=>{const j=T.toVar();_(M.x.lessThanEqual(M.y).and(M.x.lessThanEqual(M.z)),()=>{j.x.assign(xe(T.x.greaterThanEqual(0),S.x,S.x.negate()))}).ElseIf(M.y.lessThanEqual(M.z),()=>{j.y.assign(xe(T.y.greaterThanEqual(0),S.y,S.y.negate()))}).Else(()=>{j.z.assign(xe(T.z.greaterThanEqual(0),S.z,S.z.negate()))}),p.assign(f.xyz.add(b(V,j)))})})});for(const d of s.sdfs){const f=v.mul(.5),y=ae(d(p,s.time)).toVar();_(y.lessThan(u.x),()=>{const V=ee(f,0,0),A=ee(0,f,0),T=ee(0,0,f),S=ee(ae(d(p.add(V),s.time)).sub(ae(d(p.sub(V),s.time))),ae(d(p.add(A),s.time)).sub(ae(d(p.sub(A),s.time))),ae(d(p.add(T),s.time)).sub(ae(d(p.sub(T),s.time)))).toVar(),M=be(S).toVar();_(M.greaterThan(1e-9),()=>{p.subAssign(S.div(M).mul(y.sub(u.x)))})})}return p});return{v:i,h:e,rho0:a,Wpoly6:h,gradSpiky:w,clampBox:k,cellCoord:g=>$e(Xe(zs(g.div(i(7).w))),Xe(0),Xe(s.gx,s.gy,s.gz).sub(1)),cellIndex:(g,m,u)=>O(g).add(s.gx.mul(O(m).add(s.gy.mul(O(u)))))}}neighbors(s,t,i,e,a){const r=this,n=Math.round(this.sim.h/this.sim.cell),v=s.cellCoord(e).toVar(),h=it(v.x.sub(n),Re(0)).toVar(),l=ks(v.x.add(n),Re(r.gx).sub(1)).toVar();Ae({start:Re(-n),end:Re(n),condition:"<=",type:"int",name:"dz"},({dz:x})=>{Ae({start:Re(-n),end:Re(n),condition:"<=",type:"int",name:"dy"},({dy:w})=>{const b=v.y.add(w).toVar(),k=v.z.add(x).toVar();_(b.lessThan(0).or(k.lessThan(0)).or(b.greaterThanEqual(Re(r.gy))).or(k.greaterThanEqual(Re(r.gz))),()=>{ji()});const c=s.cellIndex(h,b,k).toVar(),z=s.cellIndex(l,b,k).toVar();Ae({start:t.element(c).toVar(),end:t.element(z).add(i.element(z)).toVar(),type:"uint",name:"j"},({j:g})=>{a(g)})})})}buildSolver(){const s=this,t=this.bufs,i=this.sim.n,e=l=>t.node(l),a=this.helpers(),{v:r,h:n,rho0:v}=a,h=r(1).w;{const l=e("pos"),x=e("vel"),w=e("pred");this.kernels.predict=ie(()=>{const b=Se;_(b.lessThan(s.n),()=>{const k=l.element(b).xyz.toVar(),c=x.element(b).xyz.add(r(1).xyz.mul(h)).toVar();if(s.forces.length){const m=c.toVar();for(const u of s.forces)c.addAssign(ee(u(k,m,s.time)).mul(h))}_(r(3).w.greaterThan(0),()=>{const m=be(k.sub(r(2).xyz)).toVar();_(m.lessThan(r(2).w),()=>{const u=ae(1).sub(m.div(r(2).w));c.assign(Mt(c,r(3).xyz,$e(u.mul(u).mul(r(3).w),0,1)))})});const z=r(10);_(z.w.greaterThan(0).and(k.y.lessThan(r(8).z)).and(be(k.xz.sub(z.xy)).lessThan(z.z)),()=>{c.assign(ee(c.x.mul(.8),it(c.y,z.w),c.z.mul(.8)))});const g=be(c).toVar();_(g.greaterThan(r(7).y),()=>{c.mulAssign(r(7).y.div(g))}),x.element(b).assign(Pe(c,x.element(b).w)),w.element(b).assign(Pe(a.clampBox(k.add(c.mul(h)),b),0))})})().compute(i,[128])}{const l=e("pos"),x=e("vel"),w=e("pred"),b=e("cellRank"),k=e("cellStart"),c=e("posS"),z=e("velS"),g=e("predS"),m=e("foam"),u=e("foamS");this.kernels.scatter=ie(()=>{const p=Se;_(p.lessThan(s.n),()=>{const o=b.element(p).toVar(),d=k.element(o.x).add(o.y).toVar();c.element(d).assign(l.element(p)),z.element(d).assign(x.element(p)),g.element(d).assign(w.element(p))})})().compute(i,[128]),this.kernels.scatterFoam=ie(()=>{const p=Se;_(p.lessThan(s.n),()=>{const o=b.element(p).toVar();u.element(k.element(o.x).add(o.y)).assign(m.element(p))})})().compute(i,[128])}{const l=e("predS"),x=e("cellStart"),w=e("cellCount"),b=e("predL");this.kernels.lambda=ie(()=>{const k=Se;_(k.lessThan(s.n),()=>{const c=l.element(k).xyz.toVar(),z=n.mul(n).toVar(),g=ae(0).toVar(),m=ee(0).toVar(),u=ae(0).toVar();this.neighbors(a,x,w,c,o=>{const d=c.sub(l.element(o).xyz).toVar(),f=Ce(d,d).toVar();_(f.lessThan(z),()=>{g.addAssign(a.Wpoly6(f)),_(o.notEqual(k),()=>{const y=a.gradSpiky(d,wt(f),k,o).div(v).toVar();m.addAssign(y),u.addAssign(Ce(y,y))})})});const p=it(g.div(v).sub(1),0);b.element(k).assign(Pe(c,p.negate().div(u.add(Ce(m,m)).add(r(5).y))))})})().compute(i,[128])}{const l=e("predL"),x=e("cellStart"),w=e("cellCount"),b=e("predS");this.kernels.delta=ie(()=>{const k=Se;_(k.lessThan(s.n),()=>{const c=l.element(k).toVar(),z=c.xyz.toVar(),g=c.w.toVar(),m=n.mul(n).toVar(),u=ee(0).toVar();this.neighbors(a,x,w,z,o=>{_(o.notEqual(k),()=>{const d=l.element(o).toVar(),f=z.sub(d.xyz).toVar(),y=Ce(f,f).toVar();_(y.lessThan(m),()=>{const V=a.Wpoly6(y).div(r(6).z).toVar(),A=V.mul(V).toVar(),T=r(5).z.negate().mul(A).mul(A);u.addAssign(g.add(d.w).add(T).mul(a.gradSpiky(f,wt(y),k,o)))})})}),u.mulAssign(r(8).x.div(v));const p=be(u).toVar();_(p.greaterThan(r(7).z),()=>{u.mulAssign(r(7).z.div(p))}),b.element(k).assign(Pe(a.clampBox(z.add(u),k),0))})})().compute(i,[128])}{if(Z.debug)throw new Error("TSL solver: foam debug modes (fdbg) are WGSL-only");const l=e("predS"),x=e("velS"),w=e("cellStart"),b=e("cellCount"),k=e("foamS"),c=e("pos"),z=e("vel"),g=e("foam"),[m,u]=Z.ta,[p,o]=Z.ke;this.kernels.final=ie(()=>{const d=Se;_(d.lessThan(s.n),()=>{const f=l.element(d).xyz.toVar(),y=x.element(d).xyz.toVar(),V=n.mul(n).toVar(),A=x.element(d).w.toVar(),T=ee(0).toVar(),S=ee(0).toVar(),M=ee(0).toVar(),j=a.Wpoly6(ae(0)).toVar(),q=Ce(y,y).mul(.5).greaterThan(p).toVar(),B=ae(0).toVar(),P=r(8).y;this.neighbors(a,w,b,f,G=>{_(G.notEqual(d),()=>{const K=f.sub(l.element(G).xyz).toVar(),he=Ce(K,K).toVar();_(he.lessThan(V),()=>{const U=x.element(G).toVar(),N=U.xyz.sub(y).toVar(),H=a.Wpoly6(he).toVar();T.addAssign(N.mul(H)),j.addAssign(H);const oe=be(N).toVar();_(q.and(oe.greaterThan(1e-6)),()=>{const Q=wt(he).toVar();B.addAssign(oe.mul(ae(1).sub(Ce(N.negate().div(oe),K.div(it(Q,1e-6))))).mul(ae(1).sub(Q.div(n))))}),_(P.greaterThan(0),()=>{const Q=a.gradSpiky(K,wt(he),d,G).toVar();S.addAssign(yt(Q,N)),M.addAssign(U.w.sub(A).mul(Q))})})})}),S.divAssign(v);const F=y.add(r(5).w.mul(T).div(v)).toVar();_(P.greaterThan(0),()=>{const G=be(M).toVar();_(G.greaterThan(1e-9),()=>{F.addAssign(h.mul(P).mul(yt(M.div(G),S)))})});const $=be(F).toVar();_($.greaterThan(r(7).y),()=>{F.mulAssign(r(7).y.div($))}),z.element(d).assign(Pe(F,be(S)));const L=Ce(F,F).mul(.5).toVar(),D=$e(B.sub(m).div(u-m),0,1).mul($e(L.sub(p).div(o-p),0,1));g.element(d).assign($e(k.element(d).mul(Vi(h.negate().div(Z.life))).add(h.mul(Z.rate).mul(D)),0,1)),c.element(d).assign(Pe(f,j.div(v)))})})().compute(i,[128])}}rebuild(){this.buildSolver()}syncParams(){const s=new Float32Array(this.sim.paramData),t=new Uint32Array(this.sim.paramData);this.dt.value=s[7],this.gx.value=t[16],this.gy.value=t[17],this.gz.value=t[18],this.n.value=t[19],this.numCells.value=t[28],this.cell.value=s[31],this.numColliders.value=t[44];for(let i=0;i<this.pv.length;i++)this.pv[i].fromArray(s,4*i)}};function qi(s,t){const i=s.fillMask;if(s.shape!=="cylinder")return i;const e=Math.min(t[0],t[2])/2-.02,a=t[0]/2,r=t[2]/2;return(n,v,h)=>Math.hypot(n-a,h-r)<e&&(!i||i(n,v,h))}var Pi=class extends Error{name="FluidUnsupportedError"},As=class Rt{renderer3;sim;count;spacing;positions;foam;foamTarget;get device(){return this.renderer3.backend.device}wgsl;target;paused=!1;profiler;tsl;tslKernels=new Set;renderer;constructor(t,i,e,a,r,n,v){this.renderer3=t,this.foam=n,this.foamTarget=v,this.wgsl=i,this.sim=e,this.count=e.n,this.spacing=e.d,this.positions=a,this.target=r}static async isSupported(t){return await t.init(),t.backend.isWebGPUBackend===!0}static async create(t,i={}){await t.init();const e=t.backend;if(!await Rt.isSupported(t))throw new Pi("particle-fluids needs the WebGPU backend; three.js is on its WebGL2 fallback");const a=i.box??[2,1.4,1],r={targetCount:i.count??32768,box:a,block:[.75,1.1,1],blocks:i.blocks,fillMask:qi(i,a),substeps:i.substeps??2,iterations:i.iterations??2,cellDiv:2},n=(i.solver??"tsl")==="tsl",v=!n||!!i.withReference||!!i.wgslPasses,h=n?new Mi(t,v):void 0;h&&(r.alloc=h.alloc,i.withReference||(r.wgsl=!1,r.upload=h.upload));const l=new xi(v?e.device:void 0,r);let x;if(h){const w=h.attrs.pos,b=h.attrs.foam;x=new Rt(t,v,l,w,l.buffers.pos,b,l.buffers.foam)}else{const w=new Jt(l.n,4);e.createStorageAttribute(w);const b=e.get(w).buffer;if(!b)throw new Error("three.js did not allocate the storage attribute");const k=new Jt(l.n,1);e.createStorageAttribute(k),x=new Rt(t,!0,l,w,b,k,e.get(k).buffer)}if(h&&(x.tsl=new Bi(l,h),x.tslKernels=new Set(Object.keys(x.tsl.kernels)),x.renderer=t),i.shape==="cylinder"){if(!x.tsl)throw new Error("shape 'cylinder' needs the TSL solver");const w=Math.min(a[0],a[2])/2,b=a[0]/2,k=a[2]/2;x.addSdfCollider(c=>ve(w).sub(ot(c.x.sub(b),c.z.sub(k)).length()))}return x.copyOut(),x}frame=null;gravity=new X(0,-9.81,0);colliders=[];addSphereCollider(t,i){return this.add({object:t,kind:"sphere",size:new X(i,i,i)})}addBoxCollider(t,i){const e=Array.isArray(i)?new X(...i):i.clone();return this.add({object:t,kind:"box",size:e})}time=0;addForce(t){return this.needTsl("addForce").forces.push(t),this.tsl.rebuild(),t}addJet(t){const i=new X(...t.direction??[0,1,0]).normalize(),e={position:de(new X(...t.position)),direction:de(i),radius:de(t.radius??.07),length:de(t.length??.25),speed:de(t.speed??3),gain:de(t.gain??30)},a=e,r=(n,v)=>{const h=n.sub(a.position),l=h.dot(a.direction),x=h.sub(a.direction.mul(l)).length(),w=l.greaterThan(0).and(l.lessThan(a.length)).and(x.lessThan(a.radius)),b=a.speed.sub(v.dot(a.direction)).max(0).mul(a.gain);return a.direction.mul(w.select(b,ve(0)))};return this.addForce(r),e.remove=()=>this.removeForce(r),e}removeForce(t){const i=this.needTsl("removeForce"),e=i.forces.indexOf(t);e>=0&&(i.forces.splice(e,1),i.rebuild())}addSdfCollider(t){return this.needTsl("addSdfCollider").sdfs.push(t),this.tsl.rebuild(),t}removeSdfCollider(t){const i=this.needTsl("removeSdfCollider"),e=i.sdfs.indexOf(t);e>=0&&(i.sdfs.splice(e,1),i.rebuild())}needTsl(t){if(!this.tsl)throw new Error(`${t} needs the TSL solver (FluidSimulation.create with solver: 'tsl', the default)`);return this.tsl}removeCollider(t){this.colliders=this.colliders.filter(i=>i!==t)}add(t){if(this.colliders.length>=16)throw new Error("at most 16 colliders");return this.colliders.push(t),t}syncColliders(){const t=new Fe,i=new xs;this.frame&&(this.frame.updateWorldMatrix(!0,!1),t.copy(this.frame.matrixWorld).invert(),this.frame.getWorldQuaternion(i));const e=this.gravity.clone().applyQuaternion(i.clone().invert());this.sim.gravity=[e.x,e.y,e.z];const a=new X,r=new xs,n=new X,v=new X(1,1,1);this.frame&&this.frame.getWorldScale(v),this.sim.colliders=this.colliders.map(h=>{h.object.updateWorldMatrix(!0,!1),h.object.matrixWorld.decompose(a,r,n),a.applyMatrix4(t),r.premultiply(i.clone().invert());const l=new Float32Array(12);return l.set([a.x,a.y,a.z,h.kind==="sphere"?1:2],0),h.kind==="sphere"?l[4]=h.size.x/v.x:l.set([.5*h.size.x*n.x/v.x,.5*h.size.y*n.y/v.y,.5*h.size.z*n.z/v.z],4),l.set([r.x,r.y,r.z,r.w],8),l})}reset(){this.sim.reset(),this.copyOut(),this.time=0}step(t=1/60){if(this.paused)return;if(this.syncColliders(),this.sim.writeParams([0,0,0],[0,0,0],0,Math.min(t,1/30)),this.time+=Math.min(t,1/30),this.tsl&&(this.tsl.time.value=this.time),this.tsl&&(this.tslKernels.size||!this.sim.hasWgsl)){this.stepMixed();return}const i=this.device.createCommandEncoder({label:"fluid.step"}),e=this.profiler?.slot("sim"),a=i.beginComputePass({label:"fluid.sim",...e?{timestampWrites:e}:{}});this.sim.encode(a),a.end(),this.target!==this.sim.buffers.pos&&(i.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),i.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4)),this.device.queue.submit([i.finish()])}stepMixed(){const t=this.tsl,i=this.renderer;t.syncParams();let e=null,a=null,r=[];const n=()=>{e&&(a.end(),this.device.queue.submit([e.finish()]),e=null,a=null)},v=()=>{r.length&&(i.compute(r),r=[],t.buffers.live=!0)};for(const h of this.sim.schedule()){if((this.tslKernels.has(h)||!this.sim.hasWgsl)&&t.kernels[h]){n(),r.push(t.kernels[h]);continue}v(),e||(e=this.device.createCommandEncoder({label:"fluid.step"}),a=e.beginComputePass({label:"fluid.sim"})),this.sim.dispatch(a,h)}n(),v()}copyOut(t=!1){if(this.target===this.sim.buffers.pos)return;const i=this.device.createCommandEncoder();i.copyBufferToBuffer(this.sim.buffers.pos,0,this.target,0,this.count*16),t&&i.copyBufferToBuffer(this.sim.buffers.foam,0,this.foamTarget,0,this.count*4),this.device.queue.submit([i.finish()])}},{Fn:ye,If:De,Discard:is,float:Me,uint:Nt,int:te,vec2:zt,vec3:Ct,vec4:re,uniform:J,storage:Ft,attribute:Gt,varying:Oe,instanceIndex:as,dot:Qe,sqrt:ht,clamp:Ss,exp:Ri,abs:Ge,select:ne,determinant:kt,mat2:Tt,dFdx:Vs,dFdy:js,min:Ci,max:Wt,mix:Ms}=tt,Fi=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]);function rs(s){const t=new di;return t.setAttribute("corner",new ss(Fi,2)),t.setAttribute("position",new ss(new Float32Array(18),3)),t.instanceCount=s,t}function ft(s,t){const i=new _t(s,t);return i.frustumCulled=!1,i}var ns=s=>{s.blending=hi,s.blendSrc=s.blendDst=s.blendSrcAlpha=s.blendDstAlpha=fi,s.transparent=!0,s.depthTest=s.depthWrite=!1},os=new oi,Ei=class{view=J(new Fe);proj=J(new Fe);radius=J(0);spray=J(.3);depthScene=new ut;thickScene=new ut;geo;constructor(s,t){const i=this;this.geo=rs(t);const e=Ft(s,"vec4",t).toReadOnly().element(as),a=Oe(Gt("corner","vec2"),"vUv"),r=Oe(i.view.mul(re(e.xyz,1)).xyz,"vCenter"),n=ye(()=>{const w=re(2,2,2,1).toVar();return De(e.w.greaterThanEqual(i.spray),()=>{const b=i.view.mul(re(e.xyz,1)).xyz.add(Ct(Gt("corner","vec2").mul(i.radius),0));w.assign(i.proj.mul(re(b,1)))}),w})(),v=Qe(a,a),h=()=>{const w=new Bt;return w.vertexNode=n,w.side=Pt,w},l=h();l.fragmentNode=ye(()=>{De(v.greaterThan(1),()=>{is()});const w=Ct(a,ht(Me(1).sub(v)));return re(r.add(w.mul(i.radius)).z.negate(),0,0,1)})(),l.depthNode=ye(()=>{const w=Ct(a,ht(Me(1).sub(v))),b=i.proj.mul(re(r.add(w.mul(i.radius)),1));return b.z.div(b.w)})(),l.depthFunc=Ls,l.blending=Ds,this.depthScene.add(ft(this.geo,l));const x=h();x.fragmentNode=ye(()=>(De(v.greaterThan(1),()=>{is()}),re(ht(Me(1).sub(v)).mul(2).mul(i.radius),0,0,1)))(),ns(x),this.thickScene.add(ft(this.geo,x))}},_i=class{L=J(new X);u=J(new X);v=J(new X);box=J(new X);o=J(new Te);ext=J(new Te);fsize=J(new Te);radius=J(0);sMax=J(0);sRange=J(1);spray=J(.3);splat=J(1);flip=J(new Te);nx=J(0,"uint");ny=J(0,"uint");depthScene=new ut;splatScene=new ut;meshScene=new ut;constructor(s,t,i,e,a){const r=this,n=-1e9;{const m=Ft(s,"vec4",t).toReadOnly().element(as),u=re(Ms(m.x,r.box.x.sub(m.x),r.flip.x),m.y,Ms(m.z,r.box.z.sub(m.z),r.flip.y),m.w),p=Gt("corner","vec2"),o=Oe(p,"vUv"),d=Oe(Qe(u.xyz,r.L),"vS"),f=new Bt;f.vertexNode=ye(()=>{const y=re(2,2,2,1).toVar();return De(u.w.greaterThanEqual(r.spray),()=>{const V=zt(Qe(u.xyz,r.u),Qe(u.xyz,r.v)).add(p.mul(r.radius)).sub(r.o).div(r.ext);y.assign(re(V.x.mul(2).sub(1),Me(1).sub(V.y.mul(2)),.5,1))}),y})(),f.fragmentNode=re(0),f.depthNode=ye(()=>{const y=Qe(o,o);De(y.greaterThan(1),()=>{is()});const V=d.add(r.radius.mul(ht(Me(1).sub(y))));return Ss(r.sMax.sub(V).div(r.sRange),0,1)})(),f.depthFunc=Ls,f.blending=Ds,f.side=Pt,f.colorWrite=!1,this.depthScene.add(ft(rs(t),f))}const v=a[0]*a[1],h=Ft(i,"float",v).toReadOnly(),l=Ft(e,"vec4",v).toReadOnly(),x=(m,u)=>m.greaterThanEqual(0).and(u.greaterThanEqual(0)).and(m.lessThan(te(r.nx))).and(u.lessThan(te(r.ny))),w=(m,u)=>Nt(u).mul(r.nx).add(Nt(m)),b=(m,u)=>ne(x(m,u),h.element(ne(x(m,u),w(m,u),Nt(0))),Me(n)),k=(m,u)=>l.element(w(m,u)),c=(m,u)=>{const p=ne(m.x.lessThan(0).and(u.x.lessThan(0)),m.x.div(u.x),Me(0)).toVar(),o=ne(m.y.lessThan(0).and(u.z.lessThan(0)),m.y.div(u.z),Me(0)).toVar(),d=Wt(p,o).toVar(),f=zt(m).toVar();return De(d.greaterThan(0),()=>{const y=Ct(m.x,0,m.y).sub(u.mul(d)).toVar();De(p.greaterThanEqual(o),()=>{f.assign(zt(y.y.negate(),y.z))}).Else(()=>{f.assign(zt(y.x,y.y.negate()))})}),f},z=m=>c(m,r.L.negate()),g=m=>{const u=m.add(r.box.y).div(r.box.xz.add(r.box.y));return re(u.x.mul(2).sub(1),Me(1).sub(u.y.mul(2)),0,1)};{const m=Gt("corner","vec2"),u=as,p=te(u.mod(r.nx)),o=te(u.div(r.nx)),d=(T,S)=>{const M=k(T,S);return ne(b(T,S).greaterThan(n),M.xy,z(M.zw))},f=ye(()=>{const T=k(p,o).toVar(),S=d(p,o).toVar(),M=ne(p.add(1).lessThan(te(r.nx)),k(p.add(1),o).zw,k(p.sub(1),o).zw),j=ne(o.add(1).lessThan(te(r.ny)),k(p,o.add(1)).zw,k(p,o.sub(1)).zw),q=r.fsize.div(r.box.xz.add(r.box.y)),B=Ge(kt(Tt(M.sub(T.zw).mul(q),j.sub(T.zw).mul(q)))).toVar(),P=ne(p.add(1).lessThan(te(r.nx)),p.add(1),p.sub(1)),F=ne(o.add(1).lessThan(te(r.ny)),o.add(1),o.sub(1)),$=Ge(kt(Tt(d(P,o).sub(S).mul(q),d(p,F).sub(S).mul(q))));return re(S,B,r.splat.mul(Ss(ht($.div(Wt(B,1e-6))),.5,2.5)).toVar())})(),y=Oe(f,"vSplat");y.w.mul(3);const V=new Bt;V.vertexNode=ye(()=>re(g(f.xy).xy.add(m.mul(f.w.mul(3)).div(r.fsize).mul(2)),0,1))();const A=Oe(m.mul(f.w.mul(3)),"vD");V.fragmentNode=ye(()=>{const T=y.w.mul(y.w),S=Ri(Qe(A,A).negate().div(T.mul(2))).div(T.mul(6.2831853));return re(y.z.mul(S),0,0,0)})(),ns(V),V.side=Pt,this.splatScene.add(ft(rs(v),V))}{const m=(a[0]-1)*(a[1]-1),u=new ts;u.setAttribute("position",new ss(new Float32Array(m*6*3),3));const p=Zt,o=new Bt,d=ye(()=>{const y=p.div(3),V=p.mod(3),A=y.div(2),T=te(A.mod(r.nx.sub(1))),S=te(A.div(r.nx.sub(1))),M=y.mod(2).equal(1),j=ne(M,te(1),te(0)),q=te(0),B=te(1),P=ne(M,te(1),te(0)),F=te(0),$=te(1),L=b(T.add(j),S.add(q)).toVar(),D=b(T.add(B),S.add(P)).toVar(),G=b(T.add(F),S.add($)).toVar(),K=L.greaterThan(n).and(D.greaterThan(n)).and(G.greaterThan(n)).and(Ge(L.sub(D)).lessThan(r.radius.mul(4))).and(Ge(D.sub(G)).lessThan(r.radius.mul(4))).and(Ge(G.sub(L)).lessThan(r.radius.mul(4))),he=ne(V.equal(0),j,ne(V.equal(1),B,F)),U=ne(V.equal(0),q,ne(V.equal(1),P,$)),N=k(T.add(he),S.add(U)).toVar(),H=ne(K,N.xy,z(N.zw));return re(N.zw,H)})();o.vertexNode=g(d.zw);const f=Oe(d,"vMesh");o.fragmentNode=ye(()=>{const y=Ge(kt(Tt(Vs(f.xy),js(f.xy)))),V=Ge(kt(Tt(Vs(f.zw),js(f.zw))));return re(Ci(y.div(Wt(V,1e-12)),12),0,0,0)})(),ns(o),o.side=Pt,this.meshScene.add(ft(u,o))}}},fs=`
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
`,$i=`${fs}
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
}`,Xs=`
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
fn hasCross(c: vec2i, k: u32) -> bool { return filledC(c, k) != filledC(c, k + 1u); }`,Gi=`${fs}
${Xs}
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
}`,Ii=`${fs}
${Xs}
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
@fragment fn fsMesh(in: MV) -> MO { return MO(in.vz, vec4f(normalize(in.n), 1.0)); }`,{Fn:Je,If:E,Loop:Ze,int:R,uint:se,float:I,vec2:Oi,vec3:Be,vec4:me,ivec2:Ne,uniform:je,storage:Le,textureLoad:Ks,select:W,clamp:Hs,min:et,max:ls,abs:ke,ceil:Bs,normalize:Qs,cross:Li,dot:Di,mix:Ni,globalId:we}=tt,Wi=class{kernels={};gw=je(0,"uint");gh=je(0,"uint");cell=je(4);jump=je(0);silW=je(.5);sizeX=je(1);sizeY=je(1);focalX=je(1);focalY=je(1);constructor(s,t,i,e){const a=this,r=i*e,n=g=>Le(s[g],"float",r),v=g=>Le(s[g],"vec4",r),h=8,l=g=>g.compute([Math.ceil(i/h),Math.ceil(e/h),1],[h,h,1]),x=g=>{const m=(f,y)=>f.greaterThanEqual(0).and(y.greaterThanEqual(0)).and(f.lessThan(R(a.gw))).and(y.lessThan(R(a.gh))),u=(f,y)=>se(y).mul(a.gw).add(se(f)),p=(f,y)=>W(m(f,y),g.element(W(m(f,y),u(f,y),se(0))),I(0)),o=(f,y,V,A)=>{const T=p(f,y).toVar(),S=p(f.add(V),y.add(A)).toVar(),M=p(f.sub(V),y.sub(A)).toVar(),j=I(1e9).toVar();return E(S.greaterThan(0),()=>{j.assign(et(j,ke(S.sub(T))))}),E(M.greaterThan(0),()=>{j.assign(et(j,ke(M.sub(T))))}),W(j.lessThan(1e8),j,I(0))};return{inGrid:m,idx:u,zAt:p,cont:(f,y,V,A)=>{const T=p(f,y).toVar(),S=p(V,A).toVar(),M=V.sub(f),j=A.sub(y),q=T.greaterThan(0).and(S.greaterThan(0)).toVar(),B=q.toVar();return E(q,()=>{B.assign(ke(S.sub(T)).lessThanEqual(a.jump.add(ls(o(f,y,M,j),o(V,A,M,j)).mul(1.5))))}),B}}},w=(g,m,u)=>{const p=g.div(a.sizeX).mul(2).sub(1),o=I(1).sub(m.div(a.sizeY).mul(2));return Be(p.mul(u).div(a.focalX),o.mul(u).div(a.focalY),u.negate())},b=(g,m,u)=>w(I(g).mul(a.cell),I(m).mul(a.cell),u),k=(g,m)=>Ks(t,Hs(Ne(g,m),Ne(0,0),Ne(R(a.sizeX).sub(1),R(a.sizeY).sub(1))),R(0)).r;{const g=n("zA");this.kernels.init=l(Je(()=>{const m=we.x,u=we.y;E(m.lessThan(a.gw).and(u.lessThan(a.gh)),()=>{const p=R(I(m).mul(a.cell)),o=R(I(u).mul(a.cell)),d=R(Bs(a.cell.mul(.5))).toVar(),f=I(1e9).toVar();Ze({start:d.negate(),end:d,type:"int",name:"y"},({y})=>{Ze({start:d.negate(),end:d,type:"int",name:"x"},({x:V})=>{const A=k(p.add(V),o.add(y)).toVar();E(A.greaterThan(0),()=>{f.assign(et(f,A))})})}),g.element(u.mul(a.gw).add(m)).assign(W(f.lessThan(1e8),f,I(0)))})})())}const c=(g,m,u,p)=>{const o=n(g),d=n(m),f=x(o);return l(Je(()=>{const y=we.x,V=we.y;E(y.lessThan(a.gw).and(V.lessThan(a.gh)),()=>{const A=R(y).toVar(),T=R(V).toVar(),S=f.idx(A,T),M=o.element(S).toVar();E(M.lessThanEqual(0),()=>{d.element(S).assign(0)}).Else(()=>{const j=M.mul(6).toVar(),q=I(6).toVar();for(const B of[-1,1]){const P=R(u*B),F=R(p*B),$=A.add(P),L=T.add(F);E(f.cont(A,T,$,L),()=>{j.addAssign(f.zAt($,L).mul(4)),q.addAssign(4);const D=$.add(P),G=L.add(F);E(f.cont($,L,D,G),()=>{j.addAssign(f.zAt(D,G)),q.addAssign(1)})})}d.element(S).assign(j.div(q))})})})())};this.kernels.smoothX=c("zA","zB",1,0),this.kernels.smoothY=c("zB","zA",0,1);{const g=n("zA"),m=v("n"),u=x(g),p=(o,d,f,y,V)=>{const A=b(o,d,V).toVar(),T=o.add(f),S=d.add(y),M=o.sub(f),j=d.sub(y),q=u.zAt(T,S).toVar(),B=u.zAt(M,j).toVar(),P=u.cont(o,d,T,S).toVar(),F=u.cont(o,d,M,j).toVar(),$=Be(0).toVar();return E(P.and(F.not().or(ke(q.sub(V)).lessThanEqual(ke(B.sub(V))))),()=>{$.assign(b(T,S,q).sub(A))}).ElseIf(F,()=>{$.assign(A.sub(b(M,j,B)))}),$};this.kernels.normals=l(Je(()=>{const o=we.x,d=we.y;E(o.lessThan(a.gw).and(d.lessThan(a.gh)),()=>{const f=R(o).toVar(),y=R(d).toVar(),V=g.element(u.idx(f,y)).toVar(),A=Be(0,0,1).toVar();E(V.greaterThan(0),()=>{const T=Li(p(f,y,1,0,V).toVar(),p(f,y,0,1,V).negate().toVar()).toVar();E(Di(T,T).greaterThan(0),()=>{A.assign(Qs(T))})}),m.element(u.idx(f,y)).assign(me(A,0))})})())}{const g=n("zA"),m=v("silA"),u=x(g),p=(o,d,f,y)=>{const V=u.zAt(o,d).toVar().greaterThan(0),A=W(V,o,o.add(f)),T=W(V,d,d.add(y)),S=W(V,R(f),R(-f)).toVar(),M=W(V,R(y),R(-y)).toVar(),j=I(A).mul(a.cell).toVar(),q=I(T).mul(a.cell).toVar(),B=R(Bs(a.cell.mul(.5))).toVar(),P=R(a.cell).toVar(),F=ke(M),$=ke(S),L=I(.5).toVar();Ze({start:R(0),end:P,type:"int",name:"t"},({t:G})=>{const K=vs(!1).toVar();Ze({start:B.negate(),end:B,type:"int",name:"q"},({q:he})=>{const U=R(j).add(S.mul(G)).add(F.mul(he)),N=R(q).add(M.mul(G)).add($.mul(he));E(k(U,N).greaterThan(0),()=>{K.assign(!0)})}),E(K,()=>{L.assign(I(G).add(1))})});const D=et(L,a.cell.sub(.5));return Oi(j.add(I(S).mul(D)),q.add(I(M).mul(D)))};this.kernels.silInit=l(Je(()=>{const o=we.x,d=we.y;E(o.lessThan(a.gw).and(d.lessThan(a.gh)),()=>{const f=R(o).toVar(),y=R(d).toVar(),V=me(0).toVar(),A=u.zAt(f,y).greaterThan(0).toVar();E(f.add(1).lessThan(R(a.gw)).and(A.notEqual(u.zAt(f.add(1),y).greaterThan(0))),()=>{V.assign(me(p(f,y,1,0),V.zw))}),E(y.add(1).lessThan(R(a.gh)).and(A.notEqual(u.zAt(f,y.add(1)).greaterThan(0))),()=>{V.assign(me(V.xy,p(f,y,0,1)))}),m.element(u.idx(f,y)).assign(V)})})())}const z=(g,m)=>{const u=n("zA"),p=v(g),o=v(m),d=x(u),f=[0,1,1,0],y=[0,0,1,1],V=(j,q,B)=>d.zAt(j.add(f[B&3]),q.add(y[B&3])).greaterThan(0),A=(j,q,B)=>V(j,q,B).notEqual(V(j,q,B+1)),T=(j,q,B)=>{const P=[0,1,0,0][B&3],F=[0,0,1,0][B&3],$=[0,1,0,1][B&3],L=p.element(d.idx(j.add(P),q.add(F)));return $===0?L.xy:L.zw},S=(j,q,B)=>{const P=Be(0).toVar();return E(d.inGrid(j,q).and(d.inGrid(j.add(1),q.add(1))),()=>{const F=vs(!1).toVar();E(V(j,q,B+1).not(),()=>{for(let $=1;$<4;$++){const L=B+$&3;E(F.not().and(A(j,q,L)),()=>{P.assign(Be(T(j,q,L),1)),F.assign(!0)})}}).Else(()=>{for(let $=1;$<4;$++){const L=B+4-$&3;E(F.not().and(A(j,q,L)),()=>{P.assign(Be(T(j,q,L),1)),F.assign(!0)})}})}),P},M=(j,q,B,P)=>{const F=(B?S(j,q,0):S(j,q,3)).toVar(),$=(B?S(j,q.sub(1),2):S(j.sub(1),q,1)).toVar();return W(F.z.greaterThan(0).and($.z.greaterThan(0)),Ni(P,F.xy.add($.xy).mul(.5),a.silW),P)};return l(Je(()=>{const j=we.x,q=we.y;E(j.lessThan(a.gw).and(q.lessThan(a.gh)),()=>{const B=R(j).toVar(),P=R(q).toVar(),F=p.element(d.idx(B,P)).toVar(),$=d.zAt(B,P).greaterThan(0).toVar();E(B.add(1).lessThan(R(a.gw)).and($.notEqual(d.zAt(B.add(1),P).greaterThan(0))),()=>{F.assign(me(M(B,P,!0,F.xy),F.zw))}),E(P.add(1).lessThan(R(a.gh)).and($.notEqual(d.zAt(B,P.add(1)).greaterThan(0))),()=>{F.assign(me(F.xy,M(B,P,!1,F.zw)))}),o.element(d.idx(B,P)).assign(F)})})())};this.kernels.silAB=z("silA","silB"),this.kernels.silBA=z("silB","silA")}};function Ui(s,t,i,e,a,r,n){const v=tt,h=i*e,l=Le(t.zA,"float",h).toReadOnly(),x=Le(t.n,"vec4",h).toReadOnly(),w=Le(t.silA,"vec4",h).toReadOnly(),b=Le(a.pos,"vec4",a.capacity),k=Le(a.nrm,"vec4",a.capacity),c=s,z=(A,T)=>A.greaterThanEqual(0).and(T.greaterThanEqual(0)).and(A.lessThan(R(c.gw))).and(T.lessThan(R(c.gh))),g=(A,T)=>se(T).mul(c.gw).add(se(A)),m=(A,T)=>W(z(A,T),l.element(W(z(A,T),g(A,T),se(0))),I(0)),u=(A,T,S,M)=>{const j=m(A,T).toVar(),q=m(A.add(S),T.add(M)).toVar(),B=m(A.sub(S),T.sub(M)).toVar(),P=I(1e9).toVar();return E(q.greaterThan(0),()=>{P.assign(et(P,ke(q.sub(j))))}),E(B.greaterThan(0),()=>{P.assign(et(P,ke(B.sub(j))))}),W(P.lessThan(1e8),P,I(0))},p=(A,T,S,M)=>{const j=m(A,T).toVar(),q=m(S,M).toVar(),B=j.greaterThan(0).and(q.greaterThan(0)).toVar();return E(B,()=>{B.assign(ke(q.sub(j)).lessThanEqual(c.jump.add(ls(u(A,T,S.sub(A),M.sub(T)),u(S,M,S.sub(A),M.sub(T))).mul(1.5))))}),B},o=[0,1,1,0],d=[0,0,1,1],f=A=>W(A.equal(1).or(A.equal(2)),R(1),R(0)),y=A=>W(A.greaterThanEqual(2),R(1),R(0)),V=(A,T,S)=>{const M=A.div(c.sizeX).mul(2).sub(1),j=I(1).sub(T.div(c.sizeY).mul(2));return Be(M.mul(S).div(c.focalX),j.mul(S).div(c.focalY),S.negate())};return Je(()=>{const A=v.instanceIndex;E(A.lessThan(n.nVerts),()=>{const T=A.mod(3),S=A.sub(T).add(W(T.equal(0),se(0),W(T.equal(1),se(2),se(1)))).toVar(),M=I(0).toVar(),j=I(0).toVar(),q=I(0).toVar(),B=Be(0).toVar(),P=S.div(12),F=S.mod(12),$=F.div(3).toVar(),L=F.mod(3).toVar(),D=R(P.mod(c.gw.sub(1))).toVar(),G=R(P.div(c.gw.sub(1))).toVar(),K=[0,1,2,3].map(U=>m(D.add(o[U]),G.add(d[U])).toVar()),he=se(0).toVar();for(const U of K)E(U.greaterThan(0),()=>{he.addAssign(1)});E(he.equal(4),()=>{E($.lessThan(2),()=>{const U=$.equal(1),N=[W(U,R(1),R(0)),R(1),R(0)],H=[R(0),W(U,R(1),R(0)),R(1)],oe=[0,1,2].map(C=>m(D.add(N[C]),G.add(H[C])).toVar()),Q=(C,Y)=>W(Y.equal(0),C[0],W(Y.equal(1),C[1],C[2])),Ue=Q(N,L).toVar(),_e=Q(H,L).toVar(),qe=D.add(Ue).toVar(),ge=G.add(_e).toVar();q.assign(Q(oe,L)),B.assign(x.element(g(qe,ge)).xyz),E(p(D.add(N[0]),G.add(H[0]),D.add(N[1]),G.add(H[1])).and(p(D.add(N[1]),G.add(H[1]),D.add(N[2]),G.add(H[2]))).and(p(D.add(N[2]),G.add(H[2]),D.add(N[0]),G.add(H[0]))).not(),()=>{const C=se(0).toVar();E(oe[1].greaterThan(Q(oe,C)),()=>{C.assign(1)}),E(oe[2].greaterThan(Q(oe,C)),()=>{C.assign(2)});const Y=D.add(Q(N,C)).toVar(),ce=G.add(Q(H,C)).toVar();E(L.notEqual(C).and(p(qe,ge,Y,ce).not()),()=>{q.assign(Q(oe,C)),B.assign(x.element(g(Y,ce)).xyz)})}),M.assign(I(qe).mul(c.cell)),j.assign(I(ge).mul(c.cell))})}).ElseIf(he.greaterThan(0).and(n.sil.notEqual(0)),()=>{const U=se(0).toVar(),N=v.bool(!1).toVar(),H=C=>W(C.equal(0),K[0],W(C.equal(1),K[1],W(C.equal(2),K[2],K[3])));for(let C=0;C<4;C++){E(K[C].greaterThan(H(U)),()=>{U.assign(C)});for(let Y=C+1;Y<4;Y++)E(K[C].greaterThan(0).and(K[Y].greaterThan(0)).and(p(D.add(o[C]),G.add(d[C]),D.add(o[Y]),G.add(d[Y])).not()),()=>{N.assign(!0)})}const oe=[0,1,2,3,4,5].map(()=>I(0).toVar()),Q=[0,1,2,3,4,5].map(()=>I(0).toVar()),Ue=[0,1,2,3,4,5].map(()=>se(0).toVar()),_e=se(0).toVar(),qe=(C,Y,ce)=>{for(let fe=0;fe<6;fe++)E(_e.equal(fe),()=>{oe[fe].assign(C),Q[fe].assign(Y),Ue[fe].assign(ce)});_e.addAssign(1)},ge=C=>K[C&3].greaterThan(0);for(let C=0;C<4;C++)E(ge(C),()=>{qe(I(D.add(o[C])).mul(c.cell),I(G.add(d[C])).mul(c.cell),se(C))}),E(ge(C).notEqual(ge(C+1)),()=>{const Y=[0,1,0,0][C],ce=[0,0,1,0][C],fe=w.element(g(D.add(Y),G.add(ce))).toVar(),Ye=C===0||C===2?fe.xy:fe.zw;qe(Ye.x,Ye.y,W(ge(C),se(C),se(C+1&3)))});E($.add(2).lessThan(_e),()=>{const C=W(L.equal(0),se(0),W(L.equal(1),$.add(1),$.add(2))).toVar(),Y=fe=>{let Ye=fe[5];for(let gt=4;gt>=0;gt--)Ye=W(C.equal(gt),fe[gt],Ye);return Ye},ce=Y(Ue).toVar();E(N.and(ce.notEqual(U)).and(p(D.add(f(ce)),G.add(y(ce)),D.add(f(U)),G.add(y(U))).not()),()=>{ce.assign(U)}),q.assign(H(ce)),B.assign(x.element(g(D.add(f(ce)),G.add(y(ce)))).xyz),M.assign(Y(oe)),j.assign(Y(Q))})}),E(q.lessThanEqual(0),()=>{b.element(A).assign(me(0)),k.element(A).assign(me(0,0,1,0))}).Else(()=>{const U=n.proj.mul(me(V(M,j,q),1)).toVar(),N=U.xy.div(U.w).toVar(),H=Be(N.x.mul(q).div(c.focalX),N.y.mul(q).div(c.focalY),q.negate());b.element(A).assign(me(n.invView.mul(me(H,1)).xyz,1));const oe=N.x.mul(.5).add(.5).mul(c.sizeX),Q=I(.5).sub(N.y.mul(.5)).mul(c.sizeY),Ue=ls(R(1),R(c.cell.div(3))).toVar(),_e=Ne(R(c.sizeX).sub(1),R(c.sizeY).sub(1)),qe=Ne(R(oe),R(Q)).toVar(),ge=I(0).toVar();Ze({start:R(-3),end:R(3),condition:"<=",type:"int",name:"y"},({y:C})=>{Ze({start:R(-3),end:R(3),condition:"<=",type:"int",name:"x"},({x:Y})=>{ge.addAssign(Ks(r,Hs(qe.add(Ne(Y,C).mul(Ue)),Ne(0,0),_e),R(0)).r)})}),k.element(A).assign(me(Qs(B),ge.div(49)))})})})().compute(a.capacity,[64])}var qs=class{device;camBuf;renderer;cellPx720=4;iterations=3;jumpRel=4;silhouette=!0;silIterations=4;silWeight=.5;gw=0;gh=0;uX;uY;pInit;pSmooth;pNormals;pSilInit;pSilSmooth;silA;silB;zA;zB;n;bg;cell=4;tsl;attrs={};constructor(s,t,i){if(this.device=s,this.camBuf=t,this.renderer=i,!s)return;const e=s,a=()=>e.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=a(),this.uY=a();const r=e.createShaderModule({label:"ssmCompute",code:Gi}),n=v=>e.createComputePipeline({label:"ssm."+v,layout:"auto",compute:{module:r,entryPoint:v}});this.pInit=n("init"),this.pSmooth=n("smoothNodes"),this.pNormals=n("normals"),this.pSilInit=n("silInit"),this.pSilSmooth=n("silSmooth")}resize(s,t,i,e){const a=this.device;this.cell=Math.max(2,Math.round(this.cellPx720*t/720)),this.gw=Math.ceil(s/this.cell)+1,this.gh=Math.ceil(t/this.cell)+1;for(const b of[this.zA,this.zB,this.n,this.silA,this.silB])b?.destroy();const r=this.gw*this.gh,n=this.renderer?.backend,v=(b,k)=>{if(!e)return a.createBuffer({size:b,usage:GPUBufferUsage.STORAGE});const c=new vt(new Float32Array(b/4),b/4/r);if(this.attrs[k]=c,!(!a||!n))return n.createStorageAttribute(c),n.get(c).buffer};if(this.zA=v(r*4,"zA"),this.zB=v(r*4,"zB"),this.n=v(r*16,"n"),this.silA=v(r*16,"silA"),this.silB=v(r*16,"silB"),e&&(this.tsl=new Wi(this.attrs,e,this.gw,this.gh)),!a||!i)return;const h={binding:0,resource:{buffer:this.camBuf}},l=(b,k)=>a.createBindGroup({layout:b.getBindGroupLayout(0),entries:k}),x=b=>({binding:1,resource:{buffer:b}}),w=(b,k)=>({binding:b,resource:{buffer:k}});this.bg={init:l(this.pInit,[x(this.uX),{binding:2,resource:i.createView()},w(4,this.zA)]),x:l(this.pSmooth,[x(this.uX),w(3,this.zA),w(4,this.zB)]),y:l(this.pSmooth,[x(this.uY),w(3,this.zB),w(4,this.zA)]),normals:l(this.pNormals,[h,x(this.uX),w(3,this.zA),w(5,this.n)]),silInit:l(this.pSilInit,[x(this.uX),{binding:2,resource:i.createView()},w(3,this.zA),w(6,this.silA)]),silAB:l(this.pSilSmooth,[x(this.uX),w(3,this.zA),w(7,this.silA),w(6,this.silB)]),silBA:l(this.pSilSmooth,[x(this.uX),w(3,this.zA),w(7,this.silB),w(6,this.silA)])}}writeParams(s,t,i){if(this.tsl){const a=this.tsl;a.gw.value=this.gw,a.gh.value=this.gh,a.cell.value=this.cell,a.jump.value=this.jumpRel*s,a.silW.value=this.silWeight,t&&(a.sizeX.value=t[0],a.sizeY.value=t[1]),i&&(a.focalX.value=i[0],a.focalY.value=i[1])}const e=(a,r)=>{const n=new ArrayBuffer(32),v=new Uint32Array(n),h=new Float32Array(n),l=new Int32Array(n);return v[0]=this.gw,v[1]=this.gh,h[2]=this.cell,h[3]=this.jumpRel*s,l[4]=a,l[5]=r,h[6]=this.silhouette?1:0,h[7]=this.silWeight,n};this.device&&(this.device.queue.writeBuffer(this.uX,0,e(1,0)),this.device.queue.writeBuffer(this.uY,0,e(0,1)))}encodeNodes(s,t){const i=this.bg,e=Math.ceil(this.gw/8),a=Math.ceil(this.gh/8),r=s.beginComputePass(t?{timestampWrites:t}:{});r.setPipeline(this.pInit),r.setBindGroup(0,i.init),r.dispatchWorkgroups(e,a),r.setPipeline(this.pSmooth);for(let n=0;n<this.iterations;n++)r.setBindGroup(0,i.x),r.dispatchWorkgroups(e,a),r.setBindGroup(0,i.y),r.dispatchWorkgroups(e,a);if(r.setPipeline(this.pNormals),r.setBindGroup(0,i.normals),r.dispatchWorkgroups(e,a),this.silhouette){r.setPipeline(this.pSilInit),r.setBindGroup(0,i.silInit),r.dispatchWorkgroups(e,a),r.setPipeline(this.pSilSmooth);for(let n=0;n<Math.ceil(this.silIterations/2);n++)r.setBindGroup(0,i.silAB),r.dispatchWorkgroups(e,a),r.setBindGroup(0,i.silBA),r.dispatchWorkgroups(e,a)}r.end()}tslNodes(){const s=this.tsl.kernels,t=[s.init];for(let i=0;i<this.iterations;i++)t.push(s.smoothX,s.smoothY);if(t.push(s.normals),this.silhouette){t.push(s.silInit);for(let i=0;i<Math.ceil(this.silIterations/2);i++)t.push(s.silAB,s.silBA)}return t}},{uniform:At,vec2:Yi,vec3:St,vec4:Ps,float:at,max:It,min:Xi,pow:pt,dot:cs,exp:Ki,mix:us,normalize:Vt,reflect:Hi,smoothstep:Qi,varying:Rs,screenUV:Ji,screenSize:Cs,viewportSharedTexture:Zi,positionWorld:ea,cameraPosition:ta,cameraViewMatrix:sa,cameraWorldMatrix:ia,positionViewDirection:aa,sRGBTransferEOTF:ra,sRGBTransferOETF:na}=tt;function oa(s,t){const i=It(s.y,0),e=us(St(.8,.86,.92),St(.22,.42,.78),pt(i,.6)),a=us(St(.32,.3,.27),e,Qi(-.03,.03,s.y)),r=It(cs(s,t),0);return a.add(St(1,.95,.85).mul(pt(r,900).mul(8).add(pt(r,12).mul(.18))))}var la=class extends ai{isFluidWaterMaterial=!0;absorption=At(new X(11.25,4,2.25));scatter=At(new X(.03,.16,.24));refraction=At(.06);sun=At(new X(.4,.8,.35).normalize());sky;constructor(){super({transparent:!0,depthWrite:!1}),this.blending=ui,this.toneMapped=!1}setInputs(s){const t=Vt(Rs(s.normalView,"vWaterN")),i=Rs(s.thickness,"vWaterT"),e=aa,a=It(cs(t,e),0),r=at(.02).add(at(.98).mul(pt(at(1).sub(a),5))),n=ia.mul(Ps(t,0)).xyz,v=Vt(ea.sub(ta)),h=(this.sky??oa)(Hi(v,n),this.sun),l=Yi(t.x.mul(Cs.y.div(Cs.x)),t.y.negate()).mul(this.refraction).mul(Xi(i,1)),x=na(Zi(Ji.add(l)).rgb),w=Ki(this.absorption.negate().mul(i)),b=x.mul(w).add(this.scatter.mul(at(1).sub(w))),k=pt(It(cs(t,Vt(Vt(sa.mul(Ps(this.sun,0)).xyz).add(e))),0),400).mul(3),c=us(b,h,r).add(k);this.colorNode=ra(c.max(0)),this.opacityNode=at(1),this.needsUpdate=!0}},ca=Ii.replace("@vertex fn vsMesh(@builtin(vertex_index) vi: u32) -> MV","fn vsMesh(vi: u32) -> MV").replace(/struct MO[\s\S]*$/,"")+`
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
}`,ua=class extends _t{renderer;fluid;ssm;radiusRel;thicknessScale=de(1);inputs;lookFn;profiler;device;wgsl;camBuf;camData=new Float32Array(92);pDepth;bgDepth;bgThick;pBake;pThick;thick;nBuf;raw;zbuf;w=0;h=0;verts=0;capacity=0;posAttr;nrmAttr;bgBake;size=new Te;depthTexture=new Is(new Float32Array(4),1,1,lt,qt);m=new Fe;clearTmp=new ct;tslBake;uProj=de(new Fe);uInvView=de(new Fe);uSil=de(1);uNVerts=de(0,"uint");tslPasses;rawRT;thickRT;sprites;tslRaster;constructor(s,t,i={}){const e=i.absorption??[11.25,4,2.25];let a=i.material;if(!a&&i.water!=="physical"){const h=new la;h.absorption.value.set(e[0],e[1],e[2]),a=h}a??=new Js({color:new ct(i.color??16777215),roughness:.04,metalness:0,ior:1.33,transmission:1,thickness:.3,attenuationDistance:1,attenuationColor:new ct().setRGB(Math.exp(-e[0]),Math.exp(-e[1]),Math.exp(-e[2])),specularIntensity:1,transparent:!0,depthWrite:!1}),super(new ts,a),this.renderer=s,this.fluid=t,this.radiusRel=i.radiusRel??.6,this.lookFn=i.look,this.frustumCulled=!1;const r=t.tsl?i.passes??"tsl":"wgsl";if(this.wgsl=r!=="tsl",this.wgsl&&!t.wgsl)throw new Error("FluidSurface passes 'wgsl' / 'both' need FluidSimulation.create({ wgslPasses: true })");if(this.tslPasses=this.tslRaster=r!=="wgsl",t.tsl&&(this.sprites=new Ei(t.tsl.buffers.attrs.pos,t.count)),!this.wgsl){this.ssm=new qs(void 0,void 0,s),i.cellPx720&&(this.ssm.cellPx720=i.cellPx720),this.initVertices();return}const n=this.device=t.device;this.camBuf=n.createBuffer({label:"fluidCam",size:368,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.nBuf=n.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.ssm=new qs(n,this.camBuf,s),i.cellPx720&&(this.ssm.cellPx720=i.cellPx720);const v=n.createShaderModule({label:"fluidParticles",code:$i});this.pDepth=n.createRenderPipeline({label:"fluid.sphereDepth",layout:"auto",vertex:{module:v,entryPoint:"vsParticle"},fragment:{module:v,entryPoint:"fsDepth",targets:[{format:"r32float"}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}}),this.pThick=n.createRenderPipeline({label:"fluid.thickness",layout:"auto",vertex:{module:v,entryPoint:"vsParticle"},fragment:{module:v,entryPoint:"fsThickness",targets:[{format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}}]}}),this.bgThick=n.createBindGroup({layout:this.pThick.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:t.sim.buffers.pos}}]}),this.bgDepth=n.createBindGroup({layout:this.pDepth.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.camBuf}},{binding:1,resource:{buffer:t.sim.buffers.pos}}]}),this.pBake=n.createComputePipeline({label:"fluid.bake",layout:"auto",compute:{module:n.createShaderModule({label:"fluidBake",code:ca}),entryPoint:"bake"}}),this.initVertices()}initVertices(){this.renderer.getDrawingBufferSize(this.size);const s=Math.max(2,Math.round(this.ssm.cellPx720*this.size.y/720));this.allocVertices(Math.ceil((this.size.x/s+2)*(this.size.y/s+2)*12*1.5))}resize(s,t){const i=this.device,e=this.renderer.backend;this.w=s,this.h=t,this.zbuf?.destroy(),this.thickRT?.dispose(),this.thickRT=new $t(s,t,{type:ds,format:lt,depthBuffer:!1,magFilter:xt,minFilter:xt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.thickRT),this.wgsl&&(this.thick=e.get(this.thickRT.texture).texture),this.rawRT?.dispose(),this.rawRT=new $t(s,t,{type:qt,format:lt,depthBuffer:!0,depthTexture:new Os(s,t,qt),magFilter:xt,minFilter:xt,generateMipmaps:!1}),this.renderer.initRenderTarget(this.rawRT),this.wgsl&&(this.raw=e.get(this.rawRT.texture).texture,this.zbuf=i.createTexture({size:[s,t],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT})),this.ssm.resize(s,t,this.raw,this.rawRT.texture),this.depthTexture=this.rawRT.texture,this.onResize?.(),this.verts=(this.ssm.gw-1)*(this.ssm.gh-1)*12,this.verts>this.capacity&&this.allocVertices(Math.ceil(this.verts*1.25)),this.geometry.setDrawRange(0,this.verts),this.bgBake=void 0,this.tslBake=void 0}allocVertices(s){if(this.capacity=s,this.tslBake=void 0,this.posAttr=new vt(s,4),this.nrmAttr=new vt(s,4),this.wgsl){const r=this.renderer.backend;r.createStorageAttribute(this.posAttr),r.createStorageAttribute(this.nrmAttr)}const t=new ts;t.setAttribute("position",this.posAttr),this.geometry.dispose(),this.geometry=t;const i=Et(this.posAttr,"vec4",s).toReadOnly().element(Zt),e=Et(this.nrmAttr,"vec4",s).toReadOnly().element(Zt),a=ve(e.w);this.inputs={thickness:a.mul(this.thicknessScale),thicknessRaw:a,normalView:mt(e.x,e.y,e.z),positionTank:mt(i.x,i.y,i.z)},this.applyNodes()}applyNodes(){const s=this.material;s.positionNode=this.inputs.positionTank,s.normalNode=this.inputs.normalView,("thicknessNode"in s||s.isMeshPhysicalNodeMaterial)&&(s.thicknessNode=this.inputs.thickness),s.isFluidWaterMaterial&&s.setInputs(this.inputs),this.lookFn?.(this.inputs,s),s.needsUpdate=!0}look(s){return this.lookFn=s,this.applyNodes(),this}setMaterial(s,t){return this.material=s,this.lookFn=t,this.applyNodes(),this}setColorDepth(s,t=[4.5,1.6,.9]){const i=1/Math.max(s,.001);return this.setAbsorption(t[0]*i,t[1]*i,t[2]*i)}setAbsorption(s,t,i){if(this.material.isFluidWaterMaterial)return this.material.absorption.value.set(s,t,i),this;const e=this.material;return e.attenuationColor?.setRGB(Math.exp(-s),Math.exp(-t),Math.exp(-i)),e.attenuationDistance!==void 0&&(e.attenuationDistance=1),this}gpuBuffer(s){return this.renderer.backend.get(s).buffer}onResize;cameras=null;runsPasses(s){return this.cameras?this.cameras.includes(s):s.parent?.type!=="CubeCamera"}onBeforeRender=(s,t,i)=>{this.runsPasses(i)&&this.update(i)};update(s){this.renderer.getDrawingBufferSize(this.size);const t=Math.max(1,Math.floor(this.size.x)),i=Math.max(1,Math.floor(this.size.y));(t!==this.w||i!==this.h)&&this.resize(t,i);const e=this.parent;this.m.multiplyMatrices(s.matrixWorldInverse,e?e.matrixWorld:new Fe);const a=this.m.elements,r=s.projectionMatrix.clone();if(s.coordinateSystem!==2001){const c=r.elements;for(const z of[0,1,2,3])c[z*4+2]=.5*c[z*4+2]+.5*c[z*4+3]}const n=this.m.clone().invert(),v=this.radiusRel*this.fluid.spacing;this.ssm.writeParams(v,[t,i],[r.elements[0],r.elements[5]]);const h=this.device;let l;if(this.wgsl){const c=this.camData;if(c.set(a,0),c.set(r.elements,16),c.set(n.elements,32),c.set([n.elements[12],n.elements[13],n.elements[14]],48),c[51]=v,c[59]=1,c.set([t,i],64),c.set([r.elements[0],r.elements[5]],66),c[79]=.3,h.queue.writeBuffer(this.camBuf,0,c),h.queue.writeBuffer(this.nBuf,0,new Uint32Array([this.verts,0,0,0])),!this.bgBake){const z=(m,u)=>({binding:m,resource:{buffer:u}}),g=this.ssm;this.bgBake=h.createBindGroup({layout:this.pBake.getBindGroupLayout(0),entries:[z(0,this.camBuf),z(1,g.uX),z(2,g.zA),z(3,g.n),z(4,g.silA),z(5,this.gpuBuffer(this.posAttr)),z(6,this.gpuBuffer(this.nrmAttr)),z(7,this.nBuf),{binding:8,resource:this.thick.createView()}]})}}const x=this.profiler;if(this.tslRaster&&this.sprites){const c=this.sprites;c.view.value.copy(this.m),c.proj.value.copy(r),c.radius.value=v;const z=this.renderer,g=z.getRenderTarget(),m=z.autoClear,u=z.getClearAlpha();z.getClearColor(this.clearTmp),z.setClearColor(0,0),z.autoClear=!0,z.setRenderTarget(this.rawRT),z.render(c.depthScene,os),z.setRenderTarget(this.thickRT),z.render(c.thickScene,os),z.setRenderTarget(g),z.autoClear=m,z.setClearColor(this.clearTmp,u)}else{l=h.createCommandEncoder({label:"fluid.surface"});const c=x?.slot("surface.depth"),z=l.beginRenderPass({...c?{timestampWrites:c}:{},colorAttachments:[{view:this.raw.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:this.zbuf.createView(),depthLoadOp:"clear",depthStoreOp:"discard",depthClearValue:1}});z.setPipeline(this.pDepth),z.setBindGroup(0,this.bgDepth),z.draw(6,this.fluid.count),z.end();const g=l.beginRenderPass({colorAttachments:[{view:this.thick.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});g.setPipeline(this.pThick),g.setBindGroup(0,this.bgThick),g.draw(6,this.fluid.count),g.end()}if(this.tslPasses&&this.ssm.tsl){l&&h.queue.submit([l.finish()]),this.tslBake||(this.tslBake=Ui(this.ssm.tsl,this.ssm.attrs,this.ssm.gw,this.ssm.gh,{pos:this.posAttr,nrm:this.nrmAttr,capacity:this.capacity},this.thickRT.texture,{proj:this.uProj,invView:this.uInvView,sil:this.uSil,nVerts:this.uNVerts})),this.uProj.value.copy(r),this.uInvView.value.copy(n),this.uSil.value=this.ssm.silhouette?1:0,this.uNVerts.value=this.verts,this.renderer.compute([...this.ssm.tslNodes(),this.tslBake]);return}l??=h.createCommandEncoder({label:"fluid.surface.nodes"}),this.ssm.encodeNodes(l,x?.slot("surface.nodes"));const w=x?.slot("surface.bake"),b=l.beginComputePass({label:"fluid.bake",...w?{timestampWrites:w}:{}});b.setPipeline(this.pBake),b.setBindGroup(0,this.bgBake);const k=Math.ceil(this.verts/64);b.dispatchWorkgroups(Math.min(k,65535),Math.ceil(k/65535)),b.end(),h.queue.submit([l.finish()])}},da=class extends li{inputs;constructor(s,t,i=.6){const e=new Zs({transparent:!0,depthWrite:!1,blending:bs}),a=s.count,r=i*s.spacing,n=Et(s.positions,"vec4",a).toReadOnly().element(ms),v=Et(s.foam,"float",a).toReadOnly().element(ms),h=mt(n.x,n.y,n.z),l=ei.mul(jt(ti,1)).xyz;e.positionNode=h.add(l.sub(h).normalize().mul(1.5*r));const x=Gs(t.depthTexture,ri);t.onResize=()=>{x.value=t.depthTexture};const w=si.mul(jt(h,1)).z.negate(),b=x.r,k=b.greaterThan(0).select(ve(1).sub(Ot(r,4*r,w.sub(r).sub(b))),ve(1));e.scaleNode=ve(r*2.2*2);const c=Ot(.2,.7,v).mul(ve(1).sub(Ot(.8,.95,n.w))).mul(n.w.greaterThanEqual(.3).select(1,0)),z=ii().sub(.5).mul(2),g=z.dot(z),m=ve(1).sub(g).max(0).pow(2);super(e),this.inputs={amount:c,foamRaw:v,density:n.w,visibility:k,falloff:m,positionTank:h},this.look(),this.count=a,this.frustumCulled=!1,this.renderOrder=1}look(s){const t=this.material,i=this.inputs;return t.blending=bs,t.colorNode=jt(.95,.97,1,1),t.opacityNode=i.amount.mul(i.falloff).mul(i.visibility).mul(.35),s?.(i,t),t.needsUpdate=!0,this}},ps=`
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
`,ha=`${ps}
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
}`,fa=`${ps}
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
}`,pa=`${ps}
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
}`,{Fn:Ut,If:ue,Loop:Fs,int:pe,uint:Yt,float:ze,vec2:rt,vec3:Xt,vec4:ma,ivec2:Kt,uniform:le,storage:Es,textureLoad:va,select:nt,clamp:ga,min:xa,abs:ba,ceil:ya,normalize:wa,cross:za,dot:Ht,refract:ka,globalId:He}=tt,Ie=-1e9,Ta=class{kernels={};L=le(new X);u=le(new X);v=le(new X);box=le(new X);o=le(new Te);ext=le(new Te);lsize=le(new Te);radius=le(0);sMax=le(0);sRange=le(0);cell=le(4);jump=le(0);eta=le(1/1.33);nx=le(0,"uint");ny=le(0,"uint");constructor(s,t,i){const e=this,a=i[0]*i[1],r=c=>Es(s[c],"float",a),n=8,v=c=>c.compute([Math.ceil(i[0]/n),Math.ceil(i[1]/n),1],[n,n,1]),h=c=>{const z=(p,o)=>p.greaterThanEqual(0).and(o.greaterThanEqual(0)).and(p.lessThan(pe(e.nx))).and(o.lessThan(pe(e.ny))),g=(p,o)=>Yt(o).mul(e.nx).add(Yt(p));return{inGrid:z,idx:g,zAt:(p,o)=>nt(z(p,o),c.element(nt(z(p,o),g(p,o),Yt(0))),ze(Ie)),joined:(p,o)=>p.greaterThan(Ie).and(o.greaterThan(Ie)).and(ba(p.sub(o)).lessThan(e.jump))}},l=(c,z)=>e.o.add(rt(ze(c),ze(z)).mul(e.cell).div(e.lsize).mul(e.ext)),x=(c,z)=>e.u.mul(c.x).add(e.v.mul(c.y)).add(e.L.mul(z)),w=(c,z)=>{const g=nt(c.x.lessThan(0).and(z.x.lessThan(0)),c.x.div(z.x),ze(0)).toVar(),m=nt(c.y.lessThan(0).and(z.z.lessThan(0)),c.y.div(z.z),ze(0)).toVar(),u=g.max(m).toVar(),p=rt(c).toVar();return ue(u.greaterThan(0),()=>{const o=Xt(c.x,0,c.y).sub(z.mul(u)).toVar();ue(g.greaterThanEqual(m),()=>{p.assign(rt(o.y.negate(),o.z))}).Else(()=>{p.assign(rt(o.x,o.y.negate()))})}),p},b=c=>{const z=c.x.mul(e.u.y).add(c.y.mul(e.v.y)).negate().div(e.L.y);return x(c,z).xz};{const c=r("zA");this.kernels.init=v(Ut(()=>{const z=He.x,g=He.y;ue(z.lessThan(e.nx).and(g.lessThan(e.ny)),()=>{const m=pe(ze(z).mul(e.cell)),u=pe(ze(g).mul(e.cell)),p=pe(ya(e.cell.mul(.5))).toVar(),o=pe(e.lsize.x).sub(1),d=pe(e.lsize.y).sub(1),f=ze(1).toVar();Fs({start:p.negate(),end:p,type:"int",name:"y"},({y})=>{Fs({start:p.negate(),end:p,type:"int",name:"x"},({x:V})=>{const A=ga(Kt(m.add(V),u.add(y)),Kt(0,0),Kt(o,d));f.assign(xa(f,va(t,A,pe(0)).x))})}),c.element(g.mul(e.nx).add(z)).assign(nt(f.greaterThanEqual(1),ze(Ie),e.sMax.sub(f.mul(e.sRange))))})})())}const k=(c,z,g,m)=>{const u=r(c),p=r(z),o=h(u);return v(Ut(()=>{const d=He.x,f=He.y;ue(d.lessThan(e.nx).and(f.lessThan(e.ny)),()=>{const y=pe(d).toVar(),V=pe(f).toVar(),A=o.zAt(y,V).toVar();ue(A.lessThanEqual(Ie),()=>{p.element(o.idx(y,V)).assign(Ie)}).Else(()=>{const T=A.mul(6).toVar(),S=ze(6).toVar();for(const M of[-1,1]){const j=g*M,q=m*M,B=o.zAt(y.add(j),V.add(q)).toVar();ue(o.joined(A,B),()=>{T.addAssign(B.mul(4)),S.addAssign(4);const P=o.zAt(y.add(2*j),V.add(2*q)).toVar();ue(o.joined(B,P),()=>{T.addAssign(P),S.addAssign(1)})})}p.element(o.idx(y,V)).assign(T.div(S))})})})())};this.kernels.smoothX=k("zA","zB",1,0),this.kernels.smoothY=k("zB","zA",0,1);{const c=r("zA"),z=Es(s.hits,"vec4",a),g=h(c),m=(u,p,o,d,f)=>{const y=x(l(u,p),f).toVar(),V=u.add(o),A=p.add(d),T=u.sub(o),S=p.sub(d),M=g.zAt(V,A).toVar(),j=g.zAt(T,S).toVar(),q=g.joined(f,M).toVar(),B=g.joined(f,j).toVar(),P=Xt(0).toVar();return ue(q.and(B),()=>{P.assign(x(l(V,A),M).sub(x(l(T,S),j)).mul(.5))}).ElseIf(q,()=>{P.assign(x(l(V,A),M).sub(y))}).ElseIf(B,()=>{P.assign(y.sub(x(l(T,S),j)))}),P};this.kernels.refract=v(Ut(()=>{const u=He.x,p=He.y;ue(u.lessThan(e.nx).and(p.lessThan(e.ny)),()=>{const o=pe(u).toVar(),d=pe(p).toVar(),f=l(o,d).toVar(),y=b(f).toVar(),V=g.zAt(o,d).toVar(),A=rt(y).toVar(),T=x(f,V).toVar(),S=e.radius.mul(4),M=e.L.x.greaterThan(0).and(T.x.greaterThan(e.box.x.sub(S))).or(e.L.x.lessThan(0).and(T.x.lessThan(S))).or(e.L.z.greaterThan(0).and(T.z.greaterThan(e.box.z.sub(S)))).or(e.L.z.lessThan(0).and(T.z.lessThan(S)));ue(V.greaterThan(Ie).and(M.not()),()=>{const j=m(o,d,1,0,V),q=m(o,d,0,1,V),B=Xt(e.L).toVar(),P=za(j,q).toVar();ue(Ht(P,P).greaterThan(1e-12),()=>{B.assign(wa(P)),ue(Ht(B,e.L).lessThan(0),()=>{B.assign(B.negate())})});const F=ka(e.L.negate(),B,e.eta).toVar();ue(Ht(F,F).lessThan(1e-6).or(F.y.greaterThan(-.001)),()=>{F.assign(e.L.negate())}),ue(T.y.greaterThan(0),()=>{A.assign(w(T.add(F.mul(T.y.negate().div(F.y))).xz,F))}).Else(()=>{A.assign(w(y,e.L.negate()))})}).Else(()=>{A.assign(w(y,e.L.negate()))}),z.element(g.idx(o,d)).assign(ma(A,y))})})())}}},Qt=(s,t)=>s[0]*t[0]+s[1]*t[1]+s[2]*t[2],_s=(s,t)=>[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]],$s=s=>{const t=Math.hypot(...s);return[s[0]/t,s[1]/t,s[2]/t]},Aa=class{device;sim;renderer;lightWidth=512;cellPx=4;iterations=3;floorRes=256;splatRel=.6;map;mapRT;scenes;tslRaster=!0;clearTmp=new ct;fsize;lsize;nodes;depth;uX;uY;zA;zB;hits;pDepth;pMesh;pSplat;pInit;pSmooth;pRefract;bg={};tsl;tslPasses=!0;depthRT;L;u;v;o;ext;sMax;sRange;constructor(s,t,i,e,a){this.device=s,this.sim=t,this.renderer=e;const r=s,n=t.box,v=new URLSearchParams(location.search);v.has("cc")&&(this.cellPx=Number(v.get("cc"))),v.has("ci")&&(this.iterations=Number(v.get("ci"))),v.has("cw")&&(this.lightWidth=Number(v.get("cw"))),this.box=n,this.frame(i),this.lsize=[this.lightWidth,Math.round(this.lightWidth*this.ext[1]/this.ext[0])],this.nodes=[Math.ceil(this.lsize[0]/this.cellPx)+1,Math.ceil(this.lsize[1]/this.cellPx)+1],this.fsize=[Math.round((n[0]+n[1])*this.floorRes),Math.round((n[2]+n[1])*this.floorRes)];const h=s?e?.backend:void 0;if(e){const f=new Os(this.lsize[0],this.lsize[1],qt);this.depthRT=new $t(this.lsize[0],this.lsize[1],{depthTexture:f,depthBuffer:!0}),e.initRenderTarget(this.depthRT),h&&(this.depth=h.get(f).texture)}else this.depth=r.createTexture({label:"cauDepth",size:this.lsize,format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});e?(this.mapRT=new $t(this.fsize[0],this.fsize[1],{type:ds,format:lt,depthBuffer:!1,magFilter:es,minFilter:es,generateMipmaps:!1}),e.initRenderTarget(this.mapRT),h&&(this.map=h.get(this.mapRT.texture).texture)):this.map=r.createTexture({label:"causticMap",size:this.fsize,format:"r16float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});const l=this.nodes[0]*this.nodes[1],x={},w=(f,y)=>{if(!e)return r.createBuffer({size:f,usage:GPUBufferUsage.STORAGE});const V=new vt(new Float32Array(f/4),f/4/l);if(x[y]=V,!!h)return h.createStorageAttribute(V),h.get(V).buffer};if(this.zA=w(l*4,"zA"),this.zB=w(l*4,"zB"),this.hits=w(l*16,"hits"),this.depthRT&&(this.tsl=new Ta(x,this.depthRT.depthTexture,this.nodes),a&&(this.scenes=new _i(a,t.n,x.zA,x.hits,this.nodes))),!s){this.tslPasses=this.tslRaster=!0;return}const b=()=>r.createBuffer({size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.uX=b(),this.uY=b();const k=r.createShaderModule({label:"cauDepth",code:ha});this.pDepth=r.createRenderPipeline({label:"cauDepth",layout:"auto",vertex:{module:k,entryPoint:"vs"},fragment:{module:k,entryPoint:"fs",targets:[]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"less"}});const c=r.createShaderModule({label:"cauNodes",code:fa}),z=f=>r.createComputePipeline({label:"cau."+f,layout:"auto",compute:{module:c,entryPoint:f}});this.pInit=z("init"),this.pSmooth=z("smoothNodes"),this.pRefract=z("refractNodes");const g=r.createShaderModule({label:"cauMap",code:pa}),m={format:"r16float",blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}},u=(f,y)=>r.createRenderPipeline({label:"cau."+f,layout:"auto",vertex:{module:g,entryPoint:f},fragment:{module:g,entryPoint:y,targets:[m]},primitive:{cullMode:"none"}});this.pMesh=u("vsMesh","fsMesh"),this.pSplat=u("vsSplat","fsSplat");const p=(f,y)=>r.createBindGroup({layout:f.getBindGroupLayout(0),entries:y}),o=f=>({binding:0,resource:{buffer:f}}),d=(f,y)=>({binding:f,resource:{buffer:y}});this.bg.depth=p(this.pDepth,[o(this.uX),d(1,t.buffers.pos)]),this.bg.init=p(this.pInit,[o(this.uX),{binding:1,resource:this.depth.createView()},d(3,this.zA)]),this.bg.x=p(this.pSmooth,[o(this.uX),d(2,this.zA),d(3,this.zB)]),this.bg.y=p(this.pSmooth,[o(this.uY),d(2,this.zB),d(3,this.zA)]),this.bg.refract=p(this.pRefract,[o(this.uX),d(2,this.zA),d(4,this.hits)]),this.bg.mesh=p(this.pMesh,[o(this.uX),d(1,this.zA),d(2,this.hits)]),this.bg.splat=p(this.pSplat,[o(this.uX),d(1,this.zA),d(2,this.hits)])}box;flip=[0,0];frame(s){const t=this.box;this.flip=[s[0]<0?1:0,s[2]<0?1:0];const i=[Math.max(Math.abs(s[0]),.001),s[1],Math.max(Math.abs(s[2]),.001)];this.L=$s(i),this.u=$s(_s([0,1,0],this.L)),this.v=_s(this.L,this.u);const e=[];for(const h of[0,t[0]])for(const l of[0,t[1]])for(const x of[0,t[2]])e.push([h,l,x]);const a=e.map(h=>Qt(h,this.u)),r=e.map(h=>Qt(h,this.v)),n=e.map(h=>Qt(h,this.L)),v=.05;if(this.o=[Math.min(...a)-v,Math.min(...r)-v],this.ext=[Math.max(...a)-this.o[0]+v,Math.max(...r)-this.o[1]+v],this.sMax=Math.max(...n)+v,this.sRange=this.sMax-Math.min(...n)+v,this.lsize){const h=this.lsize[1]/this.lsize[0];if(this.ext[1]/this.ext[0]<h){const l=this.ext[0]*h;this.o[1]-=(l-this.ext[1])/2,this.ext[1]=l}else{const l=this.ext[1]/h;this.o[0]-=(l-this.ext[0])/2,this.ext[0]=l}}}setLight(s){return!(s[1]>.001)||(s[0]<0||s[2]<0)&&!(this.tslRaster&&this.scenes)?!1:(this.frame(s),!0)}writeParams(s,t){const i=(e,a)=>{const r=new ArrayBuffer(128),n=new Float32Array(r),v=new Uint32Array(r),h=new Int32Array(r);n.set(this.L,0),n[3]=s,n.set(this.u,4),n[7]=this.sMax,n.set(this.v,8),n[11]=this.sRange,n.set(this.o,12),n.set(this.ext,14),n.set(this.sim.box,16),n[19]=t,n.set(this.lsize,20),n[22]=this.cellPx,n[23]=4*s,v[24]=this.nodes[0],v[25]=this.nodes[1],h[26]=e,h[27]=a;const l=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);return n.set(this.fsize,28),n[30]=.7518796992481203,n[31]=this.splatRel*l,r};if(this.tsl){const e=this.tsl;e.L.value.fromArray(this.L),e.u.value.fromArray(this.u),e.v.value.fromArray(this.v),e.box.value.fromArray(this.sim.box),e.o.value.fromArray(this.o),e.ext.value.fromArray(this.ext),e.lsize.value.fromArray(this.lsize),e.radius.value=s,e.sMax.value=this.sMax,e.sRange.value=this.sRange,e.cell.value=this.cellPx,e.jump.value=4*s,e.nx.value=this.nodes[0],e.ny.value=this.nodes[1]}if(this.scenes){const e=this.scenes;for(const r of["L","u","v","o","ext","fsize"])e[r].value.fromArray(this[r]);e.box.value.fromArray(this.sim.box);const a=this.cellPx*this.ext[0]/this.lsize[0]*this.floorRes/Math.max(this.L[1],.2);this.scenes.flip.value.fromArray(this.flip),Object.assign(this.scenes.radius,{value:s}),Object.assign(this.scenes.sMax,{value:this.sMax}),Object.assign(this.scenes.sRange,{value:this.sRange}),Object.assign(this.scenes.spray,{value:t}),Object.assign(this.scenes.splat,{value:this.splatRel*a}),Object.assign(this.scenes.nx,{value:this.nodes[0]}),Object.assign(this.scenes.ny,{value:this.nodes[1]})}this.device&&(this.device.queue.writeBuffer(this.uX,0,i(1,0)),this.device.queue.writeBuffer(this.uY,0,i(0,1)))}encode(s,t,i,e){const a=this.renderer,r=this.tslRaster?this.scenes:void 0,n=()=>s??=this.device.createCommandEncoder({label:"fluid.caustics"}),v=()=>{s&&(this.device.queue.submit([s.finish()]),s=void 0)},h=(x,w)=>{v();const b=a.getRenderTarget(),k=a.autoClear,c=a.getClearAlpha();a.getClearColor(this.clearTmp),a.setClearColor(0,0),a.autoClear=!0,a.setRenderTarget(x),a.render(w,os),a.setRenderTarget(b),a.autoClear=k,a.setClearColor(this.clearTmp,c)};if(r)h(this.depthRT,r.depthScene);else{const x=n().beginRenderPass({...e?{timestampWrites:e}:{},colorAttachments:[],depthStencilAttachment:{view:this.depth.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});x.setPipeline(this.pDepth),x.setBindGroup(0,this.bg.depth),x.draw(6,this.sim.n),x.end()}if(this.tsl&&this.tslPasses){v();const x=this.tsl.kernels,w=[x.init];for(let b=0;b<this.iterations;b++)w.push(x.smoothX,x.smoothY);w.push(x.refract),a.compute(w)}else this.encodeNodes(n(),i);if(r)return h(this.mapRT,t===2?r.splatScene:r.meshScene),s;const l=n().beginRenderPass({colorAttachments:[{view:this.map.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});return t===2?(l.setPipeline(this.pSplat),l.setBindGroup(0,this.bg.splat),l.draw(6,this.nodes[0]*this.nodes[1])):(l.setPipeline(this.pMesh),l.setBindGroup(0,this.bg.mesh),l.draw((this.nodes[0]-1)*(this.nodes[1]-1)*6)),l.end(),s}encodeNodes(s,t){const i=Math.ceil(this.nodes[0]/8),e=Math.ceil(this.nodes[1]/8),a=s.beginComputePass(t?{timestampWrites:t}:{});a.setPipeline(this.pInit),a.setBindGroup(0,this.bg.init),a.dispatchWorkgroups(i,e),a.setPipeline(this.pSmooth);for(let r=0;r<this.iterations;r++)a.setBindGroup(0,this.bg.x),a.dispatchWorkgroups(i,e),a.setBindGroup(0,this.bg.y),a.dispatchWorkgroups(i,e);a.setPipeline(this.pRefract),a.setBindGroup(0,this.bg.refract),a.dispatchWorkgroups(i,e),a.end()}},Sa=class{renderer;fluid;caustics;map;strength=de(1);enabled=!0;profiler;toTank=de(new Fe);light=[0,1,0];usable=!0;warned=!1;follow;flip=de(new Te);target;mode=2;constructor(s,t,i=[.4,.8,.35]){this.renderer=s,this.fluid=t,this.caustics=new Aa(t.wgsl?t.device:void 0,t.sim,i,t.tsl?s:void 0,t.tsl?.buffers.attrs.pos),this.setLightDirection(i);const[e,a]=this.caustics.fsize;if(this.caustics.mapRT)this.map=this.caustics.mapRT.texture;else{const r=new Is(new Uint16Array(e*a),e,a,lt,ds);r.magFilter=r.minFilter=es,r.needsUpdate=!0,this.map=r}}setLightDirection(s){const t=Array.isArray(s)?s:[s.x,s.y,s.z],i=Math.hypot(...t)||1,e=[t[0]/i,t[1]/i,t[2]/i];return e[0]===this.light[0]&&e[1]===this.light[1]&&e[2]===this.light[2]&&this.usable?!0:(this.usable=this.caustics.setLight(e),this.usable?(this.light=[this.caustics.flip[0]?-e[0]:e[0],e[1],this.caustics.flip[1]?-e[2]:e[2]],this.flip.value.set(this.caustics.flip[0],this.caustics.flip[1]),!0):(this.warned||console.warn(`FluidCaustics: light direction (${e.map(a=>a.toFixed(2)).join(", ")}) unsupported (light from below${this.fluid.wgsl?", or mirrored on the WGSL passes":""}); caustics off`),this.warned=!0,!1))}followLight(s){return this.follow=s??void 0,this}tankPosition(s){return this.toTank.mul(jt(s,1)).xyz}mapPosition(s){const t=this.fluid.sim.box,i=this.tankPosition(s);return mt(Mt(i.x,ve(t[0]).sub(i.x),this.flip.x),i.y,Mt(i.z,ve(t[2]).sub(i.z),this.flip.y))}insideNode(s){const t=this.fluid.sim.box,i=this.tankPosition(s);return i.x.greaterThan(0).and(i.z.greaterThan(0)).and(i.x.lessThan(t[0])).and(i.z.lessThan(t[2])).and(i.y.lessThan(.05)).select(1,0)}factor(s,t="floor"){const i=this.fluid.sim.box,e=this.mapPosition(s),a=i[1],r=this.light;let n,v,h;t==="floor"?(n=ot(e.x,e.z),v=e.x.greaterThan(0).and(e.z.greaterThan(0)).and(e.x.lessThan(i[0])).and(e.z.lessThan(i[2])).and(e.y.lessThan(.05)),h=1):(n=t==="wallX0"?ot(e.y.negate(),e.z.max(.025)):ot(e.x.max(.025),e.y.negate()),v=e.y.greaterThan(0).and(e.y.lessThan(a)).and(t==="wallX0"?e.x.lessThan(.05):e.z.lessThan(.05)),h=r[1]/Math.max(t==="wallX0"?r[0]:r[2],.05));const l=n.add(a).div(ot(i[0]+a,i[2]+a)),x=Gs(this.map,l).r.mul(h);return v.select(Mt(ve(1),x,this.strength),ve(1))}update(s=this.fluid.frame){if(s&&(s.updateWorldMatrix(!0,!1),this.toTank.value.copy(s.matrixWorld).invert()),this.follow){const i=this.follow;i.updateWorldMatrix(!0,!1);const e=new X().setFromMatrixPosition(i.matrixWorld);i.target&&(i.target.updateWorldMatrix(!0,!1),e.sub(new X().setFromMatrixPosition(i.target.matrixWorld))),s&&e.transformDirection(this.toTank.value),this.setLightDirection(e)}if(!this.enabled||!this.usable){this.strength.value=0;return}if(this.strength.value=1,!this.target&&!this.caustics.mapRT&&(this.renderer.initTexture(this.map),this.target=this.renderer.backend.get(this.map).texture,!this.target))return;this.caustics.writeParams(.6*this.fluid.spacing,.3);let t=this.caustics.encode(void 0,this.mode,this.profiler?.slot("caustics.nodes"),this.profiler?.slot("caustics.depth"));this.caustics.mapRT||(t??=this.fluid.device.createCommandEncoder({label:"fluid.caustics.copy"}),t.copyTextureToTexture({texture:this.caustics.map},{texture:this.target},this.caustics.fsize)),t&&this.fluid.device.queue.submit([t.finish()])}};const Va={count:32768,R:1,wall:.14,floorY:.32,rimY:.72,fill:.25,colorDepth:.16,jet:{radius:.07,length:.25,speed:3.2},stone:15195339};async function Ba({renderer:s,scene:t,garden:i,light:e}){if(!await As.isSupported(s))return null;const a=Va,r=2*a.R,n=[r,1.6,r],v=a.R,h=await As.create(s,{count:a.count,box:n,shape:"cylinder",blocks:[{o:[0,0,0],s:[r,a.fill,r]}]}),l=new ys;l.position.set(-v,a.floorY,-v),l.userData.noBake=!0,t.add(l),h.frame=l;const x=h.addJet({position:[v,0,v],direction:[0,1,0],...a.jet}),w=new Sa(s,h).followLight(e),b=new gs({color:a.stone,roughness:.6}),k=[[a.R+a.wall,0],[a.R+a.wall,a.rimY],[a.R,a.rimY],[a.R,a.floorY]].map(([o,d])=>new Te(o,d)),c=new _t(new pi(k,96),b);c.castShadow=c.receiveShadow=!0;const z=new gs({roughness:.7});z.colorNode=mt(new ct(9411214)).mul(w.factor(ni,"floor"));const g=new _t(new mi(a.R+.01,96),z);g.rotation.x=-Math.PI/2,g.position.y=a.floorY+.001,g.receiveShadow=!0;const m=new ys;m.add(c,g),m.userData.noBake=!0,t.add(m);const u=new ua(s,h).setColorDepth(a.colorDepth);l.add(u);const p=new da(h,u);return l.add(p),i.poolProbe.exclude.push(l),i.poolProbe.dirty(),{fluid:h,water:u,foam:p,caustics:w,tank:l,basin:m,jet:x,update(o){h.step(Math.min(o,1/30)),w.update()}}}export{Va as FOUNTAIN,Ba as buildFountain};
