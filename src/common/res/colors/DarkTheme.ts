import { ThemeColorType } from "./theme.types";

export const DarkTheme = {
  mode: "dark",

  themeColor: {
    // BASE
    white: "#FFFFFF",
    black: "#0D0F12", // softer black for UI depth

    // SURFACES
    background: "#0D0F12",
    cardColor: "#15181C",
    surface: "#1A1D22", // NEW (important for layered UI)

    lightBlack: "#8E95A0",
    lightWhite: "#22262C",

    modelBackground: "rgba(0,0,0,0.62)",
    overlay: "rgba(0,0,0,0.62)", // NEW

    barStyle: "light-content",

    // STATUS COLORS (FIXED)
    errorColor: "#F26B43",
    successColor: "#39B26B",
    infoColor: "#4C8EF0",

    // BRAND COLORS (UNCHANGED)
    appLightColor: "#2A1418",
    appColor: "#D0213A",
    secAppColor: "#44202A",
    secLightAppColor: "#2A1418",

    // TEXT COLORS (IMPROVED HIERARCHY)
    primaryText: "#ECEEF1",
    primaryLightText: "#B9BFC7",
    secondaryText: "#8E95A0",
    secondaryLightText: "#8891A0",

    errorText: "#FF9070",
    infoText: "#82B1FF",

    // Neutral, not the brand teal — same rationale as LightTheme:
    // this token is the app's general text color, used everywhere
    // (titles, labels, values). A saturated accent color there made
    // every heading/label look like a link in dark mode too.
    appTextColor: "#ECEEF1",
    appLightTextColor: "#FF7381",

    secAppText: "#E5E7EB",
    secLightAppText: "#9CA3AF",

    placeHolder: "#8E95A0",

    // BORDER (FIXED for dark UI)
    borderColor: "#2A2E35",

    // TRANSPARENT
    transparent_SecAppColor: "rgba(26,127,142,0.12)",

    // NEW (IMPORTANT FOR FINTECH UI)
    disabled: "#3B414A",
    shadow: "rgba(0,0,0,0.4)",

    // Signal design system tokens (see theme.types.ts)
    ink: "#0A0B0E",
    ink2: "#121419",
    inkMuted: "#A9B0B9",
    primarySoft: "#2A1418",
    primarySoft2: "#44202A",
    brandText: "#FF7381",
    surface2: "#1A1D22",
    surface3: "#22262C",
    skeleton: "#262B32",
    borderStrong: "#3B414A",
    borderSubtle: "#1F2228",
    borderInput: "#646B75",
    textMuted: "#8E95A0",
    textSubtle: "#626973",
    tone: {
      success: { fg: "#5CCB8A", bg: "#12241A", border: "#1F4A31", solid: "#39B26B" },
      warning: { fg: "#EBC05A", bg: "#282012", border: "#5A4618", solid: "#D9A232" },
      danger: { fg: "#FF9070", bg: "#2C1711", border: "#6A311F", solid: "#F26B43" },
      info: { fg: "#82B1FF", bg: "#13203A", border: "#26426E", solid: "#4C8EF0" },
      review: { fg: "#B7A6FF", bg: "#1D1A38", border: "#3D3470", solid: "#8F7BF0" },
      neutral: { fg: "#B6BDC6", bg: "#1E2227", border: "#353B44", solid: "#7D848E" },
    },
    cibil: { poor: "#F26B43", fair: "#EB8A2E", good: "#D9A232", excellent: "#39B26B" },
  } satisfies ThemeColorType,
} as const;