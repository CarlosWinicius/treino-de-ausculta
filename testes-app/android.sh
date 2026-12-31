#!/usr/bin/env bash
set -ux
mkdir -p telas
adb install /tmp/teste.apk
adb shell dumpsys package com.google.android.webview | grep versionName | head -2
(cd telas && ~/.maestro/bin/maestro test --debug-output ../maestro ../testes-app/fluxo.yaml); r=$?
find maestro ~/.maestro/tests -name "*.png" -exec cp {} telas/ \; 2>/dev/null
adb exec-out screencap -p > telas/99-fim.png
adb logcat -d | grep -iE "capacitor|chromium|AndroidRuntime" | tail -200 > telas/registro.txt
exit $r
