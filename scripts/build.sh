#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export BLOOD_TOOLCHAIN=local BLOOD_TOOLCHAIN_AUTO=0
case "$(blood --version)" in "blood 0.0.30 "*) ;; *) echo 'Blood 0.0.30 required' >&2; exit 1;; esac
blood check
blood test
blood build personal_os --target wasm32-unknown-unknown --emit cdylib -o web/core.wasm
node scripts/build-preview.mjs
node --test scripts/*.test.mjs
