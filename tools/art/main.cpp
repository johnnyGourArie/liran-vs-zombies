// Bakes characters (default) or, when asked for ic/, kit/, pk/, pkb/ or logo/, the interface. ./bake [-r res] [-s samples] [-d draft] [-o out] [name-prefix]
#include "body.h"
Shot SHOT;
void heads1(Out&); void heads2(Out&); void heads3(Out&); void bodies1(Out&); void bodies2(Out&); void gearw(Out&); void beasts(Out&); void icons(Out&); void kit(Out&); void logo(Out&); void pachi(Out&);
int main(int argc, char** argv) {
  std::string out = "out/cast";
  for (int i = 1; i < argc; i++) { std::string a = argv[i]; if (a == "-r") SHOT.res = atof(argv[++i]); else if (a == "-s") SHOT.ss = atoi(argv[++i]); else if (a == "-d") SHOT.draft = true; else if (a == "-o") out = argv[++i]; else SHOT.only = a; }
  Out o(out); bool ui = false; for (const char* p : {"ic/", "kit/", "pk/", "pkb/", "logo/"}) ui = ui || SHOT.only.compare(0, strlen(p), p) == 0;
  if (ui) { icons(o); kit(o); logo(o); pachi(o); } else { heads1(o); heads2(o); heads3(o); bodies1(o); bodies2(o); gearw(o); beasts(o); }
}
