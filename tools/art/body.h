// People and monsters: heads with expressions, hair, bodies, limbs and the cloth and metal they wear.
#pragma once
#include "kit.h"
typedef std::function<void(V3, Hit&)> Map;
#ifdef LVZ_MESH
#include "mesh.h"
#define TO_MODEL (MESH != nullptr)
#else
#define TO_MODEL false
#endif
typedef std::function<void(Surf&)> Paint;

/* ---------- materials ---------- */
inline Mat cloth(uint32_t c, F fz = .25f) { Mat m; m.col = hex(c); m.nz = .16f; m.nzs = .13f; m.fuzz = fz; m.spec = .05f; m.gloss = 10; m.edge = .5f; return m; }
inline Mat leather(uint32_t c) { Mat m; m.col = hex(c); m.nz = .26f; m.nzs = .22f; m.spec = .22f; m.gloss = 18; m.edge = .7f; return m; }
inline Mat metal(uint32_t c, F g = 40) { Mat m; m.col = hex(c); m.metal = .9f; m.spec = .7f; m.gloss = g; m.edge = .9f; m.nz = .10f; m.nzs = .2f; return m; }
inline Mat gold() { return metal(0xf0a828); } inline Mat steel() { return metal(0xb4bfcc); } inline Mat iron() { Mat m = metal(0x6e7480, 26); m.nz = .3f; m.metal = .75f; return m; }
inline Mat rust() { Mat m = metal(0x8a7566, 20); m.metal = .55f; m.nz = .5f; m.nzs = .3f; m.spec = .3f; return m; }
inline Mat wood(uint32_t c) { Mat m; m.col = hex(c); m.nz = .2f; m.spec = .10f; m.gloss = 14; m.edge = .7f; return m; }
inline Mat skinM(uint32_t c, F sss = 1) { Mat m; m.col = hex(c); m.sss = sss; m.spec = .14f; m.gloss = 13; m.nz = .05f; m.edge = .2f; return m; }
inline Mat hairM(uint32_t c) { Mat m; m.col = hex(c); m.spec = .16f; m.gloss = 12; m.nz = .3f; m.nzs = .16f; m.edge = .95f; m.cav = 1.1f; return m; }
inline Mat bone(uint32_t c = 0xe9dcb8) { Mat m; m.col = hex(c); m.nz = .22f; m.nzs = .2f; m.spec = .16f; m.gloss = 16; m.sss = .35f; m.edge = .5f; m.cav = 1.1f; return m; }
inline Mat glow(uint32_t c, F k = 1.25f) { Mat m; m.col = hex(c); m.emis = k; m.nz = 0; m.line = 1; return m; }
inline Mat gem(uint32_t c) { Mat m; m.col = hex(c); m.spec = 1.2f; m.gloss = 50; m.nz = 0; m.edge = 1.2f; m.sss = .2f; return m; }
inline Mat matte(uint32_t c) { Mat m; m.col = hex(c); m.nz = .12f; m.spec = .04f; return m; }

/* ---------- hair ---------- */
struct Curls { struct C { V3 c, a, t, b; F r, ph; }; std::vector<C> v; V3 o{0, 0, 0}; F R = 0; F arms = 3, tw = 7.5f, amp = .55f, k = 2.2f;
  void add(V3 c, V3 n, F r, Rng& g, F jit = .5f) { C q; q.c = c; q.r = r; q.a = norm(norm(n) + v3(g.r(-jit, jit), g.r(-jit, jit), g.r(-.2f, jit + .1f))); q.t = norm(cross(q.a, v3(.31f, 1, .22f))); q.b = cross(q.a, q.t); q.ph = g.r(0, 6.28f); v.push_back(q); }
  void done() { o = v3(0); if (v.empty()) return; for (auto& q : v) o += q.c; o = o * (1.f / v.size()); R = 0; for (auto& q : v) R = fmax2(R, len(q.c - o) + q.r); }
  F d(V3 q) const { if (v.empty()) return 1e9f; F B = len(q - o) - R; if (B > 5) return B; F d1 = 1e9f, d2 = 1e9f; int bi = 0; for (size_t i = 0; i < v.size(); i++) { F e = len(q - v[i].c) - v[i].r; if (e < d1) { d2 = d1; d1 = e; bi = (int)i; } else if (e < d2) d2 = e; } F b = smin(d1, d2, k); if (d1 < 2.5f) { const C& c = v[bi]; V3 u = (q - c.c) * (1 / c.r); F l = len(u) + 1e-5f, z = dot(u, c.a) / l, x = dot(u, c.t), y = dot(u, c.b), th = acosf(clampf(z, -1, 1)); F g = sinf(arms * atan2f(y, x) + th * tw + c.ph); b -= amp * (g * .7f + .3f) * sstep(2.9f, 1.9f, th) * sstep(0, 1.3f, d2 - d1); } return b; }
  // scatter over an ellipsoid shell, keep(q,n) decides where
  template <class K> void shell(V3 c, V3 r, int n, F r0, F r1, Rng& g, K keep, F out = 1) { for (int i = 0; i < n; i++) { F y = 1 - 2 * (i + .5f) / n, s = sqrtf(1 - y * y), a = i * 2.39996f; V3 m = {cosf(a) * s, y, sinf(a) * s}, p = c + m * r; if (!keep(p, m)) continue; add(p + m * g.r(-out, out * 1.6f) + v3(g.r(-1.6f, 1.6f), g.r(-1.6f, 1.6f), g.r(-1.6f, 1.6f)), m, g.r(r0, r1), g); } } };
