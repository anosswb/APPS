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

# 10 in the morning, in the middle of a 6 AM - 6 PM shift, whatever the time is on the build machine.
adb root >/dev/null; adb wait-for-device; sleep 3
adb shell settings put global auto_time 0
adb shell "date -u $(date -u +%m%d)1000$(date -u +%Y).00" >/dev/null

back() { adb shell input keyevent KEYCODE_BACK; sleep 2; }
# The phone's share screen must open, and the file ($1) must be on disk with real content (at least $2 bytes).
shared() {
  sleep 5
  adb shell dumpsys activity activities | grep -q -i chooser || fail "the share screen did not open for $1"
  local n
  n=$(adb shell "stat -c %s /data/data/$PKG/cache/$1" 2>/dev/null | sort -n | tail -1 | tr -d '\r')
  echo "==== $1: ${n:-0} bytes ===="
  [ "${n:-0}" -ge "$2" ] || fail "$1 is empty or missing"
  back
}

start
see "Set up my shifts"; shot 01-welcome
tap "Set up my shifts"
tap "Factory or plant"
tap "12 hours"
tap "Last minute"
tap "Checking my pay is right"
tap "Next"
tap "Hourly rate"; adb shell input text 23.5; adb shell input keyevent KEYCODE_ENTER; sleep 2
tap "Next"
see "Here is your setup"; shot 02-result
tap "Continue"
see "Continue free"; shot 03-plus
tap "Continue free"
see "Are you working today?"; shot 04-today-empty

# A pattern fills the calendar.
tap "Calendar"
tap "Pattern"
tap "4 on, 4 off, days. Four 12-hour days, then four days off."
shot 05-pattern
tap "Use this pattern"
see "Mark days"; sleep 6; shot 06-calendar
tap "Year"; sleep 3; shot 07-year
tap "Month"
tap "Share"; see "Send the picture"; shot 08-share
tap "Send the picture"; shared "*.png" 10000
back

# Clock in, and the money counts.
tap "Today"
tap "I started at 6:00 AM"
see "ON THE CLOCK"; shot 09-live
ONE=$(grep -o 'text="\$[0-9.,]*"' "$OUT/ui.xml" | head -1); sleep 12; dump
TWO=$(grep -o 'text="\$[0-9.,]*"' "$OUT/ui.xml" | head -1)
echo "==== the counter: $ONE then $TWO ===="
[ -n "$ONE" ] && [ "$ONE" != "$TWO" ] || fail "the money does not count"

# Notes on the phone and a backup file.
tap "Settings"; see "MY SHIFTS"; shot 10-settings
adb shell input swipe 500 1800 500 900 400; sleep 2
tap "The evening before"
sleep 4
ALARMS=$(adb shell dumpsys alarm | grep -c "$PKG")
echo "==== alarm lines for the app: $ALARMS ===="
[ "$ALARMS" -gt 0 ] || fail "no note was scheduled"
for _ in 1 2 3 4 5; do dump; grep -q -F "Save a backup" "$OUT/ui.xml" && break; adb shell input swipe 500 1800 500 1100 400; sleep 2; done
tap "Save a backup"; shared "shift-app-backup-*.json" 500
back
see "ON THE CLOCK"

tap "My day"; see "Clock out"; shot 11-my-day
tap "Pay"; see "THIS WEEK"; sleep 5; shot 12-pay
tap "MY PAY NUMBERS"; see "Unpaid lunch"; shot 13-numbers; back
alive || fail "the app died"

echo "==== now 360 wide with the largest text ===="
adb shell am force-stop "$PKG"
adb shell wm size 1080x2340
adb shell wm density 480
adb shell settings put system font_scale 2.0
sleep 5
start
see "ON THE CLOCK"; shot 14-small-today
tap "Calendar"; see "Mark days"; shot 15-small-calendar
tap "My day"; see "Clock in"; shot 16-small-my-day
tap "Pay"; see "THIS WEEK"; shot 17-small-pay
alive || fail "the app died"

adb logcat -d -v brief > "$OUT/logcat.txt"
grep -E "Could not|failed|TypeError|ReferenceError" "$OUT/logcat.txt" | grep ReactNativeJS | cut -c1-240 | head -20
echo "==== ads, work manager, widget lines ===="
grep -E "Ads *\(|/Ads |Banner did not load|WM-|WorkManager|MobileAds|NextRest|AndroidWidget" "$OUT/logcat.txt" | cut -c1-220 | head -30
# Signs that shrinking removed something that is looked up by name.
if grep -E "ClassNotFoundException|NoSuchMethodError|NoSuchFieldError|Failed to create an instance of|Missing class" "$OUT/logcat.txt" | grep -E "$PKG|androidx|expo|reactnative|com.google.android.gms" | cut -c1-260 | head -10 | grep .; then fail "something was removed by shrinking"; fi
if grep -E "FATAL EXCEPTION" -A 3 "$OUT/logcat.txt" | grep -q "$PKG"; then fail "a crash is in the phone log"; fi
if grep -q "ANR in $PKG" "$OUT/logcat.txt"; then fail "the app stopped responding"; fi
echo "==== THE APP RUNS: first pages, four tabs, small screen with the largest text ===="
