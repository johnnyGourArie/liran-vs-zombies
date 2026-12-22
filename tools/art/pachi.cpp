// The pachinko machine: Zed hugs a slot machine and catches balls in his open skull; dead hands in the ground catch the rest.
// Everything is placed as on the table in js/pachinko.js, whose y runs down: a point (x, y) there is (x, -y) here.
#include "props.h"
typedef std::vector<Mat> VM;
#define M [=](V3 q, Hit& h)
static void bk(Out& o, const char* n, const VM& mm, F x0, F y0, F x1, F y1, const Map& mp, F lw = 2.4f, F res = 2.2f, F ao = 10, F ldz = 3) { if (!SHOT.want(n)) return; Frame f{x0, y0, x1, y1, -90, 90}; f.res = SHOT.draft ? 1.1f : res; f.ss = SHOT.draft ? 2 : 3; f.lw = lw; f.iw = .9f; f.aoR = ao; f.lineDz = ldz; Light L; L.shLen = 60; o.put(n, render(mp, mm, f, L)); }
enum { RED, REDD, AU, BUL, SKY, MOON, HIL1, HIL2, HIL3, DRK, STL, SKN, NAIL, BONE_, INS, BLU, PUR, GLD, DIRT, WOODM, CRM, TEAL, JEW, NVY, GRV, CLO, NP };
static const F CX = 280;
/* distance to the playing field: an arch, straight sides, and a curved floor that runs to the drain */
static F field(F x, F y) { F u = fabsf(x - CX); if (y < 240) return len(v2(u, y - 240)) - 266; if (y < 452) return u - 266; if (u < 44) return y - 640; return ell2(v2(u - 44, y - 452), v2(222, 188)); }
static F shell(F x, F y, F r) { return y < 240 ? len(v2(x - CX, y - 240)) - r : fmax2(fabsf(x - CX) - r, y - 716); }
/* a hand reaching up, palm to the viewer. k: 0 open like a bowl, 1 closed */
static F hand(V3 q, F k) { F d = rcone(q, v3(0, -44, -6), v3(0, -12, -2), 9.4f, 8.2f); d = smin(d, ell(q - v3(0, -4, -3), v3(15.5f, 10.5f, 8)), 6);
  static const F fx[4] = {-15.5f, -6.4f, 6.4f, 15.5f}; for (int i = 0; i < 4; i++) { F s = fx[i] < 0 ? -1.f : 1.f, w = fabsf(fx[i]) > 10 ? 1.f : 0.f; V3 a = v3(fx[i] * .82f, -2, -6 + 2 * w), b = v3(mix(fx[i] * 1.36f, fx[i] * 1.0f, k), mix(12.f - 2 * w, 9.f, k), -7 + 3 * w + 6 * k), c = v3(mix(fx[i] * 1.5f + s * 1.5f, fx[i] * .5f, k), mix(23.f - 4 * w, 11.f, k), -4 + 4 * w + 14 * k); F f = smin(rcone(q, a, b, 5.0f, 4.4f), rcone(q, b, c, 4.4f, 3.3f), 1.6f); d = smin(d, f, 2.2f); }
  return d; }
