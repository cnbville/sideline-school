#!/bin/bash
# older.sh [2.46|2.44|2.40] <command>: runs a command with an older WebKit for Linux in the place of the installed one, for this command only.
# 2.46 is from December 2024, the time of macOS 15.2, 2.44 from spring 2024, and 2.40 from August 2023, the time of macOS 13 with Safari 16.6. So it shows
# whether the school works on a Mac that is not up to date.
# It draws like Linux, not like a Mac: what a Mac paints differently, only mac/painted.py can show.
#   tools/older.sh xvfb-run -a node tools/t/webkit.js site
# Needs Ubuntu 24.04, root and the package webkit2gtk-driver. The old packages come from Ubuntu's archive, once, into the folder OLDER (about 150 MB).
set -e; V=2.46; case "$1" in 2.46|2.44|2.40) V=$1; shift;; esac
D=${OLDER:-$HOME/.cache/older-webkit}/$V L=usr/lib/x86_64-linux-gnu; [ $V = 2.40 ] && DAY=20230915 || DAY=20241215
if [ ! -e "$D/ready" ]; then
  mkdir -p "$D/get"
  while read -r v sum file; do
    case "$v $V" in "$V $V"|"2.4x 2.44"|"2.4x 2.46") ;; *) continue;; esac
    f="$D/get/${file##*/}"; curl -fsS -m 300 -o "$f" "https://snapshot.ubuntu.com/ubuntu/${DAY}T000000Z/pool/$file"; echo "$sum  $f" | sha256sum -c --quiet; dpkg-deb -x "$f" "$D"
  done <<'LIST'
2.46 31bfbe866c64fe57b4215b8e874a6700f862977c6669cbdbc64ebfe47473295e main/w/webkit2gtk/libjavascriptcoregtk-4.1-0_2.46.4-0ubuntu0.24.04.1_amd64.deb
2.46 dd2d49f58e90b26b54340a469ad7f064617ddfa3c610101d0a1442d77b8b77cb main/w/webkit2gtk/libwebkit2gtk-4.1-0_2.46.4-0ubuntu0.24.04.1_amd64.deb
2.46 ca4115da6516701b55f53d82c2234723cc61c36c9e207c4ec95bca370ca6be53 universe/w/webkit2gtk/webkit2gtk-driver_2.46.4-0ubuntu0.24.04.1_amd64.deb
2.44 ec67d8f867af0201bf94fe3b5588f7cc76a05337003a38b4fa449ff606a7987d main/w/webkit2gtk/libjavascriptcoregtk-4.1-0_2.44.0-2_amd64.deb
2.44 ee364c13d5f53348941aa9a485d89fa4d8573b55476f750b88ed521d9860a57f main/w/webkit2gtk/libwebkit2gtk-4.1-0_2.44.0-2_amd64.deb
2.44 7c43dcd5457b896fe1095608b525e7f4b0648e0dd9edd3dda9550727d95561f7 universe/w/webkit2gtk/webkit2gtk-driver_2.44.0-2_amd64.deb
2.4x e23a6287ff611ff60a5a598de21f8f60f6236b6ad9443376318e6cc7914219c1 main/w/woff2/libwoff1_1.0.2-2build1_amd64.deb
2.40 a9e3091a379376fe5b092f1d04bb8dd934aca79f7249e70cdff8bde3b22af1bb main/w/webkit2gtk/libjavascriptcoregtk-4.1-0_2.40.5-0ubuntu0.22.04.1_amd64.deb
2.40 75a39a992cc6bef91f8270f050d4b9e160897f7c632319ebf8b028d01f1d4fb0 universe/w/webkit2gtk/libwebkit2gtk-4.1-0_2.40.5-0ubuntu0.22.04.1_amd64.deb
2.40 c7eb01178d35268ac70e0e6c0874ed16a2af3ab186e24a416c7acff913737974 universe/w/webkit2gtk/webkit2gtk-driver_2.40.5-0ubuntu0.22.04.1_amd64.deb
2.40 58a154f6307289813da2276f900498ef536ae7c0522d2cf31a3c3c5cf62dfd9a main/i/icu/libicu70_70.1-2_amd64.deb
2.40 383ce3c2d844df3e672b3fd0c5f18b6155e1d05416cd451ff449600263e465dd main/w/woff2/libwoff1_1.0.2-1build4_amd64.deb
2.40 c1bf99085f5909784a85203a5905ff0b8fa016386f27f6f48cc09e651c72c5b0 main/libw/libwpe/libwpe-1.0-1_1.14.0-0ubuntu0.22.04.1_amd64.deb
2.40 02799c0c40a8140269cf95e66eadb4a05c782359e02264ac7f92e7fde862ebff main/w/wpebackend-fdo/libwpebackend-fdo-1.0-1_1.14.2-0ubuntu0.22.04.1_amd64.deb
LIST
  touch "$D/ready"
fi
export LD_LIBRARY_PATH="$D/$L" PATH="$D/usr/bin:$PATH" OLDER_WEBKIT="$D/$L/webkit2gtk-4.1"
exec unshare -m bash -c 'mount --bind "$OLDER_WEBKIT" /usr/lib/x86_64-linux-gnu/webkit2gtk-4.1 && exec "$@"' _ "$@"
