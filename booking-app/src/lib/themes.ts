// The five website templates a hire company can choose from. Each one restyles the whole public
// site (fonts, header, hero, product cards) through the theme-<id> class in globals.css.
// The company's own colour, logo and photos go on top, so two companies on the same template still look different.

export const THEMES = {
  splash: {
    name: "Splash",
    blurb: "Bright and playful, with rounded shapes and bold colour. Made for kids' parties.",
    color: "#7c3aed",
  },
  fresh: {
    name: "Fresh",
    blurb: "Clean, light and minimal. Lets your photos do the talking.",
    color: "#0d9488",
  },
  midnight: {
    name: "Midnight",
    blurb: "Dark and striking with glowing colour. Great for adult, corporate and event hire.",
    color: "#22d3ee",
  },
  pastel: {
    name: "Pastel",
    blurb: "Soft colours and gentle curves. Perfect for soft play, toddlers and baby showers.",
    color: "#ec4899",
  },
  carnival: {
    name: "Carnival",
    blurb: "Big, loud and full of energy, with fun-fair stripes. For bouncy castles and games.",
    color: "#ef4444",
  },
} as const;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

export function themeOf(id: string | null | undefined): ThemeId {
  return id && id in THEMES ? (id as ThemeId) : "splash";
}

const HEX_RE = /^#[0-9a-f]{6}$/i;
export function isHexColor(v: string): boolean {
  return HEX_RE.test(v);
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}
function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  return hex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as [number, number, number]);
}
function luminance(h: string): number {
  const [r, g, b] = rgb(h).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** CSS variables for a company's colour: the colour itself, darker and lighter versions, and readable text on it. */
export function brandVars(theme: ThemeId, brandColor: string | null): Record<string, string> {
  const brand = brandColor && isHexColor(brandColor) ? brandColor.toLowerCase() : THEMES[theme].color;
  const onBrand = luminance(brand) > 0.45 ? "#0b1020" : "#ffffff";
  return {
    "--brand": brand,
    "--brand-dark": mix(brand, "#000000", 0.25),
    "--brand-soft": mix(brand, "#ffffff", 0.88),
    "--brand-softer": mix(brand, "#ffffff", 0.95),
    "--on-brand": onBrand,
  };
}
