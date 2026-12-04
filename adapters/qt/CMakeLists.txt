cmake_minimum_required(VERSION 3.21)
project(omarchy-theme-qt LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)

if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

find_package(Qt6 REQUIRED COMPONENTS Core Gui Qml Quick Test)

add_library(omarchy-theme-qt STATIC
  src/theme.cpp
  src/theme.h
)
target_include_directories(omarchy-theme-qt PUBLIC
  ${CMAKE_CURRENT_SOURCE_DIR}/src
)
target_link_libraries(omarchy-theme-qt PUBLIC
  Qt6::Core
  Qt6::Gui
  Qt6::Qml
  Qt6::Quick
)
target_compile_options(omarchy-theme-qt PUBLIC -Wall -Wextra)

enable_testing()
add_executable(theme_tests tests/theme_tests.cpp)
target_link_libraries(theme_tests PRIVATE
  omarchy-theme-qt
  Qt6::Test
)
add_test(NAME theme_tests COMMAND theme_tests)
set_tests_properties(theme_tests PROPERTIES ENVIRONMENT QT_QPA_PLATFORM=offscreen)
