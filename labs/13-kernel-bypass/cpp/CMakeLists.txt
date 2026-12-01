cmake_minimum_required(VERSION 3.16)
project(ringpath CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(ringpath src/main.cpp)
target_compile_options(ringpath PRIVATE -Wall -Wextra)
