// Helmets, hoods and other headwear shared by several heads. q is head space.
#pragma once
#include "body.h"
static const V3 HC = {0, 6, -4};
inline F bandOn(V3 q, V3 c, V3 r, F y0, F hh, F t, F tilt = .055f) { F yy = q.y - y0 + q.z * tilt; F d = ell(q - c, r); return smax(fabsf(d) - t, fabsf(yy) - hh, 1.5f); }
inline F bowl(V3 q, V3 r, F cut = 1.3f, F tilt = .40f, V3 c = HC) { F d = ell(q - c, r); return smax(d, cut + q.z * tilt - q.y, 2); }                 // helmet: open at the face, low at the back
inline F rimOn(V3 q, V3 r, F cut, F tilt, F hh, F t, V3 c = HC) { F d = ell(q - c, r); return smax(fabsf(d) - t, fabsf(q.y - cut - q.z * tilt) - hh, 1.4f); }
inline F ribs(V3 q, F n, F w = .10f, F z0 = -4) { F a = atan2f(q.x, q.z - z0); return sstep(w, 0, fabsf(fractf(a / (2 * PI) * n + .5f) - .5f)); }
inline F neckGuard(V3 q, F y0 = 0, F y1 = -26, F R0 = 36.5f, F fl = .38f, F a0 = 1.65f) { F r = len(v2(q.x, q.z + 4)), a = fabsf(atan2f(q.x, q.z + 4)); F y = clampf(q.y, y1, y0); F R = R0 + (y0 - y) * fl; F d = fabsf(r - R) - 1.5f + lames(q, 7.2f, y0) * .9f; d = smax(d * .85f, q.y - y0, 1); d = smax(d, y1 - q.y, 1); return smax(d, (a0 - a) * 30, 1.2f); }
inline F starPlate(V3 q, V3 at, V3 n, F R, F t = 1.4f, F k = .46f) { Fr f = facing(at, n); V3 p = f.to(q); return ext(star(v2(p.x, p.y), R, k), p.z, t, .5f); }
inline F stud(V3 q, V3 at, F r) { return sph(q - at, r); }
/* hood: a soft shell open round the face */
inline F hood(V3 q, V3 r, F fx, F fy, F fyc, F t = 2.4f, V3 c = HC) { F d = fabsf(ell(q - c, r)) - t; F o = ell2(v2(q.x, q.y - fyc), v2(fx, fy)); F cut = smax(-o, -(q.z - 2), 2); return smax(d, smin(-o, 6 - q.z, 3), 2.2f) + 0 * cut; }
inline Mat lacquer(uint32_t c) { Mat m; m.col = hex(c); m.spec = .55f; m.gloss = 26; m.nz = .12f; m.edge = .8f; m.metal = .22f; return m; }
inline Mat fur(uint32_t c) { Mat m = hairM(c); m.fuzz = .5f; m.spec = .03f; m.nz = .5f; m.nzs = .35f; m.edge = .6f; return m; }
inline F furry(V3 q, F k = .7f, F a = 1.4f) { Cell c = cells(q * k * .42f); return (c.d1 - .5f) * a; }
/* goggles pushed up on the forehead */
inline void goggles(V3 q, Hit& h, int ring, int glass, int strap, F y = 23, F R = 9.4f) { V3 b = v3(fabsf(q.x), q.y, q.z); Fr f = facing(v3(12.2f, y, 30.5f), v3(.34f, .20f, 1)); V3 p = f.to(b); F r = len(v2(p.x, p.y)); h.add(smax(fabsf(r - R + 1.6f) - 1.7f, fabsf(p.z - 2.4f) - 4, 1), ring); h.add(ell(p - v3(0, 0, 2.4f), v3(R - 2, R - 2, 3.2f)), glass); h.add(cap(q, v3(-3, y + 1, 35), v3(3, y + 1, 35), 1.7f), ring); h.add(bandOn(q, HC, v3(36, 35, 36), y, 3, 1.3f, .03f), strap); }
inline Mat glass(uint32_t c) { Mat m; m.col = hex(c); m.spec = 1.4f; m.gloss = 70; m.nz = 0; m.edge = .6f; m.metal = .35f; return m; }
/* zombie settings used by the turned living and the shamblers */
inline Face undead(Face f, uint32_t skin, F jw = 26) { f.skin = skin; f.zomb = 1; f.rot = 0x54603e; f.eye = E_ZOM; f.white = 0xf6eca8; f.i1 = 0x4a0f0a; f.i2 = 0xb8341c; f.ir = 4.0f; f.pr = 1.8f; f.kN = 1.12f; f.kF = .88f; f.lid = 8.5f; f.bt = 0; f.nose = N_HOLE; f.mouth = M_ZOM; f.blush = 0; f.nr = 0; f.sss = .5f; f.stub = 0; f.freck = 0; f.age = 0; f.jaw.x = jw; f.lash = 1; return f; }
inline Face brute(uint32_t skin, uint32_t gl = 0xff7a28) { Face f; f.skin = skin; f.zomb = 1; f.rot = 0x4a4a3a; f.eye = E_GLOW; f.white = 0x24121a; f.i2 = gl; f.ir = 4.2f; f.er = v3(9.4f, 8.8f, 7); f.bt = 0; f.ridge = 8; f.nose = N_HOLE; f.mouth = M_TUSK; f.mw = 1.05f; f.jaw = v3(35, 25, 31); f.jawY = -14; f.chin = v3(18, 11, 14); f.cran = v3(33, 31, 33); f.blush = 0; f.nr = 0; f.sss = .45f; f.ears = false; return f; }
