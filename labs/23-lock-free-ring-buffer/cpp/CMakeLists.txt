cmake_minimum_required(VERSION 3.16)
project(lock_free_ring_buffer CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_executable(lock_free_ring_buffer src/main.cpp)
target_compile_options(lock_free_ring_buffer PRIVATE -Wall -Wextra)

# A producer and a consumer thread run at once over the ring.
find_package(Threads REQUIRED)
target_link_libraries(lock_free_ring_buffer PRIVATE Threads::Threads)