// locks: tapering strands with grooves along them
struct Locks { std::vector<Tube> v; F amp = .62f, n = 5; void add(std::vector<V3> p, std::vector<F> r, int sub = 4) { v.push_back(Tube(p, r, sub)); } F d(V3 q, F k = 1.6f) const { F d1 = 1e9f, d2 = 1e9f; const Tube* b = nullptr; for (auto& t : v) { F e = t.d(q); if (e < d1) { d2 = d1; d1 = e; b = &t; } else if (e < d2) d2 = e; } F r = smin(d1, d2, k); if (d1 < 2 && b) { F m = 1e9f; size_t bi = 0; for (size_t i = 0; i + 1 < b->p.size(); i++) { F e = len(q - (b->p[i] + b->p[i + 1]) * .5f); if (e < m) { m = e; bi = i; } } V3 ax = norm(b->p[bi + 1] - b->p[bi]), u = norm(cross(ax, v3(.2f, .3f, 1))), w = cross(ax, u), e = q - b->p[bi]; r -= amp * sinf(atan2f(dot(e, w), dot(e, u)) * n) * sat(b->r[bi] / 3) * sstep(0, 1.6f, d2 - d1); } return r; } };

/* ---------- faces ---------- */
enum { SKIN, EAR, EYE, LID, BROW, TEETH, TONGUE, HAIR, X0 };          // X0 onwards belongs to the caller
enum { M_SMIRK, M_FLAT, M_FROWN, M_SMILE, M_GRIN, M_GRIT, M_SHOUT, M_ZOM, M_TUSK, M_NONE };
enum { N_STRONG, N_BUTTON, N_HOLE, N_HOOK, N_BROAD, N_SMALL, N_SNOUT, N_NONE };
enum { E_OPEN, E_SHUT, E_GLOW, E_ZOM, E_NONE, E_LASH };
struct Stitch { V2 a, b; int n; };
struct Face {
  F yaw = 33, tilt = -4; V3 C = {4, 38, 0}; uint32_t skin = 0xe0a070; F sss = 1; F zomb = 0; uint32_t rot = 0x5a4a5a;
  V3 cran = {34, 33, 34}, jaw = {27.5f, 23, 27}, chin = {12, 9, 11}, cheek = {10, 8, 10}; F jawY = -13, jawZ = 4, chinY = -29, chinZ = 15, ridge = 4.6f;
  int eye = E_OPEN; F ex = 13.6f, ey = -1.5f, ez = 26.5f; V3 er = {10.2f, 10.8f, 7.5f}; F kN = 1, kF = 1; uint32_t white = 0xf7f2ea, i1 = 0x5a3216, i2 = 0xc08a48; F ir = 6.1f, pr = 3.0f; V2 gN = {2.2f, -.6f}, gF = {-.6f, -.6f}; F lid = 3.1f, slope = .33f, lo = 7.4f; uint32_t lidC = 0; F lash = 1;
  uint32_t brow = 0x2e1a10; F bt = 1, by = 0, bs = 1, bl = 1; bool ears = true; V3 ear = {4.4f, 10.5f, 8}; F earY = -3;
  int nose = N_STRONG; F ns = 1; F nr = .35f; int mouth = M_SMIRK; V2 mo = {2, -21.5f}; F mw = 1; F stub = 0; uint32_t stubC = 0x7a5038; F blush = .28f; uint32_t blushC = 0xe0735a; F age = 0; F drop = 0; F freck = 0;
  std::vector<Stitch> st; std::vector<V2> warts; int expr = 0; F ringK = 0; uint32_t ringC = 0x5a3a5a;
};
inline Face mood(Face f, int e) { f.expr = e; if (!e) return f;
  if (e == 1) { f.by -= 1.6f; if (f.eye == E_OPEN) { f.lid += .8f; f.slope += .06f; } if (f.mouth == M_ZOM) f.drop += 7; else if (f.mouth == M_TUSK) f.drop += 5; else if (f.mouth != M_NONE) f.mouth = M_SHOUT; }
  if (e == 2) { if (f.eye == E_OPEN || f.eye == E_LASH) f.eye = E_SHUT; f.by += 1.5f; f.bs = -.6f; if (f.mouth == M_ZOM) f.drop += 3; else if (f.mouth != M_NONE && f.mouth != M_TUSK) f.mouth = M_GRIT; }
  if (e == 3 && (f.eye == E_OPEN || f.eye == E_LASH)) f.eye = E_SHUT; return f; }
