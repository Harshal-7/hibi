// The four times of day. The same light falls on all three scenes.
// exp/lift/sat: how bright and colourful things are. amb: colour of the air light. haze: what far things fade into.
// light/shade: tint of sunlit and shaded sides. vars: sky and lamps, used directly by the drawings.

export const TIMES = {
  morning: {
    exp: 1, lift: 0.03, sat: 0.9, amb: "#f2e3e2", ambAmt: 0.1, haze: "#f4dcd2", hazeAmt: 0.8, light: "#ffeccb", litAmt: 0.32, shade: "#5f73a3", shadeAmt: 0.28,
    vars: { sky1: "#8dbde6", sky2: "#c9dcee", sky3: "#ffe3c6", sunc: "#fff8de", glow: "#ffe2a8", cloud: "#ffffff", "cloud-d": "#e9d9e4", bird: "#5f7a98", shadow: "#23315c", win: "#ffedbd", "win-dim": "#b9c9d6", starsO: 0, lampO: 0.25, beamO: 0, glitterO: 0.5 },
  },
  day: {
    exp: 1.02, lift: 0.01, sat: 1.04, amb: "#eaf6ff", ambAmt: 0.05, haze: "#cde7f4", hazeAmt: 0.76, light: "#fffbe0", litAmt: 0.26, shade: "#2f5f8f", shadeAmt: 0.27,
    vars: { sky1: "#62b4ec", sky2: "#a6d9f5", sky3: "#e6f6f7", sunc: "#fffde9", glow: "#fff6c9", cloud: "#ffffff", "cloud-d": "#d3e8f6", bird: "#3f6f98", shadow: "#0f3558", win: "#cfe6ee", "win-dim": "#9fc0d0", starsO: 0, lampO: 0, beamO: 0, glitterO: 0.35 },
  },
  evening: {
    exp: 0.88, lift: 0, sat: 0.86, amb: "#b48bb8", ambAmt: 0.17, haze: "#d9a5c3", hazeAmt: 0.8, light: "#ffbf8f", litAmt: 0.34, shade: "#4b3b7e", shadeAmt: 0.32,
    vars: { sky1: "#8f86cd", sky2: "#dc9fc0", sky3: "#ffd2a4", sunc: "#fff3cf", glow: "#ffdca0", cloud: "#fbdfe4", "cloud-d": "#d9a9c6", bird: "#54457f", shadow: "#241b47", win: "#ffdc82", "win-dim": "#a58fae", starsO: 0, lampO: 0.9, beamO: 0.75, glitterO: 1 },
  },
  night: {
    exp: 0.6, lift: 0.015, sat: 0.74, amb: "#27367c", ambAmt: 0.38, haze: "#414b8c", hazeAmt: 0.8, light: "#a5b6fb", litAmt: 0.28, shade: "#0c1238", shadeAmt: 0.38,
    vars: { sky1: "#121a40", sky2: "#2a3575", sky3: "#625ca0", sunc: "#fbf6e2", glow: "#a9aee6", cloud: "#474d8b", "cloud-d": "#343a74", bird: "transparent", shadow: "#050719", win: "#ffd76e", "win-dim": "#4a5088", starsO: 1, lampO: 1, beamO: 0.95, glitterO: 0.5 },
  },
};
export const ORDER = ["morning", "day", "evening", "night"];
