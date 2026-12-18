cmake_minimum_required(VERSION 3.16)

# One self-contained executable per lab. Standard library only, no external
# dependencies, so a plain g++ or clang++ with C++20 is enough.
project(number_systems CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_compile_options(-Wall -Wextra)

add_executable(number_systems src/main.cpp)
