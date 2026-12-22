#!/bin/sh
# Bakes the game's pictures again. Run it from this folder.
#   ./build.sh cast            all characters and weapons (about 6 minutes on two cores)
#   ./build.sh cast hero       only pieces whose names start with "hero", for a quick look in out/
#   ./build.sh stage valley    one stage (about 3 minutes)
#   ./build.sh stages          all ten stages
#   ./build.sh ui              icons, frames, title, pachinko, shop and both world maps
set -e; A=../../art; mkdir -p out $A/u $A/s $A/ui; make -s all
stage() { ./stagebake -r 1.5 -s 2 -o out/$1 $1; python3 packs.py out/$1 $A/s $A/list.js $1 80 out/glow_$1; python3 packlane.py out/$1 $A/s $A/list.js $1 80; }
case "$1" in
  cast) if [ -n "$2" ]; then ./bake -d -o out/look "$2"; else ./bake -s 3 -o out/cast; python3 pack.py out/cast $A/u $A/list.js u 86; fi ;;
  stage) stage "$2" ;;
  stages) for s in valley night snow frost blossom ruins ember abyss cavern marsh; do stage $s; done ;;
  ui) python3 masks.py; ./bake -r 1.9 -s 3 -o out/ic ic/; ./bake -r 1.7 -s 3 -o out/kit kit/; ./bake -s 3 -o out/pk pk/; ./bake -s 3 -o out/logo logo/
      for k in ic kit pk logo; do python3 pack.py out/$k $A/ui $A/list.js ui 88; done; python3 tex.py $A/ui/tex.webp $A/list.js
      ./stagebake -r 1.55 -s 2 -o out/shop shop; ./stagebake -r 1.5 -s 2 -o out/over over; ./stagebake -r 1.5 -s 2 -o out/overz overz; for k in shop over overz; do python3 packui.py out/$k $A/ui $A/list.js 82; done ;;
  *) sed -n '2,8p' "$0" ;;
esac
