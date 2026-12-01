cmake_minimum_required(VERSION 3.16)
project(measuring_time CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(measuring_time src/main.cpp)
target_compile_options(measuring_time PRIVATE -Wall -Wextra)
