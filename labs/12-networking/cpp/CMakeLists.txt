cmake_minimum_required(VERSION 3.16)
project(netlab CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(netlab src/main.cpp)
target_compile_options(netlab PRIVATE -Wall -Wextra)

# The loopback echo runs the server on its own thread.
find_package(Threads REQUIRED)
target_link_libraries(netlab PRIVATE Threads::Threads)
