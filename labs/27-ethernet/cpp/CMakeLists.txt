cmake_minimum_required(VERSION 3.16)
project(ethernet CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(ethernet src/main.cpp)
target_compile_options(ethernet PRIVATE -Wall -Wextra)