struct Head { Face f; Rot Ry_, Tx_; Tube bl, br; V3 eN, eF; std::vector<V3> ut, lt; bool open; V2 ms; F mtop;
  Head(const Face& g) : f(g), Ry_(-rad(TO_MODEL ? 0 : g.yaw)), Tx_(rad(TO_MODEL ? 0 : g.tilt)) {
    F s = f.bs, y = f.by + 8.5f + (1 - s) * 2.2f, l = f.bl; auto B = [&](F k) { return Tube({v3(k * 4.2f, y - (s - 1) * 1.2f, 34.5f), v3(k * 12 * l, y + 4.7f - (1 - s) * 1.8f, 34), v3(k * 19 * l, y + 6.1f - (1 - s) * 3.4f, 29.5f), v3(k * 26 * l, y + 2.5f - (1 - s) * 4.4f, 21)}, {2.6f * f.bt, 3.5f * f.bt, 3.0f * f.bt, 1.2f * f.bt}); }; bl = B(-1); br = B(1);
    eN = v3(-f.ex, f.ey, f.ez); eF = v3(f.ex, f.ey, f.ez); open = f.mouth == M_GRIN || f.mouth == M_SHOUT || f.mouth == M_GRIT || f.mouth == M_ZOM || f.mouth == M_TUSK;
    ms = f.mouth == M_GRIN ? v2(13 * f.mw, 9.5f) : f.mouth == M_SHOUT ? v2(9.5f * f.mw, 8.6f) : f.mouth == M_GRIT ? v2(13 * f.mw, 5.4f) : f.mouth == M_ZOM ? v2(14.5f * f.mw, 7 + f.drop * .5f) : v2(17 * f.mw, 5.5f + f.drop * .5f); mtop = f.mouth == M_GRIN ? 2.4f : f.mouth == M_SHOUT ? 7.2f : 9;
  }
  V3 loc(V3 p) const { return Tx_.x(Ry_.y(p - f.C)); }
  F mouth2(V2 u) const { V2 m = {u.x - f.mo.x, u.y - f.mo.y + (f.mouth == M_ZOM || f.mouth == M_TUSK ? f.drop * .5f : 0)}; if (f.mouth == M_GRIT) return rbox2(v2(m.x, m.y - .010f * m.x * m.x), ms, 3.4f); F d = ell2(m, ms); if (f.mouth == M_GRIN) d = smax(d, m.y - mtop - .012f * m.x * m.x, 1.6f); return d; }
  F skull(V3 q) const { V3 a = v3(fabsf(q.x), q.y, q.z); F d = ell(q - v3(0, 6, -4), f.cran); d = smin(d, ell(q - v3(0, f.jawY - f.drop * .5f, f.jawZ), f.jaw), 14); d = smin(d, ell(q - v3(0, f.chinY - f.drop, f.chinZ), f.chin), 13); d = smin(d, ell(a - v3(f.jaw.x * .58f, -13, 19), f.cheek), 9); if (f.ridge > 0) d = smin(d, cap(a, v3(3, 8.5f, 29), v3(f.ex + 5.4f, 9.5f, 24), f.ridge), 7);
    if (f.eye != E_NONE) { F k = f.eye == E_GLOW ? 3.2f : f.zomb > 0 ? 1.8f : .2f; d = smax(d, -ell(a - v3(f.ex, f.ey, f.ez + 3.5f), v3(f.er.x * fmax2(f.kN, f.kF) + k, f.er.y * fmax2(f.kN, f.kF) - .4f + k, 7 + k)), 5); }
    F s = f.ns; if (f.nose == N_STRONG) { F n = rcone(q, v3(0, 5, 31), v3(0, -8.5f * s, 38.5f), 3.2f, 5.2f * s); n = smin(n, sph(a - v3(4.8f * s, -9.6f * s, 34.2f), 3.7f * s), 3); d = smin(d, n, 4.5f); }
    else if (f.nose == N_BUTTON) { F n = ell(q - v3(0, -8, 35), v3(5.4f, 4.8f, 5) * s); n = smin(n, sph(a - v3(4.2f, -9, 33), 2.8f * s), 2.5f); d = smin(d, n, 3); }
    else if (f.nose == N_SMALL) { F n = rcone(q, v3(0, 3, 30.5f), v3(0, -8, 35), 1.8f, 3.1f * s); d = smin(d, n, 4); }
    else if (f.nose == N_BROAD) { F n = rcone(q, v3(0, 6, 31), v3(0, -8, 38), 4, 6.4f * s); n = smin(n, sph(a - v3(6.8f * s, -9.8f, 34), 4.8f * s), 3.5f); d = smin(d, n, 4.5f); }
    else if (f.nose == N_HOOK) { F n = rcone(q, v3(0, 7, 30), v3(0, 1, 40), 3.6f, 4.6f); n = smin(n, rcone(q, v3(0, 1, 40), v3(0, -13, 45), 4.6f, 2.8f), 3); n = smin(n, sph(a - v3(4.4f, -6, 35), 3.4f), 3); d = smin(d, n, 4); }
    else if (f.nose == N_SNOUT) { F n = ell(q - v3(0, -8, 35), v3(10, 7.5f, 7) * s); d = smin(d, n, 5); d = smax(d, -ell(a - v3(4.2f, -8, 42), v3(2, 2.8f, 4)), 1.2f); }
    else if (f.nose == N_HOLE) { d = smin(d, cap(q, v3(0, 5, 31), v3(0, -2, 34), 3), 5); d = smax(d, -ell(rz(a - v3(2.9f, -8.5f, 33), rad(-14)), v3(2.1f, 5, 7)), 1.2f); }
    if (open) { F c = ext(mouth2(v2(q.x, q.y)), q.z - 30, 13, 1); d = smax(d, -c, 1.5f); }
    return d; }
  F lipLine(V3 q) const { F x = q.x - f.mo.x, y = q.y - f.mo.y, w = 10 * f.mw, m; if (f.mouth == M_SMIRK) m = y - .018f * x * x - .10f * x; else if (f.mouth == M_FLAT) m = y - .03f * x; else if (f.mouth == M_FROWN) m = y + .022f * x * x - 1.5f; else m = y - .026f * x * x + 1.5f; F ex = fmax2(fabsf(x) - w, 0); return sqrtf(m * m + ex * ex); }
  void map(V3 q, Hit& h) const {
    V3 a = v3(fabsf(q.x), q.y, q.z); F sk = skull(q); if (!open && f.mouth != M_NONE && q.z > 8) sk += .9f * sstep(1.9f, 0, lipLine(q)); h.add(sk, SKIN);
    if (f.ears) { V3 e = ry(a - v3(f.cran.x - .5f, f.earY, -3), rad(-24)); F d = ell(e, f.ear); d = smax(d, -ell(e - v3(3.4f, 1, 1.5f), v3(f.ear.x * .7f, f.ear.y * .69f, f.ear.z * .62f)), 1.6f); h.add(d, EAR); }
    if (f.eye != E_NONE) { bool n = q.x < 0; F k = n ? f.kN : f.kF; V3 c = v3(f.ex, f.ey, f.ez), r = f.er * k; V3 e = a - c; if (f.eye != E_SHUT) h.add(ell(e, r), EYE); if (f.eye == E_SHUT) { F d = ell(e, r + v3(.9f)); d += .8f * sstep(1.5f, 0, fabsf(e.y - (f.expr == 2 ? -.5f - .10f * fabsf(e.x) * (e.x > 0 ? 1.6f : .4f) : -3.6f + .035f * e.x * e.x))); h.add(d, LID); } else if (f.eye == E_OPEN || f.eye == E_LASH || (f.eye == E_ZOM && f.lid < 8)) { F s2 = ell(e, r + v3(1.5f)); F top = -(e.y - (f.lid + e.x * f.slope)); F lo = e.y + f.lo * k - e.x * .06f; h.add(smax(s2, fmin2(top, lo), .8f), LID); } }
    if (f.bt > 0) { F d = fmin2(bl.d(q), br.d(q)); d -= .32f * sinf(q.x * 2.1f + q.y * 1.2f); h.add(d, BROW); }
    if (open) teeth(q, h);
  }
  void teeth(V3 q, Hit& h) const {
    F m = mouth2(v2(q.x, q.y)); if (m > 6 || q.z < 8) { return; } F face = fmin2(ell(q - v3(0, f.jawY - f.drop * .5f, f.jawZ), f.jaw), ell(q - v3(0, -10, 4), v3(27, 26, 27.5f))); F x = q.x - f.mo.x, y = q.y - f.mo.y;
    auto row = [&](F yy, F hh, F w, F dep) { F u = fabsf(fractf(x / w + .5f) - .5f) * w; F d = smax(fabsf(face + dep) - 1.5f, fabsf(yy) - hh, 1.4f); d = smax(d, -(u - .22f) * .7f, .7f) ; return smax(d, m - 1.2f, .8f); };
    if (f.mouth == M_GRIN) h.add(row(y - mtop + 2.6f - .012f * x * x, 3.2f, 4.6f, 3), TEETH); else if (f.mouth == M_SHOUT) { h.add(row(y - 5.6f, 2.6f, 4.4f, 3), TEETH); } else if (f.mouth == M_GRIT) { F yy = y - .010f * x * x; h.add(fmin2(row(yy - 2.6f, 2.5f, 4.6f, 2.2f), row(yy + 2.7f, 2.4f, 4.4f, 2.4f)), TEETH); }
    else if (f.mouth == M_ZOM) { F d = 1e9f; for (int i = 0; i < 6; i++) { if (i == 3) continue; F tx = -11.5f + i * 4.7f, l = 4.2f + 2.2f * hsh(i, 3, 1); V3 b = v3(f.mo.x + tx, f.mo.y + ms.y - 1.2f - fabsf(tx) * .16f - f.drop * .5f, 28.2f - .030f * tx * tx); d = fmin2(d, rcone(q, b, b + v3(hsh(i, 9, 2) * 2 - 1, -l, .6f), 2.1f, .9f)); } for (int i = 0; i < 5; i++) { if (i == 1) continue; F tx = -9.5f + i * 5, l = 3.4f + 2.4f * hsh(i, 5, 7); V3 b = v3(f.mo.x + tx, f.mo.y - ms.y + 1.4f + fabsf(tx) * .16f - f.drop * .5f, 27.6f - .030f * tx * tx); d = fmin2(d, rcone(q, b, b + v3(hsh(i, 2, 4) * 2 - 1, l, .8f), 2.0f, .8f)); } h.add(d, TEETH); }
    else if (f.mouth == M_TUSK) { F d = 1e9f; for (int i = 0; i < 6; i++) { F tx = -10 + i * 4; V3 b = v3(f.mo.x + tx, f.mo.y + ms.y - 1.4f - f.drop * .5f, 28.5f - .02f * tx * tx); d = fmin2(d, rcone(q, b, b + v3(0, -3.6f, .4f), 1.9f, .9f)); } h.add(d, TEETH); }
    if (f.mouth == M_GRIN || f.mouth == M_SHOUT || f.mouth == M_ZOM) h.add(smax(ell(q - v3(f.mo.x + 1, f.mo.y - ms.y + .6f - f.drop * .4f, 22), v3(ms.x * .62f, 4.2f, 9)), m, .8f), TONGUE);
    if (f.mouth == M_TUSK) { F d = 1e9f; for (int s = -1; s < 2; s += 2) { V3 b = v3(f.mo.x + s * 12.2f * f.mw, f.mo.y - 5.5f - f.drop * .8f, 27.5f); d = fmin2(d, rcone(q, b, b + v3(s * 1.4f, 7, 3.4f), 3.4f, 2.7f)); d = fmin2(d, rcone(q, b + v3(s * 1.4f, 7, 3.4f), b + v3(s * 1.0f, 14.5f, 3.6f), 2.7f, .7f)); } h.add(d, TEETH); }
  }
  void mats(std::vector<Mat>& m) const {
    if ((int)m.size() < X0) m.resize(X0); Face g = f; const Head* H = this; m[SKIN] = skinM(f.skin, f.sss); m[EAR] = m[SKIN]; m[EAR].col = m[EAR].col * .88f; m[LID] = m[SKIN]; m[LID].col = f.lidC ? hex(f.lidC) : m[SKIN].col * .80f; m[LID].sss *= .8f; m[LID].nz = .03f; m[SKIN].nz = f.zomb > 0 ? .3f : .05f; m[SKIN].nzs = .11f; m[BROW] = hairM(f.brow); m[BROW].nzs = .6f; m[BROW].edge = .4f; m[TEETH] = bone(f.mouth == M_ZOM || f.mouth == M_TUSK ? 0xe6d69a : 0xfbf6e8); m[TEETH].spec = .5f; m[TEETH].gloss = 40; if (f.mouth == M_GRIN || f.mouth == M_SHOUT || f.mouth == M_GRIT) m[TEETH].nz = .03f; m[TONGUE] = skinM(f.zomb > 0 ? 0x7a3a5a : 0xd05a5a); m[TONGUE].spec = .5f;
    m[LID].paint = [g, H](Surf& s) { V3 q = H->loc(s.p); V3 e = v3(fabsf(q.x), q.y, q.z) - v3(g.ex, g.ey, g.ez); s.ink = true; if (g.eye == E_SHUT) { F y = g.expr == 2 ? -.5f - .10f * fabsf(e.x) * (e.x > 0 ? 1.6f : .4f) : -3.6f + .035f * e.x * e.x; s.inkA = sstep(1.5f, .8f, fabsf(e.y - y)) * sstep(g.er.x * 1.05f, g.er.x * .92f, fabsf(e.x)); } else { F top = e.y - (g.lid + e.x * g.slope); if (e.y > -3) s.inkA = sstep(1.2f + 1.5f * g.lash, .3f + 1.4f * g.lash, top); } if (g.zomb > 0) s.col = mix(s.col, hex(g.rot), .35f); };
    m[EYE].col = hex(f.white); m[EYE].spec = .55f; m[EYE].gloss = 60; m[EYE].nz = 0; m[EYE].edge = 0; m[EYE].cav = .5f;
    m[EYE].paint = [g, H](Surf& s) { V3 q = H->loc(s.p); bool n = q.x < 0; F k = n ? g.kN : g.kF; V3 c0 = v3(n ? -g.ex : g.ex, g.ey, g.ez), e = q - c0; V2 o = n ? g.gN : g.gF; V2 c = {e.x - o.x, e.y - o.y}; F r = len(c), ir = g.ir * (g.eye == E_ZOM ? 1.f : k);
      if (g.eye == E_ZOM) { F v = fbm(v3(e.x * .5f, e.y * .5f, 3), 3); F rr = len(v2(e.x, e.y)) / (g.er.x * k); s.col = mix(s.col, hex(0xd8743a), sstep(.42f, .60f, v) * sstep(.45f, 1, rr) * .8f); s.col = mix(s.col, hex(0xb8a040), sstep(.6f, 1.05f, rr) * .5f); }
      if (g.eye == E_GLOW) { V3 gc = hex(g.i2); F i = sstep(ir + .5f, ir - .5f, r); s.col = mix(s.col, gc * .55f, sstep(ir * 2.0f, ir * .8f, r) * .8f); s.col = mix(s.col, gc, i); s.col = mix(s.col, v3(1.25f, 1.2f, 1.0f), sstep(ir * .62f, ir * .2f, r)); s.emis = fmax2(s.emis, sstep(ir * 2.0f, ir * .7f, r)); return; }
      V3 k3 = mix(hex(g.i1), hex(g.i2), sat(.55f - c.y / ir * .62f + (.5f + .5f * sinf(atan2f(c.y, c.x) * 22)) * .10f)); k3 = mix(k3, hex(g.i1) * .3f, sstep(ir * .74f, ir * .98f, r)); s.col = mix(s.col, k3, sstep(ir + .25f, ir - .25f, r)); F pr = g.pr; s.col = mix(s.col, hex(0x0a0608), sstep(pr + .25f, pr - .2f, r)); F hl = sstep(1.9f, 1.5f, len(c - v2(-1.9f, 2.7f))), h2 = sstep(1.0f, .65f, len(c - v2(2.2f, -2.4f))); s.col = mix(s.col, v3(1.2f), hl); s.col = mix(s.col, v3(.9f), h2 * .8f); s.emis = fmax2(s.emis, hl * .96f); };
    m[SKIN].paint = [g, H](Surf& s) { V3 q = H->loc(s.p); F fr = sstep(-2, 9, q.z); s.ink = true; F mo = H->open ? H->mouth2(v2(q.x, q.y)) : 9; 
      if (H->open && mo < -.35f && q.z > 4) { F dp = sstep(-.3f, -2.4f, mo); s.col = mix(hex(g.zomb > 0 ? 0x6a2440 : 0x8a2c30), hex(0x240812), dp); s.spec = .2f; s.sss = 0; s.inkA = 0; return; }
      if (g.stub > 0) { F st = sstep(-9, -19, q.y - fabsf(q.x) * .32f) * sstep(-2, 8, q.z + 10); F lz = sstep(6.5f, 3.5f, len(v2((q.x - 2) * .55f, q.y - g.mo.y))); st *= 1 - .8f * lz * sstep(0, -3, q.y - g.mo.y - 1); s.col = mix(s.col, hex(g.stubC), st * (.42f + .32f * noise(q * 1.7f)) * g.stub); }
      if (g.blush > 0) { F ck = sstep(11, 2, len(v2((fabsf(q.x) - 20) * .9f, (q.y + 11) * 1.25f))); s.col = mix(s.col, hex(g.blushC), ck * g.blush * fr); }
      if (g.nr > 0 && g.nose != N_HOLE && g.nose != N_NONE) { F ns = sstep(9, 2, len(q - v3(0, -9, 40))); s.col = mix(s.col, hex(g.blushC), ns * g.nr); }
      if (g.freck > 0) { V2 u = {q.x, q.y + 9}; F w = sstep(8, 3, fabsf(u.y)) * fr; Cell c = cells(v3(q.x * .36f, q.y * .36f, 2.5f)); s.col = mix(s.col, hex(0xa8562a), w * g.freck * sstep(.30f, .18f, c.d1) * (c.id > .35f)); }
      if (g.zomb > 0) { F n = fbm(q * .075f + v3(3), 4), n2 = fbm(q * .22f + v3(9), 3); s.col = mix(s.col, hex(g.rot), sstep(.47f, .66f, n) * .62f * g.zomb); s.col = mix(s.col, satur(s.col, 1.3f) * 1.18f, sstep(.52f, .7f, n2) * .5f); }
      F rk = g.eye == E_GLOW ? .75f : g.eye == E_ZOM ? .6f : g.ringK; if (rk > 0 && fr > 0) { V3 e = v3(fabsf(q.x), q.y, q.z) - v3(g.ex, g.ey, g.ez); F k = q.x < 0 ? g.kN : g.kF; F r = len(v2(e.x / (g.er.x * k), e.y / (g.er.y * k))); s.col = mix(s.col, hex(g.ringC) * .7f, sstep(1.75f, 1.0f, r) * rk * fr); if (g.eye == E_GLOW) { V3 gc = hex(g.i2); s.col += gc * (.55f * sstep(1.7f, .95f, r) * fr); } }
      F ink = 0; if (g.age > 0 && fr > 0) { V3 e = v3(fabsf(q.x), q.y, q.z) - v3(g.ex, g.ey, g.ez); for (int i = 0; i < 2; i++) { F y = -11.5f - i * 3 + .045f * (e.x - 1) * (e.x - 1); ink = fmax2(ink, g.age * .55f * sstep(.8f, .3f, fabsf(e.y - y)) * sstep(8.5f, 6, fabsf(e.x))); } for (int i = 0; i < 3; i++) ink = fmax2(ink, g.age * .5f * sstep(.8f, .3f, fabsf(q.y - 21 - i * 4.6f - 1.2f * sinf(q.x * .16f + i))) * sstep(18, 12, fabsf(q.x))); F nl = fabsf(fabsf(q.x) - 10.5f - (-11 - q.y) * .38f); ink = fmax2(ink, g.age * .6f * sstep(.9f, .3f, nl) * sstep(-9, -12, q.y) * sstep(-24, -20, q.y)); }
      if (!H->open && g.mouth != M_NONE && q.z > 8) { F w = fabsf(q.x - g.mo.x) / g.mw; ink = fmax2(ink, sstep(1.25f - .05f * w, .75f - .05f * w, H->lipLine(q))); if (g.mouth == M_SMIRK) ink = fmax2(ink, .7f * sstep(1.7f, .8f, len(v2(q.x - g.mo.x - 12.2f, (q.y - g.mo.y - 4.9f) * .7f)))); }
      if (fr > 0) for (auto& t : g.st) { V2 p = {q.x, q.y}, d = t.b - t.a; F l = len(d); V2 u = d * (1 / l), n = {-u.y, u.x}; F x = dot(p - t.a, u), y = dot(p - t.a, n); if (x < -2 || x > l + 2 || fabsf(y) > 5) continue; ink = fmax2(ink, .85f * sstep(.95f, .45f, fabsf(y)) * sstep(-1.5f, .5f, x) * sstep(l + 1.5f, l - .5f, x)); F w = l / t.n, fx = fabsf(fractf(x / w) - .5f) * w; ink = fmax2(ink, .85f * sstep(.75f, .35f, fx) * sstep(3.5f, 2.9f, fabsf(y)) * (x > 0 && x < l)); s.col = mix(s.col, hex(0x9a4a5a), .35f * sstep(4, 1, fabsf(y))); }
      s.inkA = ink; };
  } };
