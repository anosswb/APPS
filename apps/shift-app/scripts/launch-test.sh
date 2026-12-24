#!/usr/bin/env bash
# Installs the built app on the running emulator and uses it: first pages, all four tabs, then again on a
# 360-wide screen with the largest text. Fails if the app dies or an expected word is not on the screen.
set -u
PKG=com.anosswb.shiftapp
APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
OUT=launch
mkdir -p "$OUT"

dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml 2>/dev/null > "$OUT/ui.xml"; }
shot() { adb exec-out screencap -p > "$OUT/$1.png" || true; }
alive() { [ -n "$(adb shell pidof "$PKG" | tr -d '\r')" ]; }

fail() {
  echo "==== FAILED: $1 ===="
  shot failed; cp "$OUT/ui.xml" "$OUT/failed.xml" 2>/dev/null
  adb logcat -d -v brief > "$OUT/logcat.txt"
  grep -n -E "FATAL|AndroidRuntime|ReactNativeJS|SoLoader|UnsatisfiedLink|DEBUG   :|ExpoModulesCore|Abort message" "$OUT/logcat.txt" | cut -c1-260 | head -150
  echo "==== words on the screen ===="; grep -o 'text="[^"]\{1,80\}"' "$OUT/ui.xml" | head -60
  exit 1
}

# Waits until the words are on the screen (as text or as the label of a button).
see() {
  for _ in $(seq 1 20); do
    dump
    grep -q -F "$1" "$OUT/ui.xml" && return 0
    if grep -q "responding" "$OUT/ui.xml" && ! grep -q "Shift app isn" "$OUT/ui.xml"; then
      adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
    fi
    alive || fail "the app died while waiting for '$1'"
    sleep 2
  done
  fail "'$1' is not on the screen"
}

# Taps the middle of the first thing whose text or label is exactly $1.
tap() {
  see "$1"
  local xy
  xy=$(python3 - "$1" "$OUT/ui.xml" <<'PY'
import re, sys
import xml.etree.ElementTree as ET
word, path = sys.argv[1], sys.argv[2]
for n in ET.parse(path).iter('node'):
    if word in (n.get('text'), n.get('content-desc')):
        a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
        if c > a and d > b:
            print((a + c) // 2, (b + d) // 2)
            break
PY
)
  [ -n "$xy" ] || fail "cannot tap '$1'"
  adb shell input tap $xy
  sleep 2
}

# Taps the first button whose label ends with $1 (day cells: "Thursday 24, not known yet").
tap_end() {
  see "$1"
  local label
  label=$(grep -o "content-desc=\"[^\"]*$1\"" "$OUT/ui.xml" | head -1 | cut -d'"' -f2)
  [ -n "$label" ] || fail "no button ends with '$1'"
  tap "$label"
}

start() { adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }

# A slow emulator often shows "Pixel Launcher isn't responding" over the app. Hide such system boxes;
# our own app not responding is still caught from the phone log at the end.
adb shell settings put global hide_error_dialogs 1
adb shell input keyevent KEYCODE_HOME
sleep 20

echo "Installing $APK"
adb install -r "$APK" || exit 1
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS
adb logcat -c

start
see "Set up my shifts"; shot 1-welcome
tap "Set up my shifts"
tap "Factory or plant"
tap "12 hours"
tap "Last minute"
tap "Checking my pay is right"
tap "Next"
see "Here is your setup"; shot 2-result
tap "Continue"
see "Continue free"; shot 3-plus
tap "Continue free"
see "NEXT REST"; shot 4-today
# Two work days, then the two notes: the phone must end up with alarms scheduled for the app.
tap_end ", not known yet"
tap_end ", not known yet"
adb shell input swipe 500 1800 500 500 300; sleep 2
tap "Turn on"
sleep 5
ALARMS=$(adb shell dumpsys alarm | grep -c "$PKG")
echo "==== alarm lines for the app: $ALARMS ===="
[ "$ALARMS" -gt 0 ] || fail "no note was scheduled"
tap "Calendar"; see "1 tap = work day"; sleep 5; shot 5-calendar
tap "My day"; see "Wake up"; shot 6-my-day
tap "Pay"; see "Clock in now"; sleep 5; shot 7-pay
tap "Clock in now"; see "Clock out now"
alive || fail "the app died"

echo "==== now 360 wide with the largest text ===="
adb shell am force-stop "$PKG"
adb shell wm size 1080x2340
adb shell wm density 480
adb shell settings put system font_scale 2.0
sleep 5
start
see "NEXT REST"; shot 8-small-today
tap "Calendar"; see "1 tap = work day"; shot 9-small-calendar
tap "My day"; see "Wake up"; shot 10-small-my-day
tap "Pay"; see "Clock out now"; shot 11-small-pay
alive || fail "the app died"

adb logcat -d -v brief > "$OUT/logcat.txt"
echo "==== ads, work manager, widget lines ===="
grep -E "Ads *\(|/Ads |Banner did not load|WM-|WorkManager|MobileAds|NextRest|AndroidWidget" "$OUT/logcat.txt" | cut -c1-220 | head -30
# Signs that shrinking removed something that is looked up by name.
if grep -E "ClassNotFoundException|NoSuchMethodError|NoSuchFieldError|Failed to create an instance of|Missing class" "$OUT/logcat.txt" | grep -E "$PKG|androidx|expo|reactnative|com.google.android.gms" | cut -c1-260 | head -10 | grep .; then fail "something was removed by shrinking"; fi
if grep -E "FATAL EXCEPTION" -A 3 "$OUT/logcat.txt" | grep -q "$PKG"; then fail "a crash is in the phone log"; fi
if grep -q "ANR in $PKG" "$OUT/logcat.txt"; then fail "the app stopped responding"; fi
echo "==== THE APP RUNS: first pages, four tabs, small screen with the largest text ===="
