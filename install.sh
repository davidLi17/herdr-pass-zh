#!/bin/sh
# POSIX shell. Run after opening Herdr App once.
set -eu

activate=no
case "$*" in
  '') ;;
  --activate) activate=yes ;;
  *) printf '%s\n' 'Usage: sh install.sh [--activate]' >&2; exit 2 ;;
esac

src=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
export HERDR_APP_HOME="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
app=$HERDR_APP_HOME
command -v herdr-app >/dev/null || { echo 'herdr-app must be on PATH.' >&2; exit 1; }
for item in mods/pass-zh themes/pass-zh.json layouts/pass-zh.svg layouts/pass-zh.json; do
    if [ ! -d "$app/${item%/*}" ] || [ ! -e "$src/$item" ]; then
        echo "Missing Herdr folder or source. Check $app and $src/$item" >&2
        exit 1
    fi
    if [ -e "$app/$item" ] || [ -L "$app/$item" ]; then
        echo "Already exists, refusing to overwrite: $app/$item" >&2
        exit 1
    fi
done
if [ "$activate" = yes ]; then
    herdr-app status >/dev/null || { echo 'Open Herdr App before using --activate.' >&2; exit 1; }
fi

cp -R "$src/mods/pass-zh" "$app/mods/pass-zh"
herdr-app check "$app/mods/pass-zh"
cp "$src/themes/pass-zh.json" "$app/themes/"
cp "$src/layouts/pass-zh.svg" "$app/layouts/"
cp "$src/layouts/pass-zh.json" "$app/layouts/"
if [ "$activate" = yes ]; then
    sleep 1
    herdr-app do layout.switch --name pass-zh
    sleep 1
    herdr-app status
else
    echo 'Installed. To switch in the target window: herdr-app do layout.switch --name pass-zh'
fi
