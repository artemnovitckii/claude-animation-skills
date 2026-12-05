#!/usr/bin/env bash
# Storyboard stills for WHAT IF THE MOON DISAPPEARED OVERNIGHT? (mo_01..mo_NN.png at the repo root).
set -e
cd "$(dirname "$0")"
SYS="$(cd ../.. && pwd)/.work/sysroot"
export LD_LIBRARY_PATH="$SYS/usr/lib/x86_64-linux-gnu:$SYS/lib/x86_64-linux-gnu:$SYS/usr/lib"
export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1
[ -e node_modules ] || ln -s ../../kit/node_modules node_modules
node render.mjs "$@"
