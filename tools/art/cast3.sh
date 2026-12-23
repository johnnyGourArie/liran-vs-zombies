#!/bin/sh
# every character and weapon as a 3D model: ./cast3.sh [raw-folder]
O=${1:-out3}; mkdir -p $O
./mesh -d 1.6 -f 1.35 $O hero0 hero1 hero2 heroz0
./mesh $O farm farmz blade pike archer archerz iron ironz monk general generalz lancer lancerz horseB horseBz night nightz frost frostz smith gunsmith rider riderz horseW horseWz shield1 shield2 shield3 banner keeper stilt sh0 shA shS shH shP shB brA brS brH brP brB hag oni oniB tengu drummer drummerE piper piperE shogun ghost necro spider spidling crawl cart chicken bat batE wheelW wheelF wheelS lamp lampE
./mesh -d 1.15 $O w/
./mesh -d 0.8 $O ic/
