#!/usr/bin/env bash
# Installs the built app on the running emulator, opens it, and checks that it is still alive after 45 seconds.
# Prints the crash lines of the phone log if it died. Used by the "launch test" workflow.
set -u
PKG=com.anosswb.dinkline
APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
echo "Installing $APK"
# The size of the app's code (DEX). Google Play asks for shrinking above 10 MB.
unzip -l "$APK" | awk '$4 ~ /^classes[0-9]*\.dex$/ { total += $1; n += 1 } END { printf "==== DEX: %d files, %.1f MB ====\n", n, total / 1000000 }'
# Reads the screen into /sdcard/ui.xml. uiautomator fails while something on screen is still moving and keeps
# the OLD file, so the file is removed first: a failed read is then empty, never an earlier screen.
dump() {
  local try OUT
  for try in 1 2 3 4 5 6 7 8; do
    adb shell rm -f /sdcard/ui.xml
    OUT=$(adb shell uiautomator dump /sdcard/ui.xml 2>&1 | tr -d '\r')
    case "$OUT" in *"dumped to"*) return 0 ;; esac
    echo "screen read $try failed: $OUT"
    sleep 2
  done
  return 1
}
adb install -r "$APK" || exit 1
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1
sleep 45
PID=$(adb shell pidof "$PKG" | tr -d '\r' || true)
adb logcat -d -v brief > logcat.txt
adb exec-out screencap -p > screen.png || true
echo "==== app process after 45 seconds: '${PID}' ===="
echo "==== crash and error lines ===="
grep -n -E "FATAL|AndroidRuntime|ReactNativeJS|SoLoader|UnsatisfiedLink|libc    :|DEBUG   :|ExpoModulesCore|\[ads\]|$PKG" logcat.txt | grep -v -E "^[0-9]+:[VDI]/(ActivityTaskManager|WindowManager|PackageManager|installd|Zygote)" | head -220
# A crash inside native code leaves a "tombstone" in the log: print all of it, with the reason and the call stack.
echo "==== native crash report (empty when there was none) ===="
grep -E "^F/|^A/|Abort message|JNI DETECTED|signal [0-9]+ \(SIG" logcat.txt | cut -c1-260 | head -120
# What is written on the screen. The Courts screen ("OPEN PLAY") must be there, not a blank or an error screen.
dump || true
adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o 'text="[^"]\{1,80\}"' | head -40 > screen-text.txt || true
echo "==== words on the screen ===="
cat screen-text.txt
if [ -z "$PID" ]; then
  echo "==== THE APP DIED ===="
  exit 1
