cmake_minimum_required(VERSION 3.16)
project(trading_path CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(trading_path src/main.cpp)
target_compile_options(trading_path PRIVATE -Wall -Wextra)