/* renders a head in several moods. hat(q, hit) adds shapes in head space; mats beyond X0 are the caller's */
typedef std::function<void(V3, Hit&)> Extra;
struct Shot { F res = 3; int ss = 2; bool draft = false; std::string only; bool want(const std::string& n) const { return only.empty() || n.compare(0, only.size(), only) == 0; } };
extern Shot SHOT;
inline void bakeHead(Out& o, const std::string& name, const Face& f, std::vector<Mat> mats, Extra hat = nullptr, Frame fr = {-62, -20, 74, 112}, const char* moods = "0123", const Light& L = Light()) {
#ifdef LVZ_MESH
  if (MESH) { if (!SHOT.want(name)) return; std::vector<MapF> mp; std::vector<std::vector<Mat>> ms; for (int e = 0; e < 4; e++) { auto H = std::make_shared<Head>(mood(f, e)); std::vector<Mat> m = mats; if ((int)m.size() < X0) m.resize(X0); Mat hair = m[HAIR]; H->mats(m); m[HAIR] = hair; for (size_t i = X0; i < mats.size(); i++) m[i] = mats[i]; mp.push_back([H, &hat](V3 p, Hit& h) { V3 q = H->loc(p); H->map(q, h); if (hat) hat(q, h); }); ms.push_back(m); MESH->hold.push_back(H); } Frame g = fr; g.x0 = std::min(fr.x0, -64.f) - 40; g.x1 = std::max(fr.x1, 72.f) + 20; g.y0 -= 12; g.y1 += 10; g.z0 = -124; g.z1 = 74; MESH->head(name + "/head", mp, ms, g, v3(-f.C.x, 0, 2)); return; }
#endif

  if (!SHOT.want(name)) return; if (SHOT.draft) moods = "0"; for (const char* c = moods; *c; c++) { Head H(mood(f, *c - '0')); std::vector<Mat> m = mats; if ((int)m.size() < X0) m.resize(X0); Mat hair = m[HAIR]; H.mats(m); m[HAIR] = hair; for (size_t i = X0; i < mats.size(); i++) m[i] = mats[i]; Map mp = [&](V3 p, Hit& h) { V3 q = H.loc(p); H.map(q, h); if (hat) hat(q, h); }; fr.res = SHOT.res; fr.ss = SHOT.ss; o.put(name + "/head" + (*c == '0' ? "" : *c == '1' ? ".s" : *c == '2' ? ".h" : ".b"), render(mp, m, fr, L)); } }
