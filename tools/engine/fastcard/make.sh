#!/bin/sh
# A copy of the test browser whose WebGPU runs on Mesa's software card (lavapipe) in place of SwiftShader: about five times faster here.
#   sh tools/engine/fastcard/make.sh <new folder>     then: bench.ts open --exe=<folder>/chrome-headless-shell.real
# For this container's tests only, never shipped. The page's own compositor keeps SwiftShader (it fails on lavapipe). Chromium accepts no other
# software card for WebGPU, so shim.c passes every call on and reports SwiftShader's name.
set -e
[ -n "$1" ] && [ ! -e "$1" ] || { echo "give a new folder"; exit 2; }
[ -e /usr/lib/x86_64-linux-gnu/libvulkan_lvp.so ] && [ -e /usr/include/vulkan/vulkan.h ] || { apt-get update -qq; apt-get install -y -qq mesa-vulkan-drivers libvulkan-dev; }
from=$(dirname "$(ls /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)")
cp -r "$from" "$1"; mv "$1/libvk_swiftshader.so" "$1/libvk_ss_orig.so"; sed -i 's/libvk_swiftshader.so/libvk_ss_orig.so/' "$1/vk_swiftshader_icd.json"
gcc -shared -fPIC -O2 -o "$1/libvk_swiftshader.so" "$(dirname "$0")/shim.c" -ldl
