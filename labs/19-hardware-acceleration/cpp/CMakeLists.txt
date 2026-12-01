cmake_minimum_required(VERSION 3.16)
project(hardware_acceleration CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(hardware_acceleration src/main.cpp)
target_compile_options(hardware_acceleration PRIVATE -Wall -Wextra)
