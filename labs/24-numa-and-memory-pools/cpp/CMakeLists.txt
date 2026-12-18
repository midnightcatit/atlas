cmake_minimum_required(VERSION 3.16)
project(numa_memory_pools CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(numa_memory_pools src/main.cpp)
target_compile_options(numa_memory_pools PRIVATE -Wall -Wextra)