fi
# Tap the first thing on screen whose text matches $1. Reads a fresh screen dump; tries 6 times
# (the dump can fail while an animation runs). Prints the words it saw when it gives up.
tap_text() {
  local B=""
  for try in 1 2 3 4 5 6; do
    dump
    B=$(adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o "text=\"$1[^\"]*\"[^>]*bounds=\"\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]\"" | grep -o '\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]' | head -1)
    [ -n "$B" ] && break
    sleep 2
  done
  if [ -z "$B" ]; then
    echo "---- words seen while looking for '$1' ----"
    adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o 'text="[^"]\{1,80\}"' | head -30
    return 1
  fi
  # "[x1,y1][x2,y2]": every non-digit becomes a space (deleting the brackets would glue y1 to x2).
  read X1 Y1 X2 Y2 <<<"$(echo "$B" | tr -c '0-9\n' ' ')"
  echo "tap '$1' at $B"
  # A held press (150 ms) instead of a 0 ms tap: on the slow emulator React Native can miss a 0 ms tap.
  local X=$(( (X1 + X2) / 2 )) Y=$(( (Y1 + Y2) / 2 ))
  adb shell input swipe $X $Y $X $Y 150
}
# A fresh install opens the first-run guide: check it is there, then Skip and Start to reach the courts.
if grep -q "Add everyone who is here" screen-text.txt; then
  echo "==== THE GUIDE IS ON THE SCREEN ===="
  # Walk through the pages like a person: tap Next until Start shows, then Start.
  STARTED=""
  for page in 1 2 3 4 5 6 7; do
    dump || true
    if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q 'text="Start'; then
      tap_text "Start" && STARTED=yes
      break
    fi
    tap_text "Next" || true
    sleep 3
    # If the tap did not move the page, swipe left like a thumb would.
    dump || true
    echo "---- page $page, words now ----"
    adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o 'text="[^"]\{1,60\}"' | head -12
    adb exec-out screencap -p > "guide-$page.png" || true
    SIZE=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
    W=${SIZE%x*}; H=${SIZE#*x}
    adb shell input swipe $(( W * 8 / 10 )) $(( H / 2 )) $(( W * 2 / 10 )) $(( H / 2 )) 250
    sleep 2
  done
  [ -z "$STARTED" ] && { echo "==== COULD NOT REACH START ===="; exit 1; }
  sleep 5
  # Still on the last page (the court setup)? Press Start again, up to 3 times.
  for again in 1 2 3; do
    dump || true
    adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q 'text="Set up your courts"' || break
    echo "---- still on the setup page, pressing Start again ($again) ----"
    tap_text "Start" || true
    sleep 4
  done
  dump || true
  adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o 'text="[^"]\{1,80\}"' | head -40 > screen-text.txt || true
  echo "==== words on the screen after the guide ===="
  cat screen-text.txt
  tap_text "Done" || true
  sleep 2
  dump || true
fi
if ! grep -q -i "open play" screen-text.txt; then
  echo "==== THE APP IS OPEN BUT THE COURTS SCREEN IS NOT ON THE SCREEN ===="
  exit 1
fi
echo "==== THE APP IS RUNNING AND SHOWS THE COURTS SCREEN ===="
# Second step: play one game. The first game that ends is what starts the ads library (test ads).
tap_text "Add players" || true
sleep 2
for name in Al Bo Cy Di; do
  adb shell input text "$name"
  adb shell input keyevent 66
  sleep 1
done
tap_text "Done" || { echo "==== NO DONE BUTTON ===="; exit 1; }
sleep 3
# A keyboard that covers the add bar turns the tap on Done into a typed letter ("K AL").
dump || true
if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q -E 'text="K AL|text="KAL'; then
  echo "==== THE KEYBOARD COVERS THE ADD BAR ===="
  exit 1
fi
tap_text "Start game" || { echo "==== NO START GAME BUTTON ===="; exit 1; }
sleep 3
# A live court keeps moving (the pulsing dot), so the screen often cannot be read. The button then is where it
# always is on this 320x640 emulator. If that misses, the winner step below fails.
tap_text "Game over" || adb shell input swipe 224 360 224 360 150
sleep 2
# If that tap opened the court's sheet (the card is a different height), use the button on the sheet.
dump || true
adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q 'Who won' || tap_text "Game over" || true
sleep 2
tap_text "CY &amp;" || { echo "==== NO WINNER BUTTON ===="; exit 1; }
sleep 30
# When the screen reads were slow the game lasted over 3 minutes, so the after-game test ad shows. Close it.
for try in 1 2 3; do
  dump || true
  adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q -E 'Test Ad|Creative Preview' || break
  echo "==== A TEST AD IS ON THE SCREEN, closing it ($try) ===="
  adb shell input keyevent 4
  sleep 8
done
# Third step: open the Players tab and check the app is still alive 25 seconds later.
tap_text "Players" || { echo "==== COULD NOT FIND THE PLAYERS TAB ===="; exit 1; }
sleep 25
PID2=$(adb shell pidof "$PKG" | tr -d '\r' || true)
adb logcat -d -v brief > logcat2.txt
adb exec-out screencap -p > screen-players.png || true
echo "==== ads lines after opening Players ===="
grep -E "\[ads\]|Ads|FATAL|AndroidRuntime" logcat2.txt | grep -v -E "^[VD]/" | head -40
if [ -z "$PID2" ]; then
  echo "==== THE APP DIED AFTER OPENING PLAYERS ===="
  exit 1
fi
if ! grep -q "\[ads\] started" logcat2.txt; then
  echo "==== THE ADS LIBRARY DID NOT START ===="
  grep -E "ReactNativeJS|Ads" logcat2.txt | tail -30
  exit 1
fi
echo "==== ADS STARTED, PLAYERS TAB OPEN, APP STILL RUNNING ===="
