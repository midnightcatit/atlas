cmake_minimum_required(VERSION 3.16)
project(security_and_cryptography CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_compile_options(-Wall -Wextra)

add_executable(security_and_cryptography src/main.cpp)
