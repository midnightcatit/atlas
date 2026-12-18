cmake_minimum_required(VERSION 3.16)
project(minicomp CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(minicomp src/main.cpp)
target_compile_options(minicomp PRIVATE -Wall -Wextra)
