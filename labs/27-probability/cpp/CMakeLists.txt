cmake_minimum_required(VERSION 3.16)
project(probability CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(probability src/main.cpp)
target_compile_options(probability PRIVATE -Wall -Wextra)
