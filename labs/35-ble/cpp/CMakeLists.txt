cmake_minimum_required(VERSION 3.16)
project(ble CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(ble src/main.cpp)
target_compile_options(ble PRIVATE -Wall -Wextra)
