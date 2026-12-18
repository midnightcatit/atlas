cmake_minimum_required(VERSION 3.16)

# One self-contained executable per lab. Standard library only, no external
# dependencies, so a plain g++ or clang++ with C++20 is enough. Threads are part
# of the standard library but need the platform thread library linked in.
project(memmodel CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_compile_options(-Wall -Wextra)

find_package(Threads REQUIRED)

add_executable(memmodel src/main.cpp)
target_link_libraries(memmodel PRIVATE Threads::Threads)
