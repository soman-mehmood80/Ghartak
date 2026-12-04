import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';

export const DEFAULT_THEME = {
  primary: '#0E6B3B',
  primaryDark: '#08381F',
  accent: '#F2B705',
  accentDark: '#B88900',
  danger: '#D7392B',
  ink: '#17301F',
  muted: '#5C6B61',
  canvas: '#F6F8F4',
  line: '#E5ECD9',
};

export const THEME_FIELDS = [
  ['primary', 'Primary'],
  ['primaryDark', 'Primary dark'],
  ['accent', 'Accent'],
  ['accentDark', 'Accent dark'],
  ['danger', 'Danger'],
  ['ink', 'Text'],
  ['muted', 'Muted text'],
  ['canvas', 'Page background'],
  ['line', 'Borders'],
];

function hexToRgb(hex) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!match) return { r: 0, g: 0, b: 0 };
  const n = parseInt(match[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toTriplet(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r} ${g} ${b}`;
}

// Mix a hex color toward white (positive) or black (negative).
function shade(hex, percent) {
  const { r, g, b } = hexToRgb(hex);
  const target = percent >= 0 ? 255 : 0;
  const p = Math.min(100, Math.abs(percent)) / 100;
  const mix = (v) => Math.round(v + (target - v) * p);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function applyTheme(theme) {
  const t = { ...DEFAULT_THEME, ...(theme || {}) };
  const root = document.documentElement;
  const vars = {
    '--sabz': t.primary,
    '--sabz-600': t.primary,
    '--sabz-700': shade(t.primary, -18),
    '--sabz-800': t.primaryDark,
    '--sabz-dark': t.primaryDark,
    '--sabz-50': shade(t.primary, 93),
    '--sabz-100': shade(t.primary, 85),
    '--sabz-light': shade(t.primary, 88),
    '--haldi': t.accent,
    '--haldi-soft': shade(t.accent, 94),
    '--haldi-dark': t.accentDark,
    '--mirch': t.danger,
    '--ink': t.ink,
    '--muted': t.muted,
    '--canvas': t.canvas,
    '--line': t.line,
  };
  for (const [name, hex] of Object.entries(vars)) {
    root.style.setProperty(name, toTriplet(hex));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.primary);
  if (Capacitor.isNativePlatform()) {
    StatusBar.setBackgroundColor({ color: t.primary }).catch(() => {});
  }
  return t;
}
