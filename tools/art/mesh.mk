M3 = lib
CXX = g++ -O3 -march=native -ffast-math -fopenmp -w -DLVZ_MESH -I$(M3)/meshoptimizer/src -I$(M3)/xatlas/source/xatlas
SRC = meshmain heads1 heads2 heads3 bodies1 bodies2 gearw beasts icons
OBJ = $(SRC:%=o3/%.o)
MO = $(patsubst $(M3)/meshoptimizer/src/%.cpp,o3/mo_%.o,$(wildcard $(M3)/meshoptimizer/src/*.cpp)) o3/xatlas.o
all: mesh
mesh: $(OBJ) $(MO)
	$(CXX) $^ -o $@
o3/mo_%.o: $(M3)/meshoptimizer/src/%.cpp
	@mkdir -p o3; $(CXX) -fno-fast-math -c $< -o $@
o3/xatlas.o: $(M3)/xatlas/source/xatlas/xatlas.cpp
	@mkdir -p o3; $(CXX) -fno-fast-math -c $< -o $@
o3/%.o: %.cpp kit.h body.h gear.h outfit.h mesh.h
	@mkdir -p o3; $(CXX) -c $< -o $@
stage3: stage3.cpp stages.cpp stages2.h over.h props.h scene.h gear.h body.h kit.h mesh.h $(MO)
	$(CXX) stage3.cpp $(MO) -o $@