inline void bake(Out& o, const std::string& name, const Map& mp, const std::vector<Mat>& m, Frame fr, const Light& L = Light()) {
#ifdef LVZ_MESH
  if (MESH) { if (SHOT.want(name)) MESH->piece(name, mp, m, fr); return; }
#endif
 if (!SHOT.want(name)) return; fr.res = SHOT.res; fr.ss = SHOT.ss; o.put(name, render(mp, m, fr, L)); }

/* ---------- cloth and armour helpers. a = angle round the body, 0 at the front ---------- */
struct Bod { F w = 1, dz = .74f, belly = 0; F yaw = 28;
  V3 loc(V3 p) const { return TO_MODEL ? p : ry(p, -rad(yaw)); }
  F d(V3 q, F o = 0) const { V3 r = {1 / w, 1, 1 / w}; V3 s = q * r; F a = ell(s - v3(0, 67, 0), v3(21 + o, 13.5f + o, 14 + o)); F b = ell(s - v3(0, 48, belly * .5f), v3(17.5f + belly + o, 15 + o, 13 + belly * .8f + o)); F c = ell(s - v3(0, 37, 0), v3(18.5f + belly * .4f + o, 9 + o, 13.5f + o)); F e = smin(smin(a, b, 9), c, 8); e = smin(e, cap(s, v3(0, 72, 0), v3(0, 80, 1), 8 + o), 6); return e * .92f; } };