void pachi(Out& o) {
  VM m(NP); m[RED] = lacquer(0xc4222c); m[REDD] = lacquer(0x7c1420); m[AU] = metal(0xffc23a, 34); m[AU].emis = .08f; m[BUL] = glow(0xffe49a, 1.05f); m[DRK] = matte(0x1a0e1e); m[STL] = metal(0xdce6f0, 60); m[STL].nz = 0; m[SKN] = skinM(0x8fb45a, .5f); m[SKN].nz = .12f; m[NAIL] = matte(0x3c3020); m[BONE_] = bone(); m[INS] = matte(0x3a1626); m[BLU] = cloth(0x3a78d8); m[PUR] = cloth(0x8446c8); m[GLD] = metal(0xffb42a, 30); m[DIRT] = matte(0x5a3c34); m[DIRT].nz = .34f; m[DIRT].nzs = .22f; m[WOODM] = wood(0x9a6238); m[CRM] = lacquer(0xfff0cc); m[TEAL] = lacquer(0x1c7a86); m[JEW] = gem(0xff5a3a); m[NVY] = lacquer(0x1c2c5e); m[GRV] = matte(0x4c5e84); m[GRV].nz = .25f; m[CLO] = matte(0x40589a);
  m[HIL1] = matte(0x2c4a86); m[HIL2] = matte(0x22396e); m[HIL3] = matte(0x182650); for (int i : {HIL1, HIL2, HIL3}) { m[i].nz = .10f; m[i].fuzz = .15f; }
  m[MOON] = glow(0xf4f0b8, .62f); m[MOON].paint = [](Surf& s) { F d = len(v2(s.p.x - 280, s.p.y + 186)); F n = fbm(v3(s.p.x * .018f, s.p.y * .018f, 3), 4); s.col = mix(hex(0xf6f2c0), hex(0xb8cc88), sstep(.42f, .62f, n) * .6f); s.col *= 1.05f - .35f * sstep(60, 150, d); };
  /* night sky with a sunburst of light behind the moon */
  m[SKY] = matte(0x1c3a80); m[SKY].nz = 0; m[SKY].spec = 0; m[SKY].paint = [](Surf& s) { F x = s.p.x - 280, y = s.p.y + 186, t = sat((s.p.y + 470) / 480), r = len(v2(x, y)), a = atan2f(y, x); s.col = mix(hex(0x5a4aa0), hex(0x101a52), sstep(0, 1, t)); F ray = sstep(-.22f, .22f, sinf(a * 14)); s.col = mix(s.col, s.col * 1.5f + hex(0x2a3a78) * .5f, ray * (.85f - .5f * sat(r / 420))); s.col += hex(0xc8e0a0) * (.34f * expf(-fmax2(r - 128, 0) / 46)); int ix = (int)floorf(s.p.x / 26), iy = (int)floorf(s.p.y / 26); if (hsh(ix, iy, 3) > .80f && s.p.y > -330) { F sx = (ix + .2f + .6f * hsh(ix, iy, 4)) * 26, sy = (iy + .2f + .6f * hsh(ix, iy, 5)) * 26, k = sstep(1.8f, .4f, len(v2(s.p.x - sx, s.p.y - sy))); s.col = mix(s.col, v3(1, .96f, .8f), k); s.emis = k; } };
  bk(o, "pk/board", m, -66, -728, 626, 116, [=](V3 p, Hit& h) { F x = p.x, y = -p.y, fd = field(x, y), out = shell(x, y, 336);
    if (out > 12 && y > -20) { h.add(out - 4, RED); return; }
    /* red cabinet around the field, gold edges, a channel on each side */
    F cab = smax(smax(out, 3 - fd, 3), fabsf(p.z) - 20, 5); F side = len(v2(x - CX, y - 240)); F rr = y < 240 ? side : fabsf(x - CX); bool left = x < CX; F ang = atan2f(240 - y, fabsf(x - CX)); F chan = fmax2(fabsf(rr - 284) - 12, left ? y - 622 : fmax2(y - 560, 262 - y)); if (left && y < 240) chan = fmax2(chan, (ang - .52f) * 270); if (!left && y < 240) chan = 40; chan = fmax2(chan, 0) + fmin2(chan, 0);
    cab = smax(cab, -fmax2(chan, -(p.z - 2)), 2); h.add(cab, RED); if (chan < 6) h.add(fmax2(chan - 1, p.z - 3), left ? NVY : DRK);
    if (fabsf(chan) < 9) h.add(smax(fabsf(chan) - 2.2f, fabsf(p.z) - 24, 1.4f), AU);
    h.add(smax(fabsf(out + 4) - 3.6f, fabsf(p.z) - 24, 1.6f), AU);
    { F gate = left && y < 240 ? sstep(.30f, .34f, ang) * sstep(.62f, .58f, ang) : 0; if (gate < .5f) h.add(smax(fabsf(fd - 3) - 3.2f, fabsf(p.z) - 25, 1.4f), AU); }
    /* bulbs */
    { V3 b; if (y > 236) { F k = clampf(roundf((y - 262) / 50), 0, 8); b = v3(CX + (x > CX ? 317.f : -317.f), -(262 + k * 50), 19); } else { F k = clampf(roundf(atan2f(240 - y, x - CX) / (PI / 20)), 1, 19), an = k * PI / 20; b = v3(CX + cosf(an) * 317, -240 + sinf(an) * 317, 19); } h.add(sph(p - b, 7.4f) * .8f, BUL); h.add(torz(p - b + v3(0, 0, 1), 9, 2.4f) * .8f, AU); }
    /* corners under the curved floor: a carved star in a swirl on each side */
    { F u = fabsf(x - CX); V2 q = {u - 208, -(y - 652)}; if (len(q) < 60) { h.add(ext(star(q, 21, .46f), p.z - 20, 6, 2), AU); h.add(torz(v3(q.x, q.y, p.z - 20), 30, 2.4f), AU); } }
    /* the tray the balls wait in */
    { V3 q = v3(x - CX, p.y + 684, p.z - 16); F t = box(q, v3(124, 24, 18), 9); t = smax(t, -box(q - v3(0, 8, 4), v3(115, 22, 20), 7), 2); h.add(t, AU); h.add(box(q - v3(0, 2, 2), v3(117, 21, 5), 3), DRK); }
    /* sign on top */
    { V3 q = v3(x - CX, p.y - 66 + .0011f * (x - CX) * (x - CX), p.z - 14); F s = ext(rbox2(v2(q.x, q.y), v2(172, 36), 14), q.z, 13, 4); h.add(s, REDD); F e = rbox2(v2(q.x, q.y), v2(172, 36), 14); h.add(smax(fabsf(e + 5) - 4, fabsf(q.z) - 17, 1.6f), AU); for (int i = 0; i < 2; i++) { F sx = i ? 172.f : -172.f; h.add(sph(q - v3(sx, 0, 6), 13), JEW); h.add(torz(q - v3(sx, 0, 6), 14, 3), AU); } }
    /* the drain */
    { V2 q = {x - CX, y - 634}; F d = rbox2(q, v2(72, 12), 9); h.add(smax(fabsf(d - 2) - 3, fabsf(p.z + 4) - 22, 1.4f), AU); h.add(fmax2(d, p.z + 8), DRK); }
    if (fd > 6) return;
    /* the picture: moon, clouds, hills with crooked graves */
    F in = fd - 4; h.add(fmax2(p.z + 30, in), SKY); h.add(ell(p - v3(280, -186, -30), v3(150, 150, 7)), MOON);
    { static const F cl[10][3] = {{74, 128, 30}, {112, 112, 24}, {40, 142, 22}, {470, 96, 28}, {508, 112, 24}, {436, 108, 20}, {96, 330, 24}, {60, 342, 20}, {470, 338, 26}, {510, 348, 20}}; for (auto& c : cl) { if (fabsf(x - c[0]) > c[2] * 2 + 8 || fabsf(y - c[1]) > c[2] + 8) continue; F e = ell2(v2(x - c[0], -(y - c[1])), v2(c[2] * 1.7f, c[2] * .62f)); h.add(fmax2(fmax2(e, y - c[1] - c[2] * .34f), fabsf(p.z + 26) - 3) * .8f, CLO); } }
    F h1 = 404 - 26 * sinf(x * .013f + .6f) - 10 * sinf(x * .037f), h2 = 470 - 22 * sinf(x * .017f + 2.4f) - 8 * sinf(x * .051f + 1), h3 = 560 - 16 * sinf(x * .021f + 1) + .0016f * (x - CX) * (x - CX) * .6f;
    h.add(fmax2((h1 - y) * .7f, fabsf(p.z + 28) - 4), HIL1); h.add(fmax2((h2 - y) * .7f, fabsf(p.z + 26) - 6), HIL2); h.add(fmax2((h3 - y - 3 * fabsf(sinf(x * .33f + sinf(x * .1f) * 3))) * .6f, fabsf(p.z + 24) - 8), HIL3);
    { static const F gr[8][4] = {{58, 392, 15, -.16f}, {236, 414, 14, .1f}, {330, 404, 16, -.08f}, {506, 398, 15, .2f}, {122, 462, 20, .14f}, {430, 470, 21, -.18f}, {232, 520, 17, -.1f}, {340, 526, 18, .16f}}; for (auto& g : gr) { V3 q = rz(p - v3(g[0], -g[1], -22), g[3]); if (len(v2(q.x, q.y)) > 60) continue; F w = g[2]; F d = fmin2(rbox2(v2(q.x, q.y + 8), v2(w, w * 1.1f), 2), len(v2(q.x, q.y - w * .7f)) - w); d = smax(d, -(fabsf(q.x) - 1.6f + 20 * (fabsf(q.y - w * .4f) > w * .6f)), 1); h.add(ext(d, q.z, 4, 1.6f), GRV); } }
    { static const Tube tr({v3(150, -420, -20), v3(146, -380, -20), v3(158, -346, -21), v3(150, -312, -22)}, {7, 5, 3.4f, 1.4f}, 5), t2({v3(152, -372, -20), v3(126, -350, -21), v3(112, -326, -22)}, {4, 2.6f, 1}, 4), t3({v3(420, -430, -20), v3(426, -384, -20), v3(412, -350, -21), v3(424, -316, -22)}, {7, 5, 3.4f, 1.4f}, 5), t4({v3(424, -376, -20), v3(448, -352, -21), v3(456, -324, -22)}, {4, 2.6f, 1}, 4); if (y > 290 && y < 440) for (auto* t : {&tr, &t2, &t3, &t4}) h.add(t->d(p), HIL3); }
  }, 2.6f, 1.5f, 16, 4);

  /* ---------- Zed ---------- */
  for (int e = 0; e < 3; e++) { const char* nm[3] = {"pk/zed", "pk/zed.s", "pk/zed.b"}; Face f; f.skin = 0x94b45e; f.zomb = 1; f.rot = 0x54603e; f.eye = E_ZOM; f.white = 0xf6eca8; f.i1 = 0x4a0f0a; f.i2 = 0xb8341c; f.ir = e == 1 ? 3.0f : 4.4f; f.pr = e == 1 ? 1.3f : 2; f.kN = e == 1 ? 1.28f : 1.1f; f.kF = e == 1 ? 1.28f : .96f; f.lid = e == 2 ? 1.5f : 9; f.slope = .1f; f.bt = 0; f.nose = N_HOLE; f.mouth = M_ZOM; f.drop = e == 1 ? 9 : 2; f.mw = 1.1f; f.blush = 0; f.nr = 0; f.sss = .5f; f.yaw = 0; f.tilt = -17; f.gN = {0, 3.2f}; f.gF = {0, 3.2f}; f.C = v3(0, 0, 0); f.st = {{{-26, -10}, {-16, -21}, 4}, {{12, 15}, {25, 9}, 4}}; f.jaw.x = 26;
    auto H = std::make_shared<Head>(f); VM hm(X0 + 3); enum { RIM = X0, IN, EARH }; H->mats(hm); hm[HAIR] = hairM(0x4a5230); hm[RIM] = bone(0xf2e8c8); hm[IN] = matte(0x4a1a30); hm[IN].nz = .3f; hm[EARH] = hairM(0x4a5230); const F S = 1.24f, CUT = 21;
    bk(o, nm[e], hm, -66, -66, 66, 44, [=](V3 p, Hit& h) { V3 q = H->loc(p * (1 / S)); H->map(q, h); F top = q.y - CUT - 1.6f * sinf(atan2f(q.x, q.z) * 9) * .6f; if (h.m == SKIN || h.m == EAR) { h.d = smax(h.d, top, 1); } F ro = len(v2(q.x, q.z + 4)); F R = 30.4f; h.add(smax(smax(fabsf(ro - R) - 3.4f, fabsf(q.y - CUT) - 3.2f - 1.4f * sinf(atan2f(q.x, q.z) * 9), 2.4f), -100, 1), RIM); h.d = smax(h.d, -smax(ro - R + 3.4f, 9 - q.y, 3), 1.2f); h.add(fmax2(ro - R + 2.6f, fabsf(q.y - 8) - 1.5f), IN); h.d *= S * .9f; }, 2.4f, 2.6f, 9, 1.8f); }

  /* ---------- the slot machine he holds. The windows are real holes: the reels turn behind them ---------- */
  bk(o, "pk/cab", m, -138, -74, 138, 98, [=](V3 q, Hit& h) { /* eaves: they carry stray balls away to the sides */ { V3 a = v3(fabsf(q.x), q.y, q.z); V3 e = rz(a - v3(78, 66, 2), .484f); F d = box(e, v3(47, 5.5f, 21), 3); d += 1.3f * sstep(.7f, 1, fabsf(sinf(e.x * .36f))); h.add(d, NVY); h.add(box(e - v3(0, -6, 3), v3(49, 2.6f, 21), 1.4f), AU); h.add(sph(a - v3(121, 43, 10), 7), AU); }
     F b = rbox2(v2(q.x, q.y), v2(102, 62), 16); F bd = ext(b, q.z, 15, 5); F w = 1e9f; for (int i = -1; i < 2; i++) w = fmin2(w, rbox2(v2(q.x - i * 60.f, q.y + 6), v2(26, 33), 6)); bd = smax(bd, -w, 1.6f); h.add(bd, TEAL); if (w > 0) { h.add(smax(fabsf(w - 3) - 3, fabsf(q.z - 4) - 14, 1.4f), AU); } h.add(smax(smax(fabsf(b + 5) - 3.6f, fabsf(q.z) - 18, 1.5f), .5f - w, .5f), AU);
    for (int i = 0; i < 7; i++) if (i < 1 || i > 5) { F x = (i - 3) * 29.f; h.add(sph(q - v3(x, 46, 15), 5), BUL); h.add(torz(q - v3(x, 46, 14), 6.4f, 1.7f), AU); }
    { V3 a = v3(fabsf(q.x), q.y, q.z); static const V2 P[3] = {{102, 3}, {102, -15}, {90, -6}}; h.add(ext(poly(v2(a.x, a.y), P, 3) - 1.5f, q.z - 17, 5, 2), JEW); }
    h.add(ext(rbox2(v2(q.x, q.y + 50), v2(58, 8), 6), q.z - 14, 5, 2), REDD);
    /* fingers wrapped around both sides */ { V3 a = v3(fabsf(q.x) - 104, q.y, q.z); F d = cap(a, v3(14, 26, -6), v3(12, -4, 0), 9); for (int i = 0; i < 4; i++) { F y = 16 - i * 11.5f; d = smin(d, smin(rcone(a, v3(12, y, 4), v3(2, y - 1, 21), 6.2f, 5.6f), rcone(a, v3(2, y - 1, 21), v3(-15, y - 2, 22), 5.6f, 4.4f), 1.6f), 1.8f); h.add(ell(a - v3(-16.4f, y - 2, 24.4f), v3(3.6f, 3, 2)), NAIL); } h.add(d, SKN); } }, 2.4f, 2.4f, 10, 2.4f);

  /* ---------- pockets ---------- */
  for (int v = 1; v <= 3; v++) for (int c = 0; c < 2; c++) { std::string n = "pk/hand" + std::string(1, '0' + v) + (c ? ".s" : ""); const F S = v == 3 ? 1.36f : v == 2 ? 1.12f : 1.0f; int sl = v == 1 ? BLU : v == 2 ? PUR : GLD; F k = (F)c;
    bk(o, n.c_str(), m, -46 * S, -50 * S, 46 * S, 32 * S, [=](V3 p, Hit& h) { V3 q = p * (1 / S); F d = hand(q, k); h.add(d + .5f * (noise(q * .5f) - .5f), SKN); if (v < 3) { F s = rcone(q, v3(0, -46, -5), v3(0, -20, -3), 13.5f, 11.2f); s = smax(s, q.y + 19 + 2.6f * sinf(atan2f(q.x, q.z) * 7), 1.4f); h.add(s, sl); } else { for (int i = 0; i < 2; i++) h.add(torus(q - v3(0, -21.f - i * 7, -3), 10.4f, 3), GLD); }
      /* the earth he came through */ F g = ell(q - v3(0, -48, -2), v3(33, 15, 13)); g += 2.2f * (noise(q * .24f) - .5f); h.add(g * .85f, DIRT); for (int i = 0; i < 6; i++) h.add(sph(q - v3((i - 2.5f) * 10.5f, -39.f - 1.2f * (i - 2.5f) * (i - 2.5f), 9), 3.6f + 1.4f * (i & 1)) + noise(q * .6f), DIRT);
      /* price board */ h.add(ext(rbox2(v2(q.x, q.y + 33), v2(17, 8.4f), 3), q.z - 14, 3, 1.4f), WOODM); h.d *= S; }, 2.2f, 2.6f, 8, 1.8f); }

  /* ---------- small parts ---------- */
  bk(o, "pk/pin", m, -9, -9, 9, 9, M { h.add(sph(q, 5.2f), AU); h.add(cylz(q, 3, 12, 1), AU); }, 1.7f, 4); bk(o, "pk/pin1", m, -9, -9, 9, 9, M { h.add(sph(q, 5.4f), JEW); h.add(torz(q, 5, 1.6f), AU); }, 1.7f, 4);
  bk(o, "pk/ball", m, -13, -13, 13, 13, M { h.add(sph(q, 9), STL); }, 1.8f, 4);
  bk(o, "pk/shur", m, -36, -36, 36, 36, M { F d = star(v2(q.x, q.y), 33, .40f, 4); F e = sat(-d / 9); h.add(smax(smax(d, fabsf(q.z) - 1.4f - 6 * e, .8f), 6.5f - len(v2(q.x, q.y)), 1) * .8f, STL); h.add(torz(q - v3(0, 0, 5), 10, 3.2f), AU); h.add(ell(q, v3(8, 8, 8)), JEW); }, 2, 3);
  bk(o, "pk/mill", m, -26, -26, 26, 26, M { F r = len(v2(q.x, q.y)); h.add(torz(q, 17, 3.4f), AU); for (int i = 0; i < 4; i++) { V3 e = rz(q, i * PI / 4); h.add(box(e, v3(16, 1.9f, 2.4f), 1), RED); } for (int i = 0; i < 8; i++) { F a = i * PI / 4; h.add(sph(q - v3(cosf(a) * 19.5f, sinf(a) * 19.5f, 0), 3.4f), CRM); } h.add(sph(q - v3(0, 0, 2), 6), AU); }, 2, 3);
  /* the lever is a sword: pull it out of its sheath and let go */
  bk(o, "pk/sheath", m, -52, -8, 52, 132, M { F w = 25 + .03f * q.y; F d = smax(rbox2(v2(q.x, q.y - 64), v2(w, 66), 10), fabsf(q.z) - 17, 9); d = smax(d, -rbox2(v2(q.x, q.y + 6), v2(17, 16), 3), 1); h.add(d, NVY); for (F y : {8.f, 60.f, 112.f}) h.add(smax(rbox2(v2(q.x, q.y - y), v2(w + 4, 7.5f), 3), fabsf(q.z) - 20, 8), AU); h.add(ext(star(v2(q.x, q.y - 86), 12, .46f), q.z - 17, 3, 1), AU); h.add(ext(star(v2(q.x, q.y - 34), 12, .46f), q.z - 17, 3, 1), AU); }, 2.6f, 2.2f);
  bk(o, "pk/hilt", m, -62, -166, 62, 22, M { V3 g = q - v3(0, 0, 0); h.add(smax(ell2(v2(g.x, g.y), v2(48, 13)), fabsf(g.z) - 22, 6), AU); h.add(ell(q - v3(0, 0, 21), v3(9, 7, 5)), JEW); F r = 17.5f; V3 c = v3(q.x, q.y + 76, q.z); F t = cyl(c, r, 66, 5); F a = atan2f(q.x, q.z) * r; F u = fractf((q.y + a) / 21.f), v = fractf((q.y - a) / 21.f); F lat = fmin2(fabsf(u - .5f), fabsf(v - .5f)) * 21 * .7f; h.add(t + 1.6f * sstep(3.4f, 1.6f, lat), BLU); h.add(cyl(c, r - 1.8f, 66, 4), CRM); h.add(ell(q - v3(0, -146, 0), v3(22, 16, 20)), AU); h.add(torus(q - v3(0, -136, 0), 18, 3.6f), AU); h.add(torus(q - v3(0, -13, 0), 18, 3.6f), AU); }, 2.6f, 2.2f);
  bk(o, "pk/blade", m, -26, -4, 26, 214, M { F d = smax(fabsf(q.x) - 15, fabsf(q.y - 105) - 108, 1); F e = sat(-d / 9); h.add(fmax2(d, fabsf(q.z) - 1 - 7 * e) * .8f, STL); h.add(ext(rbox2(v2(q.x, q.y - 105), v2(2.2f, 96), 2), q.z - 7, 2, 1), NVY); }, 2.2f, 2.2f);
}
