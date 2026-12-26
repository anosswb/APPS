This is an Expo / React Native mobile app for iPhone and Android.

## Expo changes every release
APIs are renamed, moved or removed between SDK versions, so what you remember may be wrong. Before using an Expo or React Native API you are not sure of, read the major version of `expo` in `package.json`, then the matching docs: `https://docs.expo.dev/versions/v<major>.0.0/`. For anything else, https://docs.expo.dev/llms.txt is the index of all Expo docs.

## Commands
```bash
npx expo install <package>  # not npm install: it picks the version that fits this SDK. In cloud sessions put EXPO_OFFLINE=1 in front
npx expo start              # dev server
npx tsc --noEmit            # typecheck
npx jest                    # tests
npx expo-doctor             # dependency and config problems
```
There is no linter in this project.

## Screens and builds
- No Expo Router: screens switch in `App.tsx` (see `CLAUDE.md`).
- `ios/` and `android/` are generated and never committed or edited by hand. Configure native behaviour in `app.json` and config plugins.
- Android test builds come from the GitHub workflow in `docs/builds.md`, not from EAS. Expo Go cannot run the native modules this app uses.
- Prefer Expo's own modules over third-party libraries.
