#!/bin/sh
# Bakes the game's pictures again. Run it from this folder.
#   ./build.sh cast            all characters and weapons (about 6 minutes on two cores)
#   ./build.sh cast hero       only pieces whose names start with "hero", for a quick look in out/
#   ./build.sh stage valley    one stage (about 3 minutes)
#   ./build.sh stages          all thirteen stages
#   ./build.sh ui              icons, frames, title, pachinko, shop and both world maps
# The 3D side. The first time, two small open-source libraries (meshoptimizer and xatlas) are fetched into lib/.
#   ./build.sh models          all characters, weapons and coins as 3D models (about 5 minutes)
#   ./build.sh models sh0      only this one
#   ./build.sh field valley    one battlefield in 3D (about a minute)
#   ./build.sh fields          all thirteen
set -e; A=../../art; mkdir -p out $A/u $A/s $A/ui $A/m $A/w
libs() { mkdir -p lib; for l in zeux/meshoptimizer jpcy/xatlas; do [ -d lib/${l#*/} ] || git clone -q --depth 1 https://github.com/$l lib/${l#*/}; done; make -s -j2 -f mesh.mk $1; }
field() { mkdir -p out/w; ./stage3 out/w $1; python3 packw.py out/w $A/w $1; }
case "$1" in cast|stage|stages|ui) make -s all ;; models) libs mesh ;; field|fields) libs stage3 ;; esac
stage() { ./stagebake -r 1.5 -s 2 -o out/$1 $1; python3 packs.py out/$1 $A/s $A/list.js $1 80 out/glow_$1; python3 packlane.py out/$1 $A/s $A/list.js $1 80; }
case "$1" in
  cast) if [ -n "$2" ]; then ./bake -d -o out/look "$2"; else ./bake -s 3 -o out/cast; python3 pack.py out/cast $A/u $A/list.js u 86; fi ;;
  stage) stage "$2" ;;
  stages) for s in valley night autumn dusk snow frost blossom moon ruins ember abyss cavern marsh; do stage $s; done ;;
  ui) python3 masks.py; ./bake -r 1.9 -s 3 -o out/ic ic/; ./bake -r 1.7 -s 3 -o out/kit kit/; ./bake -s 3 -o out/pk pk/; ./bake -s 3 -o out/pkb pkb/; ./bake -s 3 -o out/logo logo/
      for k in ic kit pk logo; do python3 pack.py out/$k $A/ui $A/list.js ui 88; done; python3 tex.py $A/ui/tex.webp $A/list.js
      ./stagebake -r 1.55 -s 2 -o out/shop shop; ./stagebake -r 1.5 -s 2 -o out/over over; ./stagebake -r 1.5 -s 2 -o out/overz overz; for k in shop over overz pkb; do python3 packui.py out/$k $A/ui $A/list.js 83; done ;;
  models) mkdir -p out/m; if [ -n "$2" ]; then case "$2" in hero*) O="-d 1.6 -f 1.35" ;; w*) O="-d 1.15" ;; ic*) O="-d 0.8" ;; *) O="" ;; esac; ./mesh $O out/m "$2"; python3 pack3.py out/m $A/m "$2"; else ./cast3.sh out/m; python3 pack3.py out/m $A/m; fi ;;
  field) field "$2" ;;
  fields) for s in valley night autumn dusk snow frost blossom moon ruins ember abyss cavern marsh; do field $s; done ;;
  *) sed -n '2,13p' "$0" ;;
esac
