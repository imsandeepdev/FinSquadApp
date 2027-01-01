import { ThemeColorType } from "./theme.types";

export const LightTheme = {
  mode: "light",

  themeColor: {
    white: "#FFFFFF",
    black: "#121418",

    // surfaces
    lightBlack: "#5D646E", // secondary text role
    lightWhite: "#ECEEF1", // surface / input / soft background

    background: "#F2F3F5",
    cardColor: "#FFFFFF",
    surface: "#F7F8FA", // NEW - layered surface, one step above background

    modelBackground: "rgba(10,12,15,0.55)",
    overlay: "rgba(10,12,15,0.55)", // NEW
    barStyle: "dark-content",

    // status colors
    errorColor: "#D9480F",
    successColor: "#1E8A4C",
    infoColor: "#2E74D6",

     // app theme
    // appLightColor: "#EEF2FF",     // Soft, premium light indigo tint
    // appColor: "#6366F1",          // Your original Indigo
// appLightColor: "#FFEDD5", // Soft light orange
// appColor: "#EA580C",      // Deep premium orange

appLightColor: "#FCEDEF", // Soft, premium light orange tint
appColor: "#C8102E",      // Primary orange

secAppColor: "#751400",       // Your original Purple
    secLightAppColor: "#F3E8FF", 
    // secAppColor: "#A855F7",       // Your original Purple
    // secLightAppColor: "#F3E8FF",  // Soft, clean light purple tint

    // text system (clean hierarchy)
    primaryText: "#121418",
    primaryLightText: "#3C424A",
    secondaryText: "#F3F4F6",
    secondaryLightText: "#D1D5DB",

    errorText: "#AE3410",
    infoText: "#1B59B3",

    // Kept neutral (not the brand indigo) — this token is used as the
    // app's general-purpose text color across ~75 screens/components
    // (titles, labels, values, inputs). Using the accent hue here made
    // every heading/label read like a link. Brand emphasis should come
    // from `appColor` / `secAppColor` directly, not from this token.
    appTextColor: "#121418",
    appLightTextColor: "#EEF2FF",

    secAppText: "#A855F7",
    secLightAppText: "#F3E8FF",

    // #9CA3AF (Tailwind gray-400) was ~2.4:1 contrast on white/light
    // backgrounds — fails WCAG AA and reads as "invisible" text.
    // gray-500 clears 4.5:1 while staying visually secondary.
    placeHolder: "#5D646E",

    // borders
    borderColor: "#E0E3E8",

    // overlay
    transparent_SecAppColor: "rgba(26,127,142,0.08)",

    // NEW (parity with DarkTheme)
    disabled: "#C7CCD3",
    shadow: "rgba(17,19,23,0.08)",

    // Signal design system tokens (see theme.types.ts)
    ink: "#111317",
    ink2: "#181B20",
    inkMuted: "#A9B0B9",
    primarySoft: "#FCEDEF",
    primarySoft2: "#F7D5DB",
    brandText: "#B00E29",
    surface2: "#F7F8FA",
    surface3: "#ECEEF1",
    skeleton: "#E1E4E8", // loading bones: seen on a card and on the page
    borderStrong: "#C7CCD3",
    borderSubtle: "#EBEDF0",
    borderInput: "#878D96",
    textMuted: "#5D646E",
    textSubtle: "#8B919A",
    tone: {
      success: { fg: "#146C3A", bg: "#EAF6EE", border: "#BEE0CA", solid: "#1E8A4C" },
      warning: { fg: "#835400", bg: "#FFF4D9", border: "#EFD493", solid: "#B27A00" },
      danger: { fg: "#AE3410", bg: "#FFEEE7", border: "#F4C2AE", solid: "#D9480F" },
      info: { fg: "#1B59B3", bg: "#EBF2FC", border: "#C4D7F2", solid: "#2E74D6" },
      review: { fg: "#5A3EC2", bg: "#F1EEFC", border: "#D6CDF5", solid: "#6E55D6" },
      neutral: { fg: "#4A515B", bg: "#F0F2F4", border: "#D6DADF", solid: "#7D848E" },
    },
    cibil: { poor: "#D9480F", fair: "#E07A10", good: "#B27A00", excellent: "#1E8A4C" },
  } satisfies ThemeColorType,
} as const;