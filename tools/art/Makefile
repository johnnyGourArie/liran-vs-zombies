CXX = g++ -O3 -march=native -ffast-math -fopenmp -w
SRC = heads1.cpp heads2.cpp heads3.cpp bodies1.cpp bodies2.cpp gearw.cpp beasts.cpp icons.cpp kit.cpp logo.cpp pachi.cpp
all: bake stagebake
bake: main.o $(SRC:.cpp=.o)
	$(CXX) $^ -o $@
stagebake: stages.cpp stages2.h over.h props.h scene.h gear.h body.h kit.h
	$(CXX) stages.cpp -o $@
%.o: %.cpp kit.h body.h gear.h outfit.h props.h
	$(CXX) -c $< -o $@
pachi.o: pins.h
clean:
	rm -rf *.o bake stagebake out
