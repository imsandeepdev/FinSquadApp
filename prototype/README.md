# HTML prototype

`FinSquad-Prototype.html` is the real app (`../App.tsx` and everything in `../src`) compiled for the browser with
[react-native-web](https://github.com/necolas/react-native-web). It is one self-contained file: double-click it, or send
it to someone. On a desktop it shows an iPhone frame with a short guide; on a phone (or with `#full` added to the URL)
the app fills the screen.

All data is mock and nothing is saved. Login takes any email and a password of 6+ characters; OTP screens accept
`123456`; the camera and gallery answer with a placeholder photo.

## Rebuild after changing the app

```sh
cd prototype
npm install        # first time only: esbuild, react-native-web, react-dom, playwright-core
npm run build      # writes FinSquad-Prototype.html
npm run verify     # optional: walks the main journey in headless Chrome and fails on any console error
```

Nothing here ships in the Android or iOS app: this folder has its own `package.json` and is ignored by ESLint.

## How it works

- `web-entry.js` mounts `App` the way `index.js` does on a phone.
- `build.mjs` bundles it with esbuild. `react-native` resolves to `shims/react-native.js` (react-native-web, with
  `Platform.OS = 'ios'`), and the native-only libraries resolve to the small stand-ins in `shims/`
  (gradient, safe area, screens, image picker, device info, navigation bar).
- `shims/rn-style-precedence.js` makes `padding`/`margin`/`border*` shorthands lose to `paddingHorizontal`,
  `paddingTop`... exactly as in React Native; without it react-native-web lets the shorthand win and drops padding.
- `host.html` is the page around the phone. The app runs inside an iframe sized like the phone, so its responsive sizing
  sees a real 393 x 852 screen.