inline F ang(V3 q, F f = .74f) { return atan2f(q.x, q.z / f); }
inline F skirtD(V3 q, F y0, F y1, F r0, F r1, F f = .76f, F pl = 11, F amp = .9f, F rag = 0) { V3 s = {q.x, q.y, q.z / f}; F a = atan2f(s.x, s.z), t = sat((y0 - q.y) / (y0 - y1)); F R = mix(r0, r1, t) + amp * t * sinf(a * pl); F hem = y1; if (rag > 0) hem += rag * (noise(v3(a * 3.2f, 3, 1)) * 1.5f - .35f + .6f * fabsf(fractf(a * 2.2f) - .5f)); F d = (sqrtf(s.x * s.x + s.z * s.z) - R) * .78f; d = smax(d, q.y - y0, 1.5f); return smax(d, hem - q.y, 1.2f); }
inline F bandD(F base, F y, F yc, F hh, F t = 1.5f) { return smax(base - t, fabsf(y - yc) - hh, 1.4f); }
inline F lames(V3 q, F rowH, F y0) { F fy = fractf((y0 - q.y) / rowH); return -1.5f * fy * sstep(1, .92f, fy) + .5f; }        // overlapping rows
inline Paint fabric(uint32_t c, F k = .10f) { V3 b = hex(c); return [b, k](Surf& s) { F w = sinf(s.p.x * 2.6f) * sinf(s.p.y * 2.6f); s.col *= 1 + w * k; }; }
/* the usual fist: fingers curl towards the viewer, wrist at 0,0 pointing down */
inline F fist(V3 p, F r) { V3 q = p * (1 / r); F d = box(q - v3(0, -.55f, 0), v3(.78f, .72f, .68f), .5f); for (int i = 0; i < 4; i++) { F y = -.08f - i * .33f; d = smin(d, cap(q, v3(-.42f, y, .62f), v3(.62f, y - .03f, .58f), .235f), .10f); } d = smin(d, cap(q, v3(.55f, -.02f, .30f), v3(.86f, -.62f, .58f), .25f), .16f); return d * r; }
inline F mitt(V3 p, F r) { V3 q = p * (1 / r); F d = box(q - v3(0, -.55f, 0), v3(.86f, .8f, .74f), .6f); d = smin(d, cap(q, v3(.5f, -.05f, .30f), v3(.92f, -.62f, .5f), .30f), .2f); d += .05f * sinf(q.y * 9.2f) * sstep(.2f, .6f, q.z); return d * r; }
