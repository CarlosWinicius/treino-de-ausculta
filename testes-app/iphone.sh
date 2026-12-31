#!/usr/bin/env bash
set -ux
mkdir -p telas
ID=$(xcrun simctl list devices available | grep -E "iPhone 1[78] " | head -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" /tmp/dd/Build/Products/Release-iphonesimulator/App.app
export MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
(cd telas && ~/.maestro/bin/maestro --device "$ID" test --debug-output ../maestro ../testes-app/fluxo.yaml); r=$?
xcrun simctl io "$ID" screenshot telas/99-fim.png
exit $r
