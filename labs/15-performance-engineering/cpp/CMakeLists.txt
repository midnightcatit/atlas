cmake_minimum_required(VERSION 3.16)
project(benchkit CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(benchkit src/main.cpp)
target_compile_options(benchkit PRIVATE -Wall -Wextra)

# The sharded counter hammers one atomic per thread.
find_package(Threads REQUIRED)
target_link_libraries(benchkit PRIVATE Threads::Threads)
