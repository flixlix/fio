set -u
root=$(git rev-parse --show-toplevel)
xcodebuild test-without-building -project Fio.xcodeproj -scheme Persona -destination "id=$SIM" -derivedDataPath /tmp/dd CODE_SIGNING_ALLOWED=NO > /tmp/persona/test.log 2>&1 &
test=$!

url=$(git -C "$root" remote get-url origin)
header=$(git -C "$root" config --get-all http.https://github.com/.extraheader || git -C "$root" config --includes --get-all http.https://github.com/.extraheader)
mkdir /tmp/out && cd /tmp/out && git init -q
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git config http.https://github.com/.extraheader "$header"
git remote add origin "$url"

publish() {
  for _ in $(seq 240); do
    [ -f "/tmp/persona/shot-$1.png" ] && break
    kill -0 $test 2>/dev/null || return 1
    sleep 0.25
  done
  [ -f "/tmp/persona/shot-$1.png" ] || return 1
  rm -f shot-*.jpg
  sips -Z 1000 -s format jpeg -s formatOptions 85 "/tmp/persona/shot-$1.png" --out "shot-$1.jpg" > /dev/null
  git add -A && git commit -q --amend -m "shot $1" 2>/dev/null || git commit -q -m "shot $1"
  git push -qf origin "HEAD:refs/heads/sim/$DEVICE-out"
}

publish 0 || { tail -40 /tmp/persona/test.log; exit 1; }
last=0
quiet=0
while kill -0 $test 2>/dev/null && [ $quiet -lt 1500 ]; do
  if git fetch -q --depth 1 origin "+refs/heads/sim/$DEVICE-in:refs/remotes/in" 2>/dev/null; then
    n=$(git show refs/remotes/in:n 2>/dev/null)
    if [ -n "$n" ] && [ "$n" != "$last" ] && [ "$(git show refs/remotes/in:run)" = "$GITHUB_RUN_ID" ]; then
      git show refs/remotes/in:step.json > /tmp/persona/next && mv /tmp/persona/next /tmp/persona/step.json
      last=$n
      quiet=0
      grep -q '"quit"' /tmp/persona/step.json && break
      publish "$n" || break
      continue
    fi
  fi
  quiet=$((quiet + 1))
  sleep 1
done
sleep 3
kill $test 2>/dev/null
exit 0
