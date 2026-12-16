/**
 * Mekainism v3.2.0 — Pure WebGL2 PBR + Hardware Stencil Section-Hatch CAD 3D Engine
 * Zero external dependencies. Powers both the 60fps showcase video renderer and the
 * live interactive 3D CAD sandbox on the official Mekainism homepage.
 */
(function (global) {
  'use strict';

  // ─── Linear Algebra Helpers ───────────────────────────────────────────────
  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = 2 * far * near * nf;
    return out;
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zLen = Math.hypot(zx, zy, zz) || 1;
    zx /= zLen; zy /= zLen; zz /= zLen;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xLen = Math.hypot(xx, xy, xz) || 1;
    xx /= xLen; xy /= xLen; xz /= xLen;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    const out = new Float32Array(16);
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4FromTRS(tx, ty, tz, axis, angleRad, sx = 1, sy = 1, sz = 1) {
    const c = Math.cos(angleRad), s = Math.sin(angleRad), t = 1 - c;
    let [x, y, z] = axis;
    const len = Math.hypot(x, y, z) || 1;
    x /= len; y /= len; z /= len;

    const out = new Float32Array(16);
    out[0] = (t * x * x + c) * sx;
    out[1] = (t * x * y + s * z) * sx;
    out[2] = (t * x * z - s * y) * sx;
    out[3] = 0;

    out[4] = (t * x * y - s * z) * sy;
    out[5] = (t * y * y + c) * sy;
    out[6] = (t * y * z + s * x) * sy;
    out[7] = 0;

    out[8] = (t * x * z + s * y) * sz;
    out[9] = (t * y * z - s * x) * sz;
    out[10] = (t * z * z + c) * sz;
    out[11] = 0;

    out[12] = tx;
    out[13] = ty;
    out[14] = tz;
    out[15] = 1;
    return out;
  }

  // ─── Mesh Builder Utilities ───────────────────────────────────────────────
  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.norm = [];
      this.idx = [];
      this.edges = [];
    }

    addTri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz) {
      if (nx === undefined) {
        const ux = bx - ax, uy = by - ay, uz = bz - az;
        const vx = cx - ax, vy = cy - ay, vz = cz - az;
        nx = uy * vz - uz * vy;
        ny = uz * vx - ux * vz;
        nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
      }
      const base = this.pos.length / 3;
      this.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      this.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      this.idx.push(base, base + 1, base + 2);
    }

    addQuad(p0, p1, p2, p3, smoothNormals = null) {
      if (!smoothNormals) {
        this.addTri(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        this.addTri(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
      } else {
        const [n0, n1, n2, n3] = smoothNormals;
        const base = this.pos.length / 3;
        this.pos.push(...p0, ...p1, ...p2, ...p3);
        this.norm.push(...n0, ...n1, ...n2, ...n3);
        this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }

    addEdge(ax, ay, az, bx, by, bz) {
      this.edges.push(ax, ay, az, bx, by, bz);
    }

    /**
     * Revolves a closed 2D profile [(r, z), ...] around the Z axis (watertight!).
     */
    addRevolvedProfile(profileRZ, segs = 56, zOffset = 0, sharpCorners = true) {
      const m = profileRZ.length;
      for (let i = 0; i < m; i++) {
        const [r0, z0raw] = profileRZ[i];
        const [r1, z1raw] = profileRZ[(i + 1) % m];
        const z0 = z0raw + zOffset;
        const z1 = z1raw + zOffset;
        const dr = r1 - r0, dz = z1 - z0;
        // Outward normal in (r, z) plane assuming CCW or CW profile:
        // For CW outer->inner->back loop, let's compute outward normal consistently
        let nr = dz, nz = -dr;
        const nl = Math.hypot(nr, nz) || 1;
        nr /= nl; nz /= nl;

        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2;
          const a1 = ((s + 1) / segs) * Math.PI * 2;
          const c0 = Math.cos(a0), s0 = Math.sin(a0);
          const c1 = Math.cos(a1), s1 = Math.sin(a1);

          const p0 = [r0 * c0, r0 * s0, z0];
          const p1 = [r0 * c1, r0 * s1, z0];
          const p2 = [r1 * c1, r1 * s1, z1];
          const p3 = [r1 * c0, r1 * s0, z1];

          const nA = [nr * c0, nr * s0, nz];
          const nB = [nr * c1, nr * s1, nz];
          this.addQuad(p0, p1, p2, p3, [nA, nB, nB, nA]);

          if (sharpCorners && Math.hypot(dr, dz) > 0.4) {
            this.addEdge(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
          }
        }
      }
    }

    addBox(cx, cy, cz, wx, wy, wz) {
      const hx = wx * 0.5, hy = wy * 0.5, hz = wz * 0.5;
      const v = [
        [cx - hx, cy - hy, cz - hz], [cx + hx, cy - hy, cz - hz],
        [cx + hx, cy + hy, cz - hz], [cx - hx, cy + hy, cz - hz],
        [cx - hx, cy - hy, cz + hz], [cx + hx, cy - hy, cz + hz],
        [cx + hx, cy + hy, cz + hz], [cx - hx, cy + hy, cz + hz]
      ];
      const faces = [
        [4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3],
        [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]
      ];
      for (const f of faces) {
        this.addQuad(v[f[0]], v[f[1]], v[f[2]], v[f[3]]);
      }
      const eIdx = [
        [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]
      ];
      for (const [a, b] of eIdx) {
        this.addEdge(...v[a], ...v[b]);
      }
    }

    addSphere(cx, cy, cz, r, latSegs = 16, lonSegs = 24) {
      for (let i = 0; i < latSegs; i++) {
        const t0 = (i / latSegs) * Math.PI;
        const t1 = ((i + 1) / latSegs) * Math.PI;
        const st0 = Math.sin(t0), ct0 = Math.cos(t0);
        const st1 = Math.sin(t1), ct1 = Math.cos(t1);
        for (let j = 0; j < lonSegs; j++) {
          const p0 = (j / lonSegs) * Math.PI * 2;
          const p1 = ((j + 1) / lonSegs) * Math.PI * 2;
          const cp0 = Math.cos(p0), sp0 = Math.sin(p0);
          const cp1 = Math.cos(p1), sp1 = Math.sin(p1);

          const n00 = [st0 * cp0, st0 * sp0, ct0];
          const n10 = [st0 * cp1, st0 * sp1, ct0];
          const n11 = [st1 * cp1, st1 * sp1, ct1];
          const n01 = [st1 * cp0, st1 * sp0, ct1];

          const v00 = [cx + r * n00[0], cy + r * n00[1], cz + r * n00[2]];
          const v10 = [cx + r * n10[0], cy + r * n10[1], cz + r * n10[2]];
          const v11 = [cx + r * n11[0], cy + r * n11[1], cz + r * n11[2]];
          const v01 = [cx + r * n01[0], cy + r * n01[1], cz + r * n01[2]];
          this.addQuad(v00, v01, v11, v10, [n00, n01, n11, n10]);
        }
      }
    }
  }

  // ─── Parametric Precision Mechanical Part Generators ──────────────────────

  /**
   * Watertight involute/helical gear with bore, hub boss, and tooth profile.
   */
  function createGearMesh(gl, teeth, moduleMm, widthMm, boreRadius, helixDeg = 14) {
    const mb = new MeshBuilder();
    const pitchR = (teeth * moduleMm) * 0.5;
    const outerR = pitchR + moduleMm * 1.0;
    const rootR = pitchR - moduleMm * 1.22;
    const stepsPerTooth = 8;
    const totalPts = teeth * stepsPerTooth;
    const zSlices = 6;
    const halfW = widthMm * 0.5;
    const helixTan = Math.tan((helixDeg * Math.PI) / 180);

    function ringPoints(z) {
      const twist = (z * helixTan) / Math.max(4, pitchR);
      const pts = [];
      for (let i = 0; i < totalPts; i++) {
        const toothPhase = (i % stepsPerTooth) / stepsPerTooth;
        const baseAngle = (i / totalPts) * Math.PI * 2 + twist;
        let r = rootR;
        if (toothPhase >= 0.14 && toothPhase < 0.30) {
          const u = (toothPhase - 0.14) / 0.16;
          r = rootR + (outerR - rootR) * (u * u * (3 - 2 * u));
        } else if (toothPhase >= 0.30 && toothPhase < 0.54) {
          r = outerR;
        } else if (toothPhase >= 0.54 && toothPhase < 0.70) {
          const u = 1.0 - (toothPhase - 0.54) / 0.16;
          r = rootR + (outerR - rootR) * (u * u * (3 - 2 * u));
        }
        pts.push([r * Math.cos(baseAngle), r * Math.sin(baseAngle), z]);
      }
      return pts;
    }

    const rings = [];
    for (let s = 0; s <= zSlices; s++) {
      const z = -halfW + (s / zSlices) * widthMm;
      rings.push(ringPoints(z));
    }

    // Outer toothed perimeter
    for (let s = 0; s < zSlices; s++) {
      const rA = rings[s], rB = rings[s + 1];
      for (let i = 0; i < totalPts; i++) {
        const ni = (i + 1) % totalPts;
        mb.addQuad(rA[i], rB[i], rB[ni], rA[ni]);
      }
    }

    // Bore inner wall + front/back annular caps
    const frontRing = rings[zSlices];
    const backRing = rings[0];
    for (let i = 0; i < totalPts; i++) {
      const ni = (i + 1) % totalPts;
      const a0 = (i / totalPts) * Math.PI * 2;
      const a1 = (ni / totalPts) * Math.PI * 2;
      const bf0 = [boreRadius * Math.cos(a0), boreRadius * Math.sin(a0), halfW];
      const bf1 = [boreRadius * Math.cos(a1), boreRadius * Math.sin(a1), halfW];
      const bb0 = [boreRadius * Math.cos(a0), boreRadius * Math.sin(a0), -halfW];
      const bb1 = [boreRadius * Math.cos(a1), boreRadius * Math.sin(a1), -halfW];

      // Front cap (+Z)
      mb.addQuad(bf0, bf1, frontRing[ni], frontRing[i]);
      // Back cap (-Z)
      mb.addQuad(backRing[i], backRing[ni], bb1, bb0);
      // Inner bore wall (inward normals)
      const n0 = [-Math.cos(a0), -Math.sin(a0), 0];
      const n1 = [-Math.cos(a1), -Math.sin(a1), 0];
      mb.addQuad(bb0, bb1, bf1, bf0, [n0, n1, n1, n0]);

      // Sharp CAD feature edges on front/back tooth silhouettes & bore
      mb.addEdge(...frontRing[i], ...frontRing[ni]);
      mb.addEdge(...backRing[i], ...backRing[ni]);
      mb.addEdge(...bf0, ...bf1);
      mb.addEdge(...bb0, ...bb1);
      if (i % 4 === 0) {
        mb.addEdge(...backRing[i], ...frontRing[i]);
      }
    }

    return uploadMesh(gl, mb);
  }

  /**
   * Stepped transmission shaft along Z axis.
   */
  function createSteppedShaftMesh(gl, profileRZ, keywaySpec = null) {
    const mb = new MeshBuilder();
    mb.addRevolvedProfile(profileRZ, 52, 0, true);
    if (keywaySpec) {
      mb.addBox(keywaySpec.x, keywaySpec.y, keywaySpec.z, keywaySpec.wx, keywaySpec.wy, keywaySpec.wz);
    }
    return uploadMesh(gl, mb);
  }

  /**
   * Deep-groove / angular-contact ball bearing components:
   * returns { outerRing, innerRing, ball, cage } so each element animates with true FTF/BSF pure-rolling kinematics!
   */
  function createBearingMeshes(gl, innerR, outerR, width) {
    const hw = width * 0.5;
    const pitchR = (innerR + outerR) * 0.5;
    const ballR = (outerR - innerR) * 0.28;
    const shoulderT = (outerR - innerR) * 0.20;

    // 1. Outer Ring (with concave inner raceway)
    const outerProfile = [
      [outerR, -hw + 0.6],
      [outerR - 0.6, -hw],
      [outerR - shoulderT, -hw],
      [outerR - shoulderT, -ballR * 0.72],
    ];
    for (let k = 0; k <= 8; k++) {
      const ang = -0.85 + (k / 8) * 1.7;
      outerProfile.push([pitchR + Math.cos(ang) * ballR * 1.03, Math.sin(ang) * ballR * 1.03]);
    }
    outerProfile.push(
      [outerR - shoulderT, ballR * 0.72],
      [outerR - shoulderT, hw],
      [outerR - 0.6, hw],
      [outerR, hw - 0.6]
    );
    const outerMb = new MeshBuilder();
    outerMb.addRevolvedProfile(outerProfile, 56, 0, true);

    // 2. Inner Ring (with concave outer raceway)
    const innerProfile = [
      [innerR, hw - 0.5],
      [innerR + 0.5, hw],
      [innerR + shoulderT, hw],
      [innerR + shoulderT, ballR * 0.72],
    ];
    for (let k = 8; k >= 0; k--) {
      const ang = -0.85 + (k / 8) * 1.7;
      innerProfile.push([pitchR - Math.cos(ang) * ballR * 1.03, Math.sin(ang) * ballR * 1.03]);
    }
    innerProfile.push(
      [innerR + shoulderT, -ballR * 0.72],
      [innerR + shoulderT, -hw],
      [innerR + 0.5, -hw],
      [innerR, -hw + 0.5]
    );
    const innerMb = new MeshBuilder();
    innerMb.addRevolvedProfile(innerProfile, 56, 0, true);

    // 3. Single Precision Steel Ball (instanced N times around pitch circle)
    const ballMb = new MeshBuilder();
    ballMb.addSphere(0, 0, 0, ballR, 14, 22);

    // 4. Split Crown Cage (annular pocketed retainer ring)
    const cageMb = new MeshBuilder();
    const cageR0 = pitchR - ballR * 0.34;
    const cageR1 = pitchR + ballR * 0.34;
    const cageProfile = [
      [cageR1, -hw * 0.58],
      [cageR0, -hw * 0.58],
      [cageR0, -ballR * 0.42],
      [cageR1, -ballR * 0.42]
    ];
    cageMb.addRevolvedProfile(cageProfile, 44, 0, false);
    const cageProfileFront = [
      [cageR1, ballR * 0.42],
      [cageR0, ballR * 0.42],
      [cageR0, hw * 0.58],
      [cageR1, hw * 0.58]
    ];
    cageMb.addRevolvedProfile(cageProfileFront, 44, 0, false);
    // Bridge posts between balls (10 balls)
    const numBalls = 10;
    for (let b = 0; b < numBalls; b++) {
      const a = ((b + 0.5) / numBalls) * Math.PI * 2;
      const bx = pitchR * Math.cos(a), by = pitchR * Math.sin(a);
      cageMb.addBox(bx, by, 0, ballR * 0.48, ballR * 0.48, hw * 1.12);
    }

    return {
      outerRing: uploadMesh(gl, outerMb),
      innerRing: uploadMesh(gl, innerMb),
      ball: uploadMesh(gl, ballMb),
      cage: uploadMesh(gl, cageMb),
      pitchR,
      ballR,
      numBalls
    };
  }

  /**
   * Gearbox housing base & rear wall with machined pockets.
   */
  function createHousingMesh(gl) {
    const mb = new MeshBuilder();
    // Base bedplate, back structural wall, left & right bearing pedestals
    mb.addBox(0, -34, 0, 152, 10, 56);
    mb.addBox(0, -4, -25, 152, 52, 7);
    mb.addBox(-72, -4, 0, 8, 52, 56);
    mb.addBox(72, -4, 0, 8, 52, 56);
    mb.addBox(0, 22, 0, 152, 7, 56);
    // Mounting feet lugs
    mb.addBox(-66, -37, 26, 22, 6, 14);
    mb.addBox(66, -37, 26, 22, 6, 14);
    mb.addBox(-66, -37, -26, 22, 6, 14);
    mb.addBox(66, -37, -26, 22, 6, 14);
    return uploadMesh(gl, mb);
  }

  /**
   * Sweeps a multi-layer flexible cable (outer TPE jacket + braided shield + 7 twisted copper core strands + 180°-aligned terminals)
   * along a dynamic 3D cubic Bezier curve!
   */
  function buildDynamicCableMeshes(gl, p0, p1, p2, p3) {
    function evalBezier(t) {
      const u = 1 - t;
      const b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
      return [
        b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
        b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
        b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2]
      ];
    }

    function evalTangent(t) {
      const eps = 0.002;
      const a = evalBezier(Math.max(0, t - eps));
      const b = evalBezier(Math.min(1, t + eps));
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const l = Math.hypot(tx, ty, tz) || 1;
      return [tx / l, ty / l, tz / l];
    }

    function frameAt(t) {
      const P = evalBezier(t);
      const T = evalTangent(t);
      const up = Math.abs(T[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
      let nx = up[1] * T[2] - up[2] * T[1];
      let ny = up[2] * T[0] - up[0] * T[2];
      let nz = up[0] * T[1] - up[1] * T[0];
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const bx = T[1] * nz - T[2] * ny;
      const by = T[2] * nx - T[0] * nz;
      const bz = T[0] * ny - T[1] * nx;
      return { P, T, N: [nx, ny, nz], B: [bx, by, bz] };
    }

    function sweepTube(mb, tStart, tEnd, steps, radius, radialSegs, offsetFn = null) {
      const rings = [];
      for (let i = 0; i <= steps; i++) {
        const t = tStart + (i / steps) * (tEnd - tStart);
        const f = frameAt(t);
        const off = offsetFn ? offsetFn(t) : [0, 0];
        const cx = f.P[0] + f.N[0] * off[0] + f.B[0] * off[1];
        const cy = f.P[1] + f.N[1] * off[0] + f.B[1] * off[1];
        const cz = f.P[2] + f.N[2] * off[0] + f.B[2] * off[1];
        const ring = [];
        for (let j = 0; j < radialSegs; j++) {
          const a = (j / radialSegs) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const nx = f.N[0] * ca + f.B[0] * sa;
          const ny = f.N[1] * ca + f.B[1] * sa;
          const nz = f.N[2] * ca + f.B[2] * sa;
          ring.push({
            p: [cx + nx * radius, cy + ny * radius, cz + nz * radius],
            n: [nx, ny, nz]
          });
        }
        rings.push(ring);
      }
      for (let i = 0; i < steps; i++) {
        const r0 = rings[i], r1 = rings[i + 1];
        for (let j = 0; j < radialSegs; j++) {
          const nj = (j + 1) % radialSegs;
          mb.addQuad(r0[j].p, r1[j].p, r1[nj].p, r0[nj].p, [r0[j].n, r1[j].n, r1[nj].n, r0[nj].n]);
        }
      }
    }

    // 1. Outer flexible jacket (t = 0.14 .. 0.86)
    const jacketMb = new MeshBuilder();
    sweepTube(jacketMb, 0.13, 0.87, 36, 3.3, 18);

    // 2. Braided metallic shield layer (t = 0.08 .. 0.92)
    const shieldMb = new MeshBuilder();
    sweepTube(shieldMb, 0.08, 0.92, 36, 2.45, 16);

    // 3. 7-strand twisted copper cores (t = 0.03 .. 0.97)
    const copperMb = new MeshBuilder();
    sweepTube(copperMb, 0.03, 0.97, 42, 0.68, 10); // center strand
    for (let k = 0; k < 6; k++) {
      const basePhase = (k / 6) * Math.PI * 2;
      sweepTube(copperMb, 0.03, 0.97, 46, 0.64, 10, (t) => {
        const ang = basePhase + t * Math.PI * 12;
        return [Math.cos(ang) * 1.42, Math.sin(ang) * 1.42];
      });
    }

    // 4. Terminals at both ends (180° properly oriented outward along tangent!)
    const termMb = new MeshBuilder();
    for (const endT of [0.0, 1.0]) {
      const f = frameAt(endT);
      const dir = endT === 0.0 ? -1 : 1;
      const bx = f.P[0] + f.T[0] * dir * 3.0;
      const by = f.P[1] + f.T[1] * dir * 3.0;
      const bz = f.P[2] + f.T[2] * dir * 3.0;
      // Crimp barrel + flat ring-lug tongue
      termMb.addSphere(f.P[0], f.P[1], f.P[2], 3.7, 10, 16);
      termMb.addBox(bx, by, bz, 7.6, 3.0, 7.6);
    }

    return {
      jacket: uploadMesh(gl, jacketMb),
      shield: uploadMesh(gl, shieldMb),
      copper: uploadMesh(gl, copperMb),
      terminals: uploadMesh(gl, termMb)
    };
  }

  /**
   * CNC Endmill + Toolholder mesh for CAM / 8-axis DFM showcase.
   */
  function createCncToolMesh(gl) {
    const holderProfile = [
      [0.1, 34], [14, 34], [14, 24], [19, 21], [19, 17], [11, 14], [9, 2], [5.2, 0], [0.1, 0]
    ];
    const holderMb = new MeshBuilder();
    holderMb.addRevolvedProfile(holderProfile, 44, 0, true);

    const cutterProfile = [
      [0.1, 0], [4.8, 0], [4.8, -22], [4.4, -22.5], [0.1, -22.5]
    ];
    const cutterMb = new MeshBuilder();
    cutterMb.addRevolvedProfile(cutterProfile, 36, 0, true);

    return {
      holder: uploadMesh(gl, holderMb),
      cutter: uploadMesh(gl, cutterMb)
    };
  }

  function uploadMesh(gl, mb) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.norm), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mb.idx), gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    let edgeVao = null, edgeVertCount = 0, edgeBuf = null;
    if (mb.edges.length > 0) {
      edgeVao = gl.createVertexArray();
      gl.bindVertexArray(edgeVao);
      edgeBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mb.edges), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      edgeVertCount = mb.edges.length / 3;
    }

    return {
      vao,
      posBuf,
      normBuf,
      idxBuf,
      indexCount: mb.idx.length,
      edgeVao,
      edgeBuf,
      edgeVertCount,
      dispose() {
        gl.deleteBuffer(posBuf);
        gl.deleteBuffer(normBuf);
        gl.deleteBuffer(idxBuf);
        gl.deleteVertexArray(vao);
        if (edgeBuf) gl.deleteBuffer(edgeBuf);
        if (edgeVao) gl.deleteVertexArray(edgeVao);
      }
    };
  }

  // ─── GLSL Shaders (Cook-Torrance PBR + Micro-Texture + Stencil Section Hatch) ─
  const SURFACE_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  layout(location = 1) in vec3 aNormal;
  uniform mat4 uViewProj;
  uniform mat4 uModel;
  out vec3 vWorldPos;
  out vec3 vLocalPos;
  out vec3 vNormal;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vLocalPos = aPos;
    vNormal = mat3(uModel) * aNormal;
    gl_Position = uViewProj * wp;
  }`;

  const SURFACE_FS = `#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  in vec3 vLocalPos;
  in vec3 vNormal;

  uniform vec3 uEyePos;
  uniform vec3 uBaseColor;
  uniform float uMetallic;
  uniform float uRoughness;
  uniform float uAlpha;
  uniform int uMicroTex;       // 0 = off, 1 = CNC lathe turned grooves, 2 = brushed anodized, 3 = copper strand

  uniform int uClipEnable;
  uniform vec4 uClipPlane;     // nx, ny, nz, offset -> discard when dot(worldPos, n) > offset
  uniform int uHatchMode;      // 0 = PBR surface, 1 = SOLID section hatch (active part), 2 = DASHED section hatch (other parts)
  uniform vec2 uHatchDir;      // cos, sin
  uniform float uHatchPeriod;
  uniform vec3 uHatchTint;

  out vec4 FragColor;

  const float PI = 3.14159265359;

  float distGGX(vec3 N, vec3 H, float rough) {
    float a = rough * rough;
    float a2 = a * a;
    float NdotH = max(dot(N, H), 0.0);
    float denom = (NdotH * NdotH * (a2 - 1.0) + 1.0);
    return a2 / max(PI * denom * denom, 0.0001);
  }

  float geomSmith(float NdotV, float NdotL, float rough) {
    float r = rough + 1.0;
    float k = (r * r) / 8.0;
    float gv = NdotV / (NdotV * (1.0 - k) + k);
    float gl = NdotL / (NdotL * (1.0 - k) + k);
    return gv * gl;
  }

  vec3 pbrLight(vec3 N, vec3 V, vec3 L, vec3 rad, vec3 albedo, float metal, float rough, vec3 F0) {
    vec3 H = normalize(V + L);
    float NdotL = max(dot(N, L), 0.0);
    float NdotV = max(dot(N, V), 0.001);
    if (NdotL <= 0.0) return vec3(0.0);
    float D = distGGX(N, H, rough);
    float G = geomSmith(NdotV, NdotL, rough);
    vec3 F = F0 + (1.0 - F0) * pow(clamp(1.0 - max(dot(H, V), 0.0), 0.0, 1.0), 5.0);
    vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - metal);
    return (kD * albedo / PI + spec) * rad * NdotL;
  }

  void main() {
    if (uClipEnable != 0) {
      float h = dot(vWorldPos, uClipPlane.xyz) - uClipPlane.w;
      if (h > 0.0) discard;
    }

    if (uHatchMode == 1 || uHatchMode == 2) {
      float diag = gl_FragCoord.x * uHatchDir.x + gl_FragCoord.y * uHatchDir.y;
      float distToLine = abs(mod(diag, uHatchPeriod) - uHatchPeriod * 0.5);
      float lineMask = 1.0 - smoothstep(0.42, 1.18, distToLine);
      if (uHatchMode == 2) {
        // Dashed section hatch for non-selected straddling assembly parts!
        float along = -gl_FragCoord.x * uHatchDir.y + gl_FragCoord.y * uHatchDir.x;
        float dashPos = mod(along, 11.0);
        float dashMask = 1.0 - smoothstep(5.0, 5.9, dashPos);
        lineMask *= dashMask;
      }
      vec3 baseCap = mix(uBaseColor, vec3(0.14, 0.20, 0.29), uHatchMode == 2 ? 0.55 : 0.36);
      vec3 ink = uHatchMode == 1 ? uHatchTint : mix(uHatchTint, vec3(0.55, 0.66, 0.80), 0.45);
      vec3 col = mix(baseCap, ink, lineMask * (uHatchMode == 1 ? 0.85 : 0.62));
      FragColor = vec4(col, 1.0);
      return;
    }

    vec3 N = normalize(length(vNormal) > 1e-5 ? vNormal : vec3(0.0, 1.0, 0.0));
    vec3 V = normalize(uEyePos - vWorldPos);
    if (dot(N, V) < 0.0) N = -N;

    float rough = clamp(uRoughness, 0.05, 0.96);
    vec3 albedo = uBaseColor;

    // Optional PBR Ra surface micro-textures (lathe turning rings / brushed anodized)
    if (uMicroTex == 1) {
      float radial = length(vLocalPos.xy);
      float groove = sin(radial * 11.5 + vLocalPos.z * 13.0);
      N = normalize(N + vec3(groove * 0.075, groove * 0.055, -groove * 0.065));
      rough = clamp(rough + groove * 0.035, 0.06, 0.92);
      albedo *= (0.97 + 0.04 * groove);
    } else if (uMicroTex == 2) {
      float grain = sin(vLocalPos.x * 24.0) * cos(vLocalPos.z * 5.0);
      N = normalize(N + vec3(0.0, grain * 0.04, grain * 0.04));
    }

    vec3 F0 = mix(vec3(0.04), albedo, uMetallic);
    vec3 Lo = vec3(0.0);
    Lo += pbrLight(N, V, normalize(vec3(0.55, 0.78, 0.65)), vec3(2.85, 2.90, 3.05), albedo, uMetallic, rough, F0);
    Lo += pbrLight(N, V, normalize(vec3(-0.72, 0.35, 0.48)), vec3(1.25, 1.55, 1.95), albedo, uMetallic, rough, F0);
    Lo += pbrLight(N, V, normalize(vec3(0.10, -0.60, -0.82)), vec3(0.85, 1.45, 1.40), albedo, uMetallic, rough, F0);

    // Studio hemisphere ambient + crisp Fresnel rim
    float skyFactor = N.y * 0.5 + 0.5;
    vec3 envAmb = mix(vec3(0.07, 0.09, 0.14), vec3(0.24, 0.30, 0.40), skyFactor) * albedo;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.5);
    vec3 envSpec = mix(vec3(0.12, 0.22, 0.34), vec3(0.33, 0.87, 0.76), fresnel * 0.55) * (1.0 - rough * 0.65) * (0.25 + 0.75 * uMetallic);

    vec3 color = envAmb + envSpec + Lo;
    // ACES-inspired filmic tonemap
    color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
    color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
    FragColor = vec4(color, uAlpha);
  }`;

  const LINE_VS = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 aPos;
  uniform mat4 uViewProj;
  uniform mat4 uModel;
  uniform float uDepthBias;
  out vec3 vWorldPos;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vec4 clip = uViewProj * wp;
    clip.z += uDepthBias * clip.w;
    gl_Position = clip;
  }`;

  const LINE_FS = `#version 300 es
  precision highp float;
  in vec3 vWorldPos;
  uniform vec4 uColor;
  uniform int uClipEnable;
  uniform vec4 uClipPlane;
  uniform int uDashed;
  out vec4 FragColor;
  void main() {
    if (uClipEnable != 0) {
      if (dot(vWorldPos, uClipPlane.xyz) - uClipPlane.w > 0.03) discard;
    }
    if (uDashed != 0) {
      float d = mod(gl_FragCoord.x * 0.9239 + gl_FragCoord.y * 0.3827, 10.0);
      if (d > 5.2) discard;
    }
    FragColor = uColor;
  }`;

  function compileProgram(gl, vsSrc, fsSrc) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSrc);
    gl.compileShader(vs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
      throw new Error('VS error: ' + gl.getShaderInfoLog(vs));
    }
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSrc);
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      throw new Error('FS error: ' + gl.getShaderInfoLog(fs));
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('Link error: ' + gl.getProgramInfoLog(prog));
    }
    return prog;
  }

  // ─── Main Mekainism WebGL2 Engine ─────────────────────────────────────────
  class MekainismCadViewport {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', {
        antialias: true,
        stencil: true,
        alpha: false,
        preserveDrawingBuffer: true
      });
      if (!gl) throw new Error('WebGL2 unavailable');
      this.gl = gl;

      this.surfProg = compileProgram(gl, SURFACE_VS, SURFACE_FS);
      this.lineProg = compileProgram(gl, LINE_VS, LINE_FS);

      // Build mechanical assembly library
      this.gearPinion = createGearMesh(gl, 16, 2.2, 16, 8.5, 15);
      this.gearMain = createGearMesh(gl, 28, 2.2, 18, 12.0, -15);
      this.gearOut = createGearMesh(gl, 22, 2.2, 16, 10.0, 15);

      this.shaftInput = createSteppedShaftMesh(gl, [
        [0.1, -34], [7.2, -34], [7.2, -20], [8.5, -20], [8.5, 22], [7.2, 22], [7.2, 36], [0.1, 36]
      ], { x: 0, y: 7.1, z: 29, wx: 3.4, wy: 2.6, wz: 11 });

      this.shaftMid = createSteppedShaftMesh(gl, [
        [0.1, -28], [10.0, -28], [10.0, -16], [12.0, -16], [12.0, 16], [10.0, 16], [10.0, 28], [0.1, 28]
      ]);

      this.shaftOutput = createSteppedShaftMesh(gl, [
        [0.1, -28], [9.0, -28], [9.0, -16], [10.0, -16], [10.0, 20], [8.5, 20], [8.5, 42], [0.1, 42]
      ], { x: 0, y: 8.3, z: 32, wx: 3.8, wy: 2.8, wz: 14 });

      this.bearingMain = createBearingMeshes(gl, 10.0, 22.5, 10.0);
      this.bearingSmall = createBearingMeshes(gl, 7.2, 17.5, 8.5);
      this.housing = createHousingMesh(gl);
      this.cncTool = createCncToolMesh(gl);

      // CAD Reference Grid + Dynamic Section Cap VAO
      this.gridMesh = this._buildFloorGrid(gl);
      this.capVao = gl.createVertexArray();
      this.capPosBuf = gl.createBuffer();
      this.capNormBuf = gl.createBuffer();
      gl.bindVertexArray(this.capVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.capPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, 18 * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.capNormBuf);
      gl.bufferData(gl.ARRAY_BUFFER, 18 * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      // Dynamic toolpath / datum overlay line buffer
      this.dynLineVao = gl.createVertexArray();
      this.dynLineBuf = gl.createBuffer();
      gl.bindVertexArray(this.dynLineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynLineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, 4096 * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      this.cachedCableKey = '';
      this.cachedCable = null;
    }

    _buildFloorGrid(gl) {
      const verts = [];
      const extent = 130, step = 13;
      for (let i = -extent; i <= extent; i += step) {
        verts.push(i, -42, -extent, i, -42, extent);
        verts.push(-extent, -42, i, extent, -42, i);
      }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      return { vao, count: verts.length / 3 };
    }

    _getCableMeshes(sagY, swayZ, handleScale = 1.0) {
      const key = `${sagY.toFixed(2)}_${swayZ.toFixed(2)}_${handleScale.toFixed(2)}`;
      if (key === this.cachedCableKey && this.cachedCable) {
        return this.cachedCable;
      }
      if (this.cachedCable) {
        this.cachedCable.jacket.dispose();
        this.cachedCable.shield.dispose();
        this.cachedCable.copper.dispose();
        this.cachedCable.terminals.dispose();
      }
      const p0 = [-54, 18, 26];
      const p1 = [-22 * handleScale, 14 - sagY * 0.85, 36 + swayZ];
      const p2 = [24 * handleScale, 10 - sagY * 1.15, 34 - swayZ * 0.7];
      const p3 = [56, 16, 24];
      this.cachedCable = buildDynamicCableMeshes(this.gl, p0, p1, p2, p3);
      this.cachedCableKey = key;
      return this.cachedCable;
    }

    /**
     * Renders the 3D scene with configurable engineering parameters:
     * @param opts {
     *   yaw, pitch, dist, target: [x,y,z],
     *   spinAngle: radians,
     *   explode: 0..1,
     *   sectionEnabled: boolean,
     *   sectionZ: number,
     *   selectedPartId: null | 'gearMain' | 'shaftMid' | 'bearingMain' | 'housing',
     *   bearingDynamicsOn: boolean,
     *   axialForceDir: 1 | -1 | 0,
     *   microTextureOn: boolean,
     *   showCable: boolean,
     *   cableGravitySag: number,
     *   cableSway: number,
     *   cableHandleScale: number,
     *   showCncTool: boolean,
     *   cncProgress: 0..1,
     *   focusMode: 'assembly' | 'bearing' | 'cable' | 'cnc'
     * }
     */
    render(opts) {
      const gl = this.gl;
      const w = this.canvas.width;
      const h = this.canvas.height;
      gl.viewport(0, 0, w, h);

      gl.clearColor(0.055, 0.075, 0.115, 1.0);
      gl.clearStencil(128);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);

      const yaw = opts.yaw ?? 0.58;
      const pitch = opts.pitch ?? 0.34;
      const dist = opts.dist ?? 168;
      const target = opts.target ?? [0, -2, 0];
      const eye = [
        target[0] + dist * Math.cos(pitch) * Math.sin(yaw),
        target[1] + dist * Math.sin(pitch),
        target[2] + dist * Math.cos(pitch) * Math.cos(yaw)
      ];

      const proj = mat4Perspective((36 * Math.PI) / 180, Math.max(0.2, w / Math.max(1, h)), 2.0, 900.0);
      const view = mat4LookAt(eye, target, [0, 1, 0]);
      const vp = mat4Multiply(proj, view);

      // 1. Floor CAD reference grid
      this._drawLinesRaw(vp, mat4Identity(), this.gridMesh.vao, this.gridMesh.count, [0.16, 0.23, 0.34, 0.45], false, null, false);

      const spin = opts.spinAngle ?? 0;
      const ex = (opts.explode ?? 0) * 34;
      const micro = opts.microTextureOn !== false ? 1 : 0;
      const clipOn = !!opts.sectionEnabled;
      const clipPlane = opts.clipPlane ?? [0, 0, 1, opts.sectionZ ?? 2.0]; // slice perpendicular to +Z
      const selId = opts.selectedPartId ?? null;

      // Collect parts list: { id, mesh, model, color, metal, rough, micro, hatchIdx, edgeAlpha }
      const parts = [];

      const focus = opts.focusMode || 'assembly';

      if (focus === 'bearing') {
        // High-detail closeup of Directional Ball Bearing Dynamics!
        const axialShift = (opts.axialForceDir || 0) * (opts.axialWeakDetach ? 3.8 : 0.9);
        const innerSpin = spin * 2.2;
        const b = this.bearingMain;
        parts.push({
          id: 'outerRing', mesh: b.outerRing,
          model: mat4FromTRS(0, 0, 0, [0, 0, 1], 0, 2.2, 2.2, 2.2),
          color: [0.68, 0.73, 0.80], metal: 0.88, rough: 0.20, micro, hatchIdx: 0
        });
        parts.push({
          id: 'innerRing', mesh: b.innerRing,
          model: mat4FromTRS(0, 0, axialShift, [0, 0, 1], innerSpin, 2.2, 2.2, 2.2),
          color: [0.76, 0.80, 0.86], metal: 0.90, rough: 0.17, micro, hatchIdx: 1
        });
        // FTF / BSF pure-rolling kinematics when bearingDynamicsOn == true; stationary (but ALWAYS visible!) when false!
        const cageAngle = opts.bearingDynamicsOn
          ? 0.5 * (1.0 - b.ballR / b.pitchR) * innerSpin
          : 0.0;
        const ballSelfSpin = opts.bearingDynamicsOn
          ? -(b.pitchR / b.ballR) * cageAngle
          : 0.0;
        parts.push({
          id: 'cage', mesh: b.cage,
          model: mat4FromTRS(0, 0, axialShift * 0.5, [0, 0, 1], cageAngle, 2.2, 2.2, 2.2),
          color: [0.83, 0.65, 0.32], metal: 0.82, rough: 0.28, micro: 0, hatchIdx: 3
        });
        for (let i = 0; i < b.numBalls; i++) {
          const orbitA = cageAngle + (i / b.numBalls) * Math.PI * 2;
          const bx = b.pitchR * 2.2 * Math.cos(orbitA);
          const by = b.pitchR * 2.2 * Math.sin(orbitA);
          parts.push({
            id: 'roller_' + i, mesh: b.ball,
            model: mat4FromTRS(bx, by, axialShift * 0.5, [0, 0, 1], ballSelfSpin, 2.2, 2.2, 2.2),
            color: [0.88, 0.91, 0.96], metal: 0.96, rough: 0.09, micro: 0, hatchIdx: 2, skipSectionCap: true
          });
        }
      } else {
        // Full 3-Stage Helical Gearbox + Bearings + Housing + Optional Cable / CNC
        const x1 = -44 - ex * 0.5, x2 = 0, x3 = 48 + ex * 0.5;
        const r1 = spin * 1.75;
        const r2 = -r1 * (16 / 28);
        const r3 = -r2 * (28 / 22);

        if (focus !== 'cable') {
          parts.push({
            id: 'housing', mesh: this.housing,
            model: mat4FromTRS(0, -ex * 0.45, -ex * 0.35, [0, 1, 0], 0),
            color: [0.34, 0.40, 0.49], metal: 0.62, rough: 0.44, micro: micro ? 2 : 0, hatchIdx: 0
          });
        }

        // Input shaft + pinion
        parts.push({
          id: 'shaftInput', mesh: this.shaftInput,
          model: mat4FromTRS(x1, 0, -ex * 0.5, [0, 0, 1], r1),
          color: [0.74, 0.78, 0.84], metal: 0.88, rough: 0.22, micro, hatchIdx: 1
        });
        parts.push({
          id: 'gearPinion', mesh: this.gearPinion,
          model: mat4FromTRS(x1, 0, 0, [0, 0, 1], r1),
          color: [0.58, 0.70, 0.84], metal: 0.86, rough: 0.24, micro, hatchIdx: 2
        });

        // Middle shaft + main helical gear + main ball bearing
        parts.push({
          id: 'shaftMid', mesh: this.shaftMid,
          model: mat4FromTRS(x2, 0, 0, [0, 0, 1], r2),
          color: [0.78, 0.81, 0.86], metal: 0.90, rough: 0.18, micro, hatchIdx: 3
        });
        parts.push({
          id: 'gearMain', mesh: this.gearMain,
          model: mat4FromTRS(x2, 0, 0, [0, 0, 1], r2),
          color: [0.72, 0.77, 0.84], metal: 0.88, rough: 0.21, micro, hatchIdx: 4
        });

        // Output shaft + output gear
        parts.push({
          id: 'shaftOutput', mesh: this.shaftOutput,
          model: mat4FromTRS(x3, 0, ex * 0.6, [0, 0, 1], r3),
          color: [0.76, 0.80, 0.86], metal: 0.90, rough: 0.19, micro, hatchIdx: 5
        });
        parts.push({
          id: 'gearOut', mesh: this.gearOut,
          model: mat4FromTRS(x3, 0, 0, [0, 0, 1], r3),
          color: [0.64, 0.75, 0.82], metal: 0.87, rough: 0.23, micro, hatchIdx: 6
        });

        // Bearings on middle & input shafts (rollers ALWAYS visible whether dynamics is ON or OFF!)
        const bm = this.bearingMain;
        const bZ = 16 + ex * 0.55;
        const cageA = opts.bearingDynamicsOn ? 0.5 * (1 - bm.ballR / bm.pitchR) * r2 : 0;
        parts.push({
          id: 'bearingMain', mesh: bm.outerRing,
          model: mat4FromTRS(x2, 0, bZ, [0, 0, 1], 0),
          color: [0.66, 0.72, 0.80], metal: 0.90, rough: 0.18, micro, hatchIdx: 1
        });
        parts.push({
          id: 'bearingMainInner', mesh: bm.innerRing,
          model: mat4FromTRS(x2, 0, bZ, [0, 0, 1], r2),
          color: [0.76, 0.81, 0.88], metal: 0.92, rough: 0.16, micro, hatchIdx: 2
        });
        parts.push({
          id: 'bearingMainCage', mesh: bm.cage,
          model: mat4FromTRS(x2, 0, bZ, [0, 0, 1], cageA),
          color: [0.83, 0.65, 0.32], metal: 0.82, rough: 0.28, micro: 0, hatchIdx: 3
        });
        for (let i = 0; i < bm.numBalls; i++) {
          const oa = cageA + (i / bm.numBalls) * Math.PI * 2;
          parts.push({
            id: 'ball_' + i, mesh: bm.ball,
            model: mat4FromTRS(x2 + bm.pitchR * Math.cos(oa), bm.pitchR * Math.sin(oa), bZ, [0, 0, 1], -oa * 2.2),
            color: [0.90, 0.93, 0.98], metal: 0.96, rough: 0.08, micro: 0, hatchIdx: 2, skipSectionCap: true
          });
        }
      }

      // Flexible multi-layer copper cable harness + terminals
      if (opts.showCable) {
        const cab = this._getCableMeshes(
          opts.cableGravitySag ?? 10.0,
          opts.cableSway ?? 0.0,
          opts.cableHandleScale ?? 1.0
        );
        const cScale = focus === 'cable' ? 1.08 : 0.92;
        const cY = focus === 'cable' ? -10 : 0;
        const cZ = focus === 'cable' ? 8 : 0;
        const cModel = mat4FromTRS(0, cY, cZ, [0, 1, 0], 0, cScale, cScale, cScale);
        parts.push({
          id: 'cableCopper', mesh: cab.copper, model: cModel,
          color: [0.89, 0.51, 0.32], metal: 0.94, rough: 0.20, micro: 1, hatchIdx: 3, skipSectionCap: true
        });
        parts.push({
          id: 'cableShield', mesh: cab.shield, model: cModel,
          color: [0.72, 0.76, 0.82], metal: 0.85, rough: 0.32, micro: 2, hatchIdx: 4, skipSectionCap: true
        });
        parts.push({
          id: 'cableJacket', mesh: cab.jacket, model: cModel,
          color: [0.16, 0.56, 0.52], metal: 0.08, rough: 0.62, micro: 0, hatchIdx: 5, skipSectionCap: true
        });
        parts.push({
          id: 'cableTerminals', mesh: cab.terminals, model: cModel,
          color: [0.88, 0.72, 0.34], metal: 0.90, rough: 0.22, micro: 0, hatchIdx: 6, skipSectionCap: true
        });
      }

      // CNC 8-Axis Tool & Helical CAM Toolpath
      if (opts.showCncTool) {
        const u = opts.cncProgress ?? 0.5;
        const ang = u * Math.PI * 4;
        const tx = Math.cos(ang) * 32;
        const tz = Math.sin(ang) * 14;
        const ty = 26 + Math.sin(u * Math.PI * 2) * 4;
        const tilt = Math.sin(ang) * 0.24;
        const toolMat = mat4Multiply(
          mat4FromTRS(tx, ty, tz, [0, 0, 1], tilt),
          mat4FromTRS(0, 0, 0, [1, 0, 0], -Math.PI * 0.5)
        );
        parts.push({
          id: 'cncHolder', mesh: this.cncTool.holder, model: toolMat,
          color: [0.28, 0.32, 0.38], metal: 0.84, rough: 0.25, micro: 1, hatchIdx: 1, skipSectionCap: true
        });
        parts.push({
          id: 'cncCutter', mesh: this.cncTool.cutter, model: toolMat,
          color: [0.82, 0.62, 0.24], metal: 0.92, rough: 0.15, micro: 0, hatchIdx: 2, skipSectionCap: true
        });
      }

      // 2. Draw all PBR solid surfaces (clipped if sectionEnabled)
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.2, 1.2);
      gl.useProgram(this.surfProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uViewProj'), false, vp);
      gl.uniform3fv(gl.getUniformLocation(this.surfProg, 'uEyePos'), eye);
      gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uClipEnable'), clipOn ? 1 : 0);
      gl.uniform4fv(gl.getUniformLocation(this.surfProg, 'uClipPlane'), clipPlane);
      gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uHatchMode'), 0);

      for (const p of parts) {
        const isSelected = selId && (p.id === selId || p.id.startsWith(selId));
        const col = isSelected
          ? [Math.min(1, p.color[0] * 0.85 + 0.18), Math.min(1, p.color[1] * 0.9 + 0.22), Math.min(1, p.color[2] * 0.95 + 0.24)]
          : p.color;
        gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uModel'), false, p.model);
        gl.uniform3fv(gl.getUniformLocation(this.surfProg, 'uBaseColor'), col);
        gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uMetallic'), p.metal);
        gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uRoughness'), p.rough);
        gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uAlpha'), 1.0);
        gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uMicroTex'), p.micro || 0);

        gl.bindVertexArray(p.mesh.vao);
        gl.drawElements(gl.TRIANGLES, p.mesh.indexCount, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(null);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      // 3. Hardware Stencil Section Caps — ALL cut parts get section-hatched!
      //    If selId == null: ALL parts get SOLID hatch (hatchMode = 1).
      //    If selId != null: ONLY selId gets SOLID hatch (hatchMode = 1), ALL OTHER cut parts get DASHED hatch (hatchMode = 2)!
      if (clipOn) {
        this._drawStencilSectionCaps(vp, parts, clipPlane, selId);
      }

      // 4. Crisp CAD Feature Edges (solid on unclipped/active parts, dashed hint on non-selected cut parts if sketching)
      for (const p of parts) {
        if (!p.mesh.edgeVao) continue;
        const isSelected = !selId || p.id === selId || p.id.startsWith(selId);
        const edgeCol = isSelected && selId
          ? [0.33, 0.87, 0.76, 0.75]
          : [0.06, 0.09, 0.14, 0.58];
        this._drawLinesRaw(vp, p.model, p.mesh.edgeVao, p.mesh.edgeVertCount, edgeCol, clipOn, clipPlane, false);
      }

      // 5. Optional 3D Sketch profile & CNC toolpath overlay lines in 3D world space
      if (opts.showSketchOverlay) {
        this._draw3DSketchOverlay(vp, clipPlane[3], opts.sketchPhase ?? 1.0);
      }
      if (opts.showCncTool) {
        this._drawCncToolpathOverlay(vp, opts.cncProgress ?? 0.5);
      }
    }

    _drawStencilSectionCaps(vp, parts, clipPlane, selId) {
      const gl = this.gl;
      const [nx, ny, nz, offset] = clipPlane;
      // Build giant section plane quad slightly in front of clipPlane (+0.02)
      const up = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let ux = up[1] * nz - up[2] * ny;
      let uy = up[2] * nx - up[0] * nz;
      let uz = up[0] * ny - up[1] * nx;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      const vx = ny * uz - nz * uy;
      const vy = nz * ux - nx * uz;
      const vz = nx * uy - ny * ux;

      const span = 220;
      const ox = nx * (offset - 0.015), oy = ny * (offset - 0.015), oz = nz * (offset - 0.015);
      const q0 = [ox - ux * span - vx * span, oy - uy * span - vy * span, oz - uz * span - vz * span];
      const q1 = [ox + ux * span - vx * span, oy + uy * span - vy * span, oz + uz * span - vz * span];
      const q2 = [ox + ux * span + vx * span, oy + uy * span + vy * span, oz + uz * span + vz * span];
      const q3 = [ox - ux * span + vx * span, oy - uy * span + vy * span, oz - uz * span + vz * span];

      const capPos = new Float32Array([...q0, ...q1, ...q2, ...q0, ...q2, ...q3]);
      const capNorm = new Float32Array([nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz]);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.capPosBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, capPos);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.capNormBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, capNorm);

      const hatchAngles = [45, -45, 32, -32, 58, -58, 40];
      const hatchTints = [
        [0.33, 0.87, 0.76],
        [0.24, 0.72, 0.96],
        [0.45, 0.82, 0.95],
        [0.95, 0.72, 0.34],
        [0.36, 0.85, 0.65],
        [0.58, 0.68, 0.96],
        [0.33, 0.87, 0.76]
      ];

      gl.useProgram(this.surfProg);
      gl.enable(gl.STENCIL_TEST);

      for (const p of parts) {
        if (p.skipSectionCap) continue;
        // Pass 1: Signed stencil parity centered at 128
        gl.clearStencil(128);
        gl.clear(gl.STENCIL_BUFFER_BIT);
        gl.colorMask(false, false, false, false);
        gl.depthMask(false);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.stencilFunc(gl.ALWAYS, 128, 0xFF);
        gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.DECR_WRAP);
        gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.INCR_WRAP);

        gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uClipEnable'), 1);
        gl.uniform4fv(gl.getUniformLocation(this.surfProg, 'uClipPlane'), clipPlane);
        gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uHatchMode'), 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uModel'), false, p.model);

        gl.bindVertexArray(p.mesh.vao);
        gl.drawElements(gl.TRIANGLES, p.mesh.indexCount, gl.UNSIGNED_INT, 0);

        // Pass 2: Draw solid (hatchMode=1) if selected or no selection, else DASHED (hatchMode=2)!
        const isActiveSelf = !selId || p.id === selId || p.id.startsWith(selId);
        const hatchMode = isActiveSelf ? 1 : 2;

        gl.colorMask(true, true, true, true);
        gl.depthMask(true);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.stencilFunc(gl.NOTEQUAL, 128, 0xFF);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);

        const angRad = (hatchAngles[p.hatchIdx % hatchAngles.length] * Math.PI) / 180;
        const tint = hatchTints[p.hatchIdx % hatchTints.length];
        gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uClipEnable'), 0);
        gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uHatchMode'), hatchMode);
        gl.uniform2f(gl.getUniformLocation(this.surfProg, 'uHatchDir'), Math.cos(angRad), Math.sin(angRad));
        gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uHatchPeriod'), isActiveSelf ? 7.5 : 8.5);
        gl.uniform3fv(gl.getUniformLocation(this.surfProg, 'uHatchTint'), tint);
        gl.uniform3fv(gl.getUniformLocation(this.surfProg, 'uBaseColor'), p.color);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uModel'), false, mat4Identity());

        gl.bindVertexArray(this.capVao);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      gl.bindVertexArray(null);
      gl.depthFunc(gl.LESS);
      gl.disable(gl.STENCIL_TEST);
      gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uHatchMode'), 0);
    }

    _draw3DSketchOverlay(vp, zPlane, phase) {
      const z = zPlane + 0.25;
      // Datum plane frame (dashed cyan)
      const frame = [
        -68, -32, z,  68, -32, z,
         68, -32, z,  68,  34, z,
         68,  34, z, -68,  34, z,
        -68,  34, z, -68, -32, z
      ];
      this._uploadAndDrawDynamicLines(vp, frame, [0.22, 0.78, 0.96, 0.75], true);

      // Constrained 2D/3D sketch geometry drawn on the section plane
      const sketchSegs = [];
      const maxSegs = Math.floor(32 * Math.min(1, Math.max(0.1, phase)));
      const r = 18.5;
      for (let i = 0; i < maxSegs; i++) {
        const a0 = (i / 32) * Math.PI * 2;
        const a1 = ((i + 1) / 32) * Math.PI * 2;
        sketchSegs.push(Math.cos(a0) * r, Math.sin(a0) * r, z, Math.cos(a1) * r, Math.sin(a1) * r, z);
      }
      // Keyway slot profile on selected gear/shaft
      if (phase > 0.35) {
        sketchSegs.push(
          -4.2, 11.5, z, -4.2, 16.5, z,
          -4.2, 16.5, z,  4.2, 16.5, z,
           4.2, 16.5, z,  4.2, 11.5, z
        );
      }
      this._uploadAndDrawDynamicLines(vp, sketchSegs, [0.33, 0.95, 0.78, 1.0], false);
    }

    _drawCncToolpathOverlay(vp, progress) {
      const segs = [];
      const total = 140;
      const active = Math.max(4, Math.floor(total * progress));
      for (let i = 0; i < active; i++) {
        const u0 = i / total, u1 = (i + 1) / total;
        const a0 = u0 * Math.PI * 4, a1 = u1 * Math.PI * 4;
        segs.push(
          Math.cos(a0) * 32, 24 + Math.sin(u0 * Math.PI * 2) * 4, Math.sin(a0) * 14,
          Math.cos(a1) * 32, 24 + Math.sin(u1 * Math.PI * 2) * 4, Math.sin(a1) * 14
        );
      }
      this._uploadAndDrawDynamicLines(vp, segs, [0.33, 0.92, 0.76, 0.95], false);
    }

    _uploadAndDrawDynamicLines(vp, floats, rgba, dashed) {
      if (!floats || floats.length < 6) return;
      const gl = this.gl;
      const arr = new Float32Array(floats);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynLineBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr);
      this._drawLinesRaw(vp, mat4Identity(), this.dynLineVao, arr.length / 3, rgba, false, null, dashed);
    }

    _drawLinesRaw(vp, model, vao, vertCount, rgba, clipOn, clipPlane, dashed) {
      if (vertCount <= 0) return;
      const gl = this.gl;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uViewProj'), false, vp);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.lineProg, 'uModel'), false, model);
      gl.uniform4fv(gl.getUniformLocation(this.lineProg, 'uColor'), rgba);
      gl.uniform1f(gl.getUniformLocation(this.lineProg, 'uDepthBias'), -0.0004);
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uClipEnable'), clipOn ? 1 : 0);
      if (clipPlane) {
        gl.uniform4fv(gl.getUniformLocation(this.lineProg, 'uClipPlane'), clipPlane);
      }
      gl.uniform1i(gl.getUniformLocation(this.lineProg, 'uDashed'), dashed ? 1 : 0);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.LINES, 0, vertCount);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }
  }

  global.MekainismCadViewport = MekainismCadViewport;
})(window);
