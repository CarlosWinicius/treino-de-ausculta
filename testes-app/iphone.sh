#!/usr/bin/env bash
set -ux
mkdir -p telas
ID=$(xcrun simctl list devices available | grep -E "iPhone 1[78] " | head -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" /tmp/dd/Build/Products/Release-iphonesimulator/App.app
xcrun simctl launch "$ID" br.com.wita.ausculta
sleep 20
xcrun simctl io "$ID" screenshot telas/00-abertura.png
export MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
(cd telas && ~/.maestro/bin/maestro --device "$ID" test --debug-output ../maestro ../testes-app/fluxo.yaml); r=$?
find maestro ~/.maestro/tests -name "*.png" -exec cp {} telas/ \; 2>/dev/null
xcrun simctl io "$ID" screenshot telas/99-fim.png
exit $r
