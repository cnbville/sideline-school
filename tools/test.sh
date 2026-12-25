#!/bin/bash
# tools/test.sh [part]: runs the tests of tools/tests.txt side by side, all of them or those of one part (1 to 4).
# A test that fails gets a second try on its own, because a busy computer can be too slow for one. Needs Node and Playwright with Chromium (npm install).
cd "$(dirname "$0")/.." || exit 1
part="${1:-[0-9]}"; out="${OUT:-out/tests}"; most="${JOBS:-$(getconf _NPROCESSORS_ONLN)}"; mkdir -p "$out"; export LC_ALL=C.UTF-8
site="$PWD/site"; served() { curl -s http://localhost:8099/js/app.js | cmp -s - "$site/js/app.js"; }
if ! served; then node tools/serve.js site 8099 > "$out/server.txt" 2>&1 & server=$!; trap 'kill $server 2> /dev/null' EXIT; for _ in 1 2 3 4 5 6 7 8 9 10; do served && break; sleep .3; done; fi
served || { echo "port 8099 is taken by something else"; exit 1; }
names=(); cmds=(); while read -r p rest; do [[ "$p" == $part ]] || continue; name="${rest%% | *}"; names+=("$name"); cmds+=("${rest#* | }"); done < <(grep -E "^[0-9]" "${LIST:-tools/tests.txt}")
[ ${#names[@]} -gt 0 ] || { echo "no tests in part $part"; exit 1; }
one() { local t=$SECONDS; timeout 240 bash -c "$2" > "$out/$1.txt" 2>&1; echo $? > "$out/$1.code"; echo $((SECONDS - t)) > "$out/$1.time"; }
for i in "${!names[@]}"; do while [ "$(jobs -rp | grep -cv "^${server:-none}$")" -ge "$most" ]; do sleep .2; done; one "${names[$i]}" "${cmds[$i]}" & done
for j in $(jobs -rp); do [ "$j" = "${server:-}" ] || wait "$j"; done
bad=0
for i in "${!names[@]}"; do n="${names[$i]}"; again=""
  if [ "$(cat "$out/$n.code")" != 0 ]; then echo "---- $n failed, second try. First try:"; tail -n 12 "$out/$n.txt" | cut -c1-600; one "$n" "${cmds[$i]}"; again=" (second try)"; fi
  if [ "$(cat "$out/$n.code")" = 0 ]; then echo "ok    $n, $(cat "$out/$n.time") s$again"; else bad=$((bad + 1)); echo "WRONG $n: ${cmds[$i]}"; tail -n 40 "$out/$n.txt" | cut -c1-900; fi
done
echo "${#names[@]} tests, $bad wrong"; [ $bad = 0 ]
