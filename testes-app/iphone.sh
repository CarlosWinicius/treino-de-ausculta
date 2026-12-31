#!/usr/bin/env bash
# Cada passo tem limite próprio: o simulador às vezes trava na partida e seguraria o teste para sempre.
set -ux
mkdir -p telas
exec > >(tee telas/registro.txt) 2>&1
ate() { perl -e 'alarm shift; exec @ARGV' "$@"; }
manda() { date; tar czf telas-iphone.tgz telas && ate 60 gh release upload "$RASCUNHO" telas-iphone.tgz --clobber; }

ate 60 xcrun simctl list devices available | tee telas/aparelhos.txt
ID=$(grep -E "iPhone 1[78]" telas/aparelhos.txt | head -1 | grep -oE "[0-9A-F-]{36}")
ate 120 xcrun simctl boot "$ID"
ate 240 xcrun simctl bootstatus "$ID"
manda
ate 120 xcrun simctl install "$ID" /tmp/dd/Build/Products/Release-iphonesimulator/App.app
ate 120 xcrun simctl launch "$ID" br.com.wita.ausculta
sleep 20
ate 60 xcrun simctl io "$ID" screenshot telas/00-abertura.png
manda
export MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
(cd telas && ate 420 ~/.maestro/bin/maestro --device "$ID" test --debug-output ../maestro ../testes-app/fluxo.yaml); r=$?
find maestro ~/.maestro/tests -name "*.png" -exec cp {} telas/ \;
ate 60 xcrun simctl io "$ID" screenshot telas/99-fim.png
manda
exit $r
