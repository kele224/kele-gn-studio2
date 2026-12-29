cmake_minimum_required(VERSION 3.22.1)
project(kg_native LANGUAGES CXX)

add_library(kg_native SHARED native-lib.cpp)
target_compile_features(kg_native PRIVATE cxx_std_17)
