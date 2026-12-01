#!/bin/sh
# Syntaxprüfung aller Module (als .mjs, sonst übersieht node Modulfehler)
cd "$(dirname "$0")/.."
fail=0
for f in $(find src -name '*.js'); do
  cp "$f" /tmp/_chk.mjs
  node --check /tmp/_chk.mjs 2>/tmp/_chk.err || { echo "FEHLER: $f"; cat /tmp/_chk.err | head -5; fail=1; }
done
[ $fail -eq 0 ] && echo "Syntax ok"
