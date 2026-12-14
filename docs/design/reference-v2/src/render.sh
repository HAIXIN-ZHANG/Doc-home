#!/bin/zsh
# Renders html/*.html to png/*.png at 2x with Chrome headless.
set -e
D=${0:A:h:h}
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p $D/png
node $D/src/build.mjs
for f in $D/html/*.html; do
  n=${f:t:r}
  if [[ $n == 04?-* ]]; then size=390,844; else size=1440,900; fi
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --virtual-time-budget=4000 --window-size=$size --screenshot=$D/png/$n.png "file://$f" >/dev/null 2>&1
  echo "rendered $n"
done
