cmake_minimum_required(VERSION 3.16)
project(signals CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(signals src/main.cpp)
target_compile_options(signals PRIVATE -Wall -Wextra)
