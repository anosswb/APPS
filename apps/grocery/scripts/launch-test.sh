#!/usr/bin/env bash
# Installs the built app on the running emulator, opens it, and checks that it is still alive after 45 seconds.
# Prints the crash lines and the native crash report if it died. Used by the "launch test" workflow.
set -u
PKG=com.anosswb.snag
APK=$(ls android/app/build/outputs/apk/release/*.apk | head -1)
echo "Installing $APK"
adb install -r "$APK" || exit 1
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1
sleep 45
PID=$(adb shell pidof "$PKG" | tr -d '\r' || true)
adb logcat -d -v brief > logcat.txt
adb exec-out screencap -p > screen.png || true
echo "==== app process after 45 seconds: '${PID}' ===="
echo "==== crash and error lines ===="
grep -n -E "FATAL|AndroidRuntime|ReactNativeJS|SoLoader|UnsatisfiedLink|ExpoModulesCore|\[data\]|$PKG" logcat.txt | grep -v -E "^[0-9]+:[VDI]/(ActivityTaskManager|WindowManager|PackageManager|installd|Zygote)" | head -200
echo "==== native crash report (empty when there was none) ===="
grep -E "^F/|^A/|Abort message|JNI DETECTED|signal [0-9]+ \(SIG" logcat.txt | cut -c1-260 | head -120
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
adb shell cat /sdcard/ui.xml 2>/dev/null | grep -o 'text="[^"]\{1,80\}"' | head -40 > screen-text.txt || true
echo "==== words on the screen ===="
cat screen-text.txt
if [ -z "$PID" ]; then echo "==== THE APP DIED ===="; exit 1; fi
if [ ! -s screen-text.txt ]; then echo "==== THE APP IS OPEN BUT NO WORDS ARE ON THE SCREEN ===="; exit 1; fi
echo "==== THE APP IS RUNNING ===="
