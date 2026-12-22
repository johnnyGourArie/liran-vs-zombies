// Sculpting kit: signed-distance shapes, a small renderer that lights, inks and bakes them into sprites.
// Space: x right, y up, z towards the viewer. One unit is one puppet pixel. Feet at y 0.
#pragma once
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <vector>
#include <string>
#include <functional>
#include <algorithm>
#include <map>
#include <memory>
typedef float F;
static const F PI = 3.14159265358979f;
struct V2 { F x, y; };
struct V3 { F x, y, z; };
inline V2 v2(F x, F y) { return {x, y}; }
inline V3 v3(F x, F y, F z) { return {x, y, z}; }
inline V3 v3(F a) { return {a, a, a}; }
inline V2 operator+(V2 a, V2 b) { return {a.x + b.x, a.y + b.y}; } inline V2 operator-(V2 a, V2 b) { return {a.x - b.x, a.y - b.y}; } inline V2 operator*(V2 a, F s) { return {a.x * s, a.y * s}; }
inline F dot(V2 a, V2 b) { return a.x * b.x + a.y * b.y; } inline F len(V2 a) { return sqrtf(dot(a, a)); }
inline V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } inline V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; } inline V3 operator-(V3 a) { return {-a.x, -a.y, -a.z}; }
inline V3 operator*(V3 a, F s) { return {a.x * s, a.y * s, a.z * s}; } inline V3 operator*(F s, V3 a) { return a * s; } inline V3 operator*(V3 a, V3 b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; } inline V3 operator/(V3 a, V3 b) { return {a.x / b.x, a.y / b.y, a.z / b.z}; }
inline V3& operator+=(V3& a, V3 b) { a = a + b; return a; } inline V3& operator*=(V3& a, F s) { a = a * s; return a; } inline V3& operator*=(V3& a, V3 s) { a = a * s; return a; }
inline F dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; } inline F len(V3 a) { return sqrtf(dot(a, a)); } inline V3 norm(V3 a) { return a * (1.f / (len(a) + 1e-9f)); }
inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline F clampf(F v, F a, F b) { return v < a ? a : v > b ? b : v; } inline F sat(F v) { return clampf(v, 0, 1); }
inline F mix(F a, F b, F t) { return a + (b - a) * t; } inline V3 mix(V3 a, V3 b, F t) { return a + (b - a) * t; } inline V3 mix(V3 a, V3 b, V3 t) { return a + (b - a) * t; }
inline F sstep(F a, F b, F x) { F t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
inline V3 vabs(V3 a) { return {fabsf(a.x), fabsf(a.y), fabsf(a.z)}; } inline V3 vmax(V3 a, F b) { return {std::max(a.x, b), std::max(a.y, b), std::max(a.z, b)}; }
inline F fmin2(F a, F b) { return a < b ? a : b; } inline F fmax2(F a, F b) { return a > b ? a : b; }
inline F fractf(F a) { return a - floorf(a); }
inline F rad(F d) { return d * PI / 180; }
// blends
inline F smin(F a, F b, F k) { F h = fmax2(k - fabsf(a - b), 0) / k; return fmin2(a, b) - h * h * k * .25f; }
inline F smax(F a, F b, F k) { return -smin(-a, -b, k); }
// turning
inline V3 rx(V3 p, F a) { F c = cosf(a), s = sinf(a); return {p.x, p.y * c - p.z * s, p.y * s + p.z * c}; }
inline V3 ry(V3 p, F a) { F c = cosf(a), s = sinf(a); return {p.x * c + p.z * s, p.y, -p.x * s + p.z * c}; }
inline V3 rz(V3 p, F a) { F c = cosf(a), s = sinf(a); return {p.x * c - p.y * s, p.x * s + p.y * c, p.z}; }
inline V2 rot2(V2 p, F a) { F c = cosf(a), s = sinf(a); return {p.x * c - p.y * s, p.x * s + p.y * c}; }
struct Rot { F c, s; Rot(F a) : c(cosf(a)), s(sinf(a)) {} V3 y(V3 p) const { return {p.x * c + p.z * s, p.y, -p.x * s + p.z * c}; } V3 x(V3 p) const { return {p.x, p.y * c - p.z * s, p.y * s + p.z * c}; } V3 z(V3 p) const { return {p.x * c - p.y * s, p.x * s + p.y * c, p.z}; } };
// a local frame: origin and three axes
struct Fr { V3 o, X, Y, Z; V3 to(V3 p) const { V3 d = p - o; return {dot(d, X), dot(d, Y), dot(d, Z)}; } V3 from(V3 q) const { return o + X * q.x + Y * q.y + Z * q.z; } };
inline Fr facing(V3 o, V3 n, V3 up = {0, 1, 0}) { Fr f; f.o = o; f.Z = norm(n); f.X = norm(cross(up, f.Z)); f.Y = cross(f.Z, f.X); return f; }
// solids
inline F sph(V3 p, F r) { return len(p) - r; }
inline F ell(V3 p, V3 r) { F k0 = len(p / r), k1 = len(p / (r * r)); return k1 < 1e-7f ? -fmin2(r.x, fmin2(r.y, r.z)) : k0 * (k0 - 1) / k1; }
inline F box(V3 p, V3 b, F r = 0) { V3 q = vabs(p) - b + v3(r); return len(vmax(q, 0)) + fmin2(fmax2(q.x, fmax2(q.y, q.z)), 0) - r; }
inline F cap(V3 p, V3 a, V3 b, F r) { V3 pa = p - a, ba = b - a; F h = sat(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - r; }
inline F rcone(V3 p, V3 a, V3 b, F r1, F r2) { V3 ba = b - a; F l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.f / l2; V3 pa = p - a; F y = dot(pa, ba), z = y - l2; V3 xv = pa * l2 - ba * y; F x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2; F k = (rr > 0 ? 1.f : rr < 0 ? -1.f : 0.f) * rr * rr * x2; if ((z > 0 ? 1 : -1) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - r2; if ((y > 0 ? 1 : -1) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - r1; return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - r1; }
inline F cyl(V3 p, F r, F h, F rd = 0) { V2 d = {sqrtf(p.x * p.x + p.z * p.z) - r + rd, fabsf(p.y) - h + rd}; return fmin2(fmax2(d.x, d.y), 0) + len(v2(fmax2(d.x, 0), fmax2(d.y, 0))) - rd; }
inline F cylz(V3 p, F r, F h, F rd = 0) { return cyl(v3(p.x, p.z, p.y), r, h, rd); }
inline F cylx(V3 p, F r, F h, F rd = 0) { return cyl(v3(p.y, p.x, p.z), r, h, rd); }
inline F ccone(V3 p, F h, F r1, F r2) { V2 q = {sqrtf(p.x * p.x + p.z * p.z), p.y}, k1 = {r2, h}, k2 = {r2 - r1, 2 * h}; V2 ca = {q.x - fmin2(q.x, q.y < 0 ? r1 : r2), fabsf(q.y) - h}; V2 cb = q - k1 + k2 * sat(dot(k1 - q, k2) / dot(k2, k2)); F s = (cb.x < 0 && ca.y < 0) ? -1.f : 1.f; return s * sqrtf(fmin2(dot(ca, ca), dot(cb, cb))); }
inline F torus(V3 p, F R, F r) { V2 q = {sqrtf(p.x * p.x + p.z * p.z) - R, p.y}; return len(q) - r; }
inline F torz(V3 p, F R, F r) { return torus(v3(p.x, p.z, p.y), R, r); }
inline F ext(F d, F z, F h, F r = 0) { V2 w = {d + r, fabsf(z) - h + r}; return fmin2(fmax2(w.x, w.y), 0) + len(v2(fmax2(w.x, 0), fmax2(w.y, 0))) - r; }
// flat outlines
inline F poly(V2 p, const V2* v, int n) { F d = dot(p - v[0], p - v[0]), s = 1; for (int i = 0, j = n - 1; i < n; j = i, i++) { V2 e = v[j] - v[i], w = p - v[i], b = w - e * sat(dot(w, e) / dot(e, e)); d = fmin2(d, dot(b, b)); bool c1 = p.y >= v[i].y, c2 = p.y < v[j].y, c3 = e.x * w.y > e.y * w.x; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrtf(d); }
inline F star(V2 p, F R, F k, int n = 5) { F a = atan2f(p.x, p.y), s = 2 * PI / n; a = fabsf(fractf(a / s + .5f) - .5f) * s; F r = len(p); V2 q = {r * sinf(a), r * cosf(a)}; V2 A = {0, R}, B = {R * k * sinf(PI / n), R * k * cosf(PI / n)}; V2 e = B - A, w = q - A, b = w - e * sat(dot(w, e) / dot(e, e)); F sg = e.x * w.y - e.y * w.x; return len(b) * (sg > 0 ? 1.f : -1.f); }
inline F seg(V2 p, V2 a, V2 b, F r) { V2 pa = p - a, ba = b - a; F h = sat(dot(pa, ba) / dot(ba, ba)); return len(pa - ba * h) - r; }
inline F rbox2(V2 p, V2 b, F r) { V2 q = {fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r}; return fmin2(fmax2(q.x, q.y), 0) + len(v2(fmax2(q.x, 0), fmax2(q.y, 0))) - r; }
inline F ell2(V2 p, V2 r) { F k0 = len(v2(p.x / r.x, p.y / r.y)), k1 = len(v2(p.x / (r.x * r.x), p.y / (r.y * r.y))); return k1 < 1e-7f ? -fmin2(r.x, r.y) : k0 * (k0 - 1) / k1; }
// a smooth curve through points as a chain of round cones, radius given per point
struct Tube { std::vector<V3> p; std::vector<F> r; V3 c; F R; Tube() {} Tube(std::vector<V3> q, std::vector<F> w, int sub = 5) { int n = (int)q.size(); for (int i = 0; i < n - 1; i++) { V3 a = q[i ? i - 1 : 0], b = q[i], d = q[i + 1], e = q[i + 2 < n ? i + 2 : n - 1]; for (int k = 0; k < sub; k++) { F t = (F)k / sub, t2 = t * t, t3 = t2 * t; p.push_back((b * 2 + (d - a) * t + (a * 2 - b * 5 + d * 4 - e) * t2 + (b * 3 - a - d * 3 + e) * t3) * .5f); r.push_back(mix(w[i], w[i + 1], t)); } } p.push_back(q[n - 1]); r.push_back(w[n - 1]); c = v3(0); for (V3 s : p) c += s; c = c * (1.f / p.size()); R = 0; for (size_t i = 0; i < p.size(); i++) R = fmax2(R, len(p[i] - c) + r[i]); }
  F d(V3 q, F* along = nullptr) const { F b = len(q - c) - R; if (b > 6 && !along) return b + 1; F m = 1e9f; for (size_t i = 0; i + 1 < p.size(); i++) { V3 pa = q - p[i], ba = p[i + 1] - p[i]; F h = sat(dot(pa, ba) / (dot(ba, ba) + 1e-6f)); F e = len(pa - ba * h) - mix(r[i], r[i + 1], h); if (e < m) { m = e; if (along) *along = (i + h) / (p.size() - 1); } } return m; } };
// noise
inline F hsh(int x, int y, int z) { uint32_t h = (uint32_t)x * 374761393u + (uint32_t)y * 668265263u + (uint32_t)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777215.f; }
inline F noise(V3 p) { F fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z); int x = (int)fx, y = (int)fy, z = (int)fz; F u = p.x - fx, v = p.y - fy, w = p.z - fz; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return mix(mix(mix(hsh(x, y, z), hsh(x + 1, y, z), u), mix(hsh(x, y + 1, z), hsh(x + 1, y + 1, z), u), v), mix(mix(hsh(x, y, z + 1), hsh(x + 1, y, z + 1), u), mix(hsh(x, y + 1, z + 1), hsh(x + 1, y + 1, z + 1), u), v), w); }
inline F fbm(V3 p, int o = 4) { F s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * noise(p); p = v3(p.y * 2.02f + 17.1f, p.z * 2.03f - 4.3f, p.x * 2.01f + 9.7f); a *= .5f; } return s; }
struct Cell { F d1, d2; F id; V3 c; }; // nearest and second nearest feature points
inline Cell cells(V3 p) { int X = (int)floorf(p.x), Y = (int)floorf(p.y), Z = (int)floorf(p.z); Cell o{9, 9, 0, {0, 0, 0}}; for (int k = -1; k < 2; k++) for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { int a = X + i, b = Y + j, c = Z + k; V3 q = v3(a + hsh(a, b, c), b + hsh(a + 71, b, c + 5), c + hsh(a, b + 37, c + 11)); F d = len(p - q); if (d < o.d1) { o.d2 = o.d1; o.d1 = d; o.id = hsh(a + 3, b + 7, c + 1); o.c = q; } else if (d < o.d2) o.d2 = d; } return o; }
struct Rng { uint32_t a; Rng(uint32_t s) : a(s * 2654435761u + 12345u) {} F operator()() { a += 0x6D2B79F5u; uint32_t t = a; t = (t ^ t >> 15) * (1 | t); t = (t + (t ^ t >> 7) * (61 | t)) ^ t; return ((t ^ t >> 14) & 0xffffff) / 16777216.f; } F r(F a, F b) { return a + (b - a) * (*this)(); } };
// colour: worked in linear light, written as sRGB
inline F lin(F c) { return c <= .04045f ? c / 12.92f : powf((c + .055f) / 1.055f, 2.4f); }
inline F srgb(F c) { return c <= .0031308f ? c * 12.92f : 1.055f * powf(c, 1 / 2.4f) - .055f; }
inline V3 hex(uint32_t h) { return {lin((h >> 16 & 255) / 255.f), lin((h >> 8 & 255) / 255.f), lin((h & 255) / 255.f)}; }
inline F lum(V3 c) { return c.x * .3f + c.y * .59f + c.z * .11f; }
inline V3 satur(V3 c, F k) { F l = lum(c); return mix(v3(l), c, k); }

struct Surf { V3 p, n, col; F spec, gloss, metal, sss, fuzz, emis; F ao, sh, edge, cav; bool ink = false; F inkA = 0; };
struct Mat {
  V3 col{.5f, .5f, .5f}; F spec = .12f, gloss = 24, metal = 0, sss = 0, fuzz = 0, emis = 0, nz = .16f, nzs = .16f, edge = .35f, cav = .7f; int line = 1; std::function<void(Surf&)> paint;
};
struct Hit { F d = 1e9f; int m = 0; inline void add(F x, int k) { if (x < d) { d = x; m = k; } } };

// the light every sprite shares, unless a scene asks for its own
struct Lamp { V3 p, c; F r; };
struct Light { std::vector<Lamp> lamps; V3 key{.50f, .72f, .62f}, keyC{1.10f, 1.02f, .88f}, shade{.44f, .37f, .60f}, fill{-.55f, -.25f, .6f}, fillC{.05f, .07f, .13f}, rim{-.75f, .45f, -.35f}, rimC{.55f, .62f, .85f}, env0{.20f, .15f, .15f}, env1{.62f, .68f, .82f}, env2{1.5f, 1.45f, 1.3f}; F amb = .34f, shSoft = 7, shLen = 60, rimK = .9f; };
struct Frame { F x0, y0, x1, y1, z0 = -90, z1 = 90; F res = 3; int ss = 3; F lw = 2.1f, iw = .85f; F aoR = 9; F step = .85f; bool outline = true; F groundY = -1e9f; F lineDz = 1.6f; V3 ink = {.0115f, .0052f, .0108f}; };
struct Img { int w = 0, h = 0; F ox = 0, oy = 0, res = 1; std::vector<uint8_t> px; };

inline V3 envc(V3 r, const Light& L) { F y = r.y * .92f + r.z * .18f; V3 c = mix(L.env0, L.env1, sstep(-.10f, .06f, y)); c = mix(c, L.env2, sstep(.30f, .62f, y)); c = mix(c, L.env1 * .8f, sstep(.80f, .97f, y)); c += L.env2 * (.35f * sstep(.25f, .0f, fabsf(y + .55f)) * .35f); F k = fmax2(dot(r, norm(L.key)), 0); c += L.keyC * (powf(k, 60) * 2.6f); return c; }
inline V3 shade(const Mat& M, Surf& s, const Light& L) {
  V3 kd = norm(L.key), v = {0, 0, 1}; F nl = dot(s.n, kd), t = sstep(-.22f, .62f, nl); F core = sstep(.05f, .42f, nl); t = mix(t, core, .45f); t *= mix(1.f, s.sh, .85f);
  F ao = s.ao; V3 alb = s.col;
  V3 amb = mix(L.shade * .55f, L.shade, sat(ao)) ; V3 lit = mix(amb, L.keyC, t); V3 c = alb * lit * mix(.42f, 1.f, sat(ao));
  if (s.sss > 0) { F b = sstep(-.35f, .12f, nl) * sstep(.62f, .10f, nl); c += alb * v3(.42f, .10f, .05f) * (b * s.sss); c += v3(.10f, .02f, .015f) * alb * (s.sss * (1 - ao)); }
  c += alb * L.fillC * (4.f * fmax2(dot(s.n, norm(L.fill)), 0) * ao);
  F fr = 1 - fmax2(s.n.z, 0); 
  if (s.metal > 0) { V3 r = s.n * (2 * dot(s.n, v)) - v; V3 e = envc(r, L); V3 m = alb * e * mix(.35f, 1.f, sat(ao)) * mix(.55f, 1.f, s.sh * .6f + .4f); m += alb * .10f; m = mix(m, m + v3(.5f) * e, powf(fr, 4) * .6f); c = mix(c, m, s.metal); }
  V3 h = norm(kd + v); F sp = powf(fmax2(dot(s.n, h), 0), s.gloss) * s.spec; c += L.keyC * (sp * s.sh * mix(.4f, 1.f, ao));
  if (s.fuzz > 0) c += mix(alb, v3(1), .35f) * (powf(fr, 2.5f) * s.fuzz * ao);
  F rl = powf(fr, 2.6f) * sstep(-.1f, .6f, dot(s.n, norm(L.rim))); c += (L.rimC * .55f + L.rimC * alb * 1.1f) * (rl * L.rimK * mix(.3f, 1.f, ao));
  c *= 1 + s.edge * M.edge - s.cav * M.cav * .55f; c += L.keyC * alb * (s.edge * M.edge * .25f);
  for (const Lamp& q : L.lamps) { V3 d = q.p - s.p; F l = len(d); if (l > q.r) continue; F k = 1 - l / q.r; k *= k; F w = sat(dot(s.n, d * (1 / l)) * .75f + .25f); c += alb * q.c * (k * w * mix(.4f, 1.f, ao)); }
  c = mix(c, s.col, sat(s.emis)); if (s.emis > 1) c = s.col * s.emis;
  return c;
}
inline F tone(F c) { c = fmax2(c, 0); return c < .72f ? c : .72f + (1 - expf(-(c - .72f) / .30f)) * .28f; }

// squared distance transform that also remembers the nearest seed (Felzenszwalb)
struct Edt { int w, h; std::vector<F> d; std::vector<int> at;
  void run(int W, int H, const std::vector<uint8_t>& seed) { w = W; h = H; const F INF = 1e12f; d.assign((size_t)w * h, INF); at.assign((size_t)w * h, -1); 
    #pragma omp parallel for schedule(dynamic, 32)
    for (int x = 0; x < w; x++) { int last = -1; for (int y = 0; y < h; y++) { size_t i = (size_t)y * w + x; if (seed[i]) last = y; if (last >= 0) { d[i] = (F)(y - last) * (y - last); at[i] = last * w + x; } } last = -1; for (int y = h - 1; y >= 0; y--) { size_t i = (size_t)y * w + x; if (seed[i]) last = y; if (last >= 0) { F q = (F)(last - y) * (last - y); if (q < d[i]) { d[i] = q; at[i] = last * w + x; } } } }
    #pragma omp parallel
    { std::vector<int> v(w); std::vector<F> z(w + 1), f(w); std::vector<int> a(w);
      #pragma omp for schedule(dynamic, 32)
      for (int y = 0; y < h; y++) { F* D = &d[(size_t)y * w]; int* A = &at[(size_t)y * w]; int k = -1; for (int q = 0; q < w; q++) { f[q] = D[q]; a[q] = A[q]; if (f[q] >= INF) continue; if (k < 0) { k = 0; v[0] = q; z[0] = -1e20f; z[1] = 1e20f; continue; } F s; while (true) { int p = v[k]; s = ((f[q] + (F)q * q) - (f[p] + (F)p * p)) / (2.f * (q - p)); if (s <= z[k] && k > 0) k--; else break; } if (s <= z[k]) { v[k] = q; } else { k++; v[k] = q; z[k] = s; } z[k + 1] = 1e20f; } if (k < 0) continue; int j = 0; for (int q = 0; q < w; q++) { while (z[j + 1] < q) j++; int p = v[j]; D[q] = (F)(q - p) * (q - p) + f[p]; A[q] = a[p]; } } } } };

template <class MP> inline Hit at(const MP& map, V3 p) { Hit h; map(p, h); return h; }
template <class MP> Img render(const MP& map, const std::vector<Mat>& mats, Frame f, const Light& L = Light()) {
  const int ss = f.ss; const F hr = f.res * ss, inv = 1 / hr; int W = (int)ceilf((f.x1 - f.x0) * f.res), H = (int)ceilf((f.y1 - f.y0) * f.res), w = W * ss, h = H * ss;
  std::vector<F> dep((size_t)w * h, -1e9f); std::vector<int16_t> id((size_t)w * h, -1); std::vector<V3> col((size_t)w * h, v3(0)); const V3 kd = norm(L.key);
  const int B = 8 * ss; int bw = (w + B - 1) / B, bh = (h + B - 1) / B;
  #pragma omp parallel for schedule(dynamic, 1) collapse(2)
  for (int by = 0; by < bh; by++) for (int bx = 0; bx < bw; bx++) {
    F cx = f.x0 + (bx * B + B * .5f) * inv, cy = f.y1 - (by * B + B * .5f) * inv, R = B * .75f * inv, z = f.z1; bool any = false;
    for (int i = 0; i < 160; i++) { F d = at(map, v3(cx, cy, z)).d; if (d < R) { any = true; break; } z -= fmax2((d - R) * f.step, .4f); if (z < f.z0) break; if (i == 159) any = true; }
    if (!any) continue; F zs = fmin2(f.z1, z + R * 1.5f);
    for (int py = by * B; py < std::min(h, by * B + B); py += ss) for (int px = bx * B; px < std::min(w, bx * B + B); px += ss) {
      struct G { int m; F z; V3 n; F ao, sh, edge, cav; }; G g[10]; int ng = 0;
      for (int sy = 0; sy < ss; sy++) for (int sx = 0; sx < ss; sx++) {
        int X = px + sx, Y = py + sy; V3 p = {f.x0 + (X + .5f) * inv, f.y1 - (Y + .5f) * inv, zs}; Hit q; bool hit = false; for (int i = 0; i < 140; i++) { q = at(map, p); if (q.d < .03f) { hit = true; break; } p.z -= fmax2(q.d * f.step, .02f); if (p.z < f.z0) break; } if (!hit) continue;
        size_t k = (size_t)Y * w + X; dep[k] = p.z; id[k] = q.m; G* e = nullptr; for (int i = 0; i < ng; i++) if (g[i].m == q.m && fabsf(g[i].z - p.z) < 1.2f) e = &g[i];
        if (!e && ng < 10) { e = &g[ng++]; e->m = q.m; e->z = p.z; const F o = .22f; V3 a = {1, -1, -1}, b = {-1, -1, 1}, c = {-1, 1, -1}, d = {1, 1, 1}; V3 n = a * at(map, p + a * o).d + b * at(map, p + b * o).d + c * at(map, p + c * o).d + d * at(map, p + d * o).d; e->n = n = norm(n);
          F occ = 0, wt = 1; for (int i = 1; i <= 5; i++) { F t = f.aoR * i * i / 25.f + .3f; F dd = at(map, p + n * t).d; occ += sat((t - dd) / t) * wt; wt *= .78f; } e->ao = sat(1.08f - occ * .34f);
          F s = 1, t = .7f; V3 o2 = p + n * .5f; for (int i = 0; i < 26; i++) { F dd = at(map, o2 + kd * t).d; s = fmin2(s, L.shSoft * dd / t); t += clampf(dd * .9f, .6f, 6); if (s < .01f || t > L.shLen) break; } e->sh = sstep(0, 1, sat(s));
          F r = 1.5f, c1 = at(map, p + n * r).d, c2 = -at(map, p - n * r).d; e->cav = sat((r - c1) / r * 1.3f); e->edge = sat((r - c2) / r * 1.3f - .12f) * (1 - e->cav); }
        if (!e) e = &g[0]; const Mat& M = mats[q.m]; Surf s; s.p = p; s.n = e->n; s.col = M.col; s.spec = M.spec; s.gloss = M.gloss; s.metal = M.metal; s.sss = M.sss; s.fuzz = M.fuzz; s.emis = M.emis; s.ao = e->ao; s.sh = e->sh; s.edge = e->edge; s.cav = e->cav;
        if (M.nz > 0) { F n = fbm(p * M.nzs, 3) - .44f; s.col *= 1 + n * M.nz * 2.2f; }
        if (M.paint) M.paint(s); V3 c = shade(M, s, L); if (s.ink) c = mix(c, f.ink * 1.4f, s.inkA); col[k] = c; } } }
  // ink: lines inside where surfaces step apart, and a heavier one around the whole form
  std::vector<uint8_t> seed((size_t)w * h, 0); std::vector<F> str((size_t)w * h, 0);
  #pragma omp parallel for
  for (int y = 1; y < h - 1; y++) for (int x = 1; x < w - 1; x++) { size_t k = (size_t)y * w + x; if (id[k] < 0) continue; F best = 0; const int nb[4] = {1, -1, w, -w}; for (int q = 0; q < 4; q++) { size_t j = k + nb[q]; if (id[j] < 0) continue; F dz = dep[j] - dep[k]; bool dm = id[j] != id[k]; F need = dm ? f.lineDz * .35f : f.lineDz; if (dz > need && (mats[id[j]].line || mats[id[k]].line)) best = fmax2(best, dm ? dz + 1.2f : dz - need * .3f); if (dm && mats[id[j]].line > 1 && mats[id[k]].line > 1) best = fmax2(best, .8f); } if (best > 0) { seed[k] = 1; str[k] = best; } }
  Edt in; if (f.iw > 0) in.run(w, h, seed); std::vector<uint8_t> body((size_t)w * h, 0); for (size_t k = 0; k < body.size(); k++) body[k] = id[k] >= 0; Edt out; if (f.outline) out.run(w, h, body);
  Img im; im.w = W; im.h = H; im.ox = f.x0; im.oy = -f.y1; im.res = f.res; im.px.assign((size_t)W * H * 4, 0);
  #pragma omp parallel for
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { V3 c = v3(0); F a = 0; for (int sy = 0; sy < ss; sy++) for (int sx = 0; sx < ss; sx++) { int X = x * ss + sx, Y = y * ss + sy; size_t k = (size_t)Y * w + X; V3 q; F al = 0; if (id[k] >= 0) { q = col[k]; al = 1; if (f.iw > 0 && in.at[k] >= 0) { F d = sqrtf(in.d[k]) * inv, r = f.iw * clampf(.42f + str[in.at[k]] * .10f, .42f, 1.25f); F t = sstep(r + inv * 1.2f, r - inv * .6f, d); if (t > 0 && mats[id[k]].line) { V3 ik = mix(f.ink, q * .16f, .45f); q = mix(q, ik, t * .94f); } } } else if (f.outline && out.at[k] >= 0) { int s = out.at[k], ox = s % w, oy = s / w; F dx = (X - ox) * inv, dy = (oy - Y) * inv, d = sqrtf(dx * dx + dy * dy); F r = f.lw * (1 + .26f * ((-dx * .55f - dy * .83f) / (d + 1e-4f))); if (d < r) { q = f.ink; al = 1; } } if (al > 0) { q = v3(srgb(tone(q.x)), srgb(tone(q.y)), srgb(tone(q.z))); c += q; a += 1; } }
    size_t o = ((size_t)y * W + x) * 4; if (a > 0) { c = c * (1 / a); im.px[o] = (uint8_t)clampf(c.x * 255 + .5f, 0, 255); im.px[o + 1] = (uint8_t)clampf(c.y * 255 + .5f, 0, 255); im.px[o + 2] = (uint8_t)clampf(c.z * 255 + .5f, 0, 255); im.px[o + 3] = (uint8_t)(a / (ss * ss) * 255 + .5f); } }
  return im;
}
// writes raw pixels plus one line of facts; pack.py turns them into atlases
struct Out { FILE *bin, *idx; long n = 0; Out(const std::string& base) { bin = fopen((base + ".bin").c_str(), "wb"); idx = fopen((base + ".idx").c_str(), "w"); } ~Out() { fclose(bin); fclose(idx); } void put(const std::string& name, const Img& m) { fprintf(idx, "%s %d %d %.4f %.4f %.4f %ld\n", name.c_str(), m.w, m.h, m.ox, m.oy, m.res, n); fwrite(m.px.data(), 1, m.px.size(), bin); n += (long)m.px.size(); fflush(idx); fprintf(stderr, "  %s %dx%d\n", name.c_str(), m.w, m.h); } };
