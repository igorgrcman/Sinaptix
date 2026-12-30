#!/bin/sh
set -eu
umask 077
tmp=$(mktemp -d)
export HOME="$tmp/Pilot User"
mkdir -p "$HOME" "$tmp/kit/app"
cp install.sh install.cjs "$tmp/kit/"
cp -R app/core "$tmp/kit/app/"
cd "$tmp/kit"
for f in hook.cjs server.cjs index.html sinaptix.cjs private.json
do
 printf '%s\n' "$f" >"app/$f"
done
dest="$HOME/Sinaptix-Alpha02"
ln -s "$HOME" "$dest"
if sh install.sh; then exit 1; fi
mv "$dest" "$tmp/old-link"
mv app/index.html "$tmp/original"
if sh install.sh; then exit 1; fi
test ! -e "$dest"
ln -s "$tmp/original" app/index.html
if sh install.sh; then exit 1; fi
test ! -e "$dest"
mv app/index.html "$tmp/linked-source"
cp "$tmp/original" app/index.html
sh install.sh
test ! -e "$dest/private.json"
for f in hook.cjs server.cjs index.html sinaptix.cjs
do
 cmp "app/$f" "$dest/$f"
done
printf 'changed\n' >app/index.html
if sh install.sh; then exit 1; fi
cmp "$tmp/original" "$dest/index.html"
ls -ld "$dest" "$dest"/*
echo 'PASS • missing source, symbolic links, allowlist, copy verification and refusal to overwrite'
