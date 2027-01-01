// Lumi-Factory deterministic SVG asset generator (Node 24+, zero deps, erasableSyntaxOnly).
// Generates 31 high-craft SVG assets across 6 categories + manifest.json (SHA-512 per asset).

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Era = "happy" | "blood" | "harmonic" | "neutral";
type Mood = "happy" | "blood" | "harmonic" | "curious" | "focused" | "celebrate" | "sleepy" | "zen";

interface Palette {
  bg0: string;
  bg1: string;
  primary: string;
  secondary: string;
  accent: string;
  eye: string;
  furLight: string;
  furShadow: string;
  wingInner: string;
  wingOuter: string;
  glow: string;
  frame: string;
}

const PALETTES: Record<Era, Palette> = {
  happy: {
    bg0: "#070b22",
    bg1: "#141d46",
    primary: "#7be3ff",
    secondary: "#f093fb",
    accent: "#ffe66d",
    eye: "#2a1f5d",
    furLight: "#ffffff",
    furShadow: "#dce3ff",
    wingInner: "#ff9de2",
    wingOuter: "#6ef3ff",
    glow: "#9be7ff",
    frame: "#8be9fd",
  },
  blood: {
    bg0: "#090407",
    bg1: "#2a070d",
    primary: "#ff2a3d",
    secondary: "#9b111e",
    accent: "#ff6b6b",
    eye: "#ff1f2d",
    furLight: "#f6f2f2",
    furShadow: "#c9b5b8",
    wingInner: "#e62436",
    wingOuter: "#590910",
    glow: "#ff2a3d",
    frame: "#ff2a3d",
  },
  harmonic: {
    bg0: "#050507",
    bg1: "#0c1524",
    primary: "#00e5ff",
    secondary: "#fff6d6",
    accent: "#ffab00",
    eye: "#00e5ff",
    furLight: "#ffffff",
    furShadow: "#d4e6f2",
    wingInner: "#00e5ff",
    wingOuter: "#17324d",
    glow: "#00e5ff",
    frame: "#00e5ff",
  },
  neutral: {
    bg0: "#050507",
    bg1: "#111622",
    primary: "#00e5ff",
    secondary: "#fff6d6",
    accent: "#ffab00",
    eye: "#00e5ff",
    furLight: "#ffffff",
    furShadow: "#d5e0ec",
    wingInner: "#4cc9f0",
    wingOuter: "#1e293b",
    glow: "#00e5ff",
    frame: "#38bdf8",
  },
};

const GOLDEN_ANGLE = 137.50776405 * (Math.PI / 180);

function sha512(s: string): string {
  return createHash("sha512").update(s, "utf8").digest("hex");
}

function starField(w: number, h: number, count: number, color: string, seedOffset: number): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const n = i + 1 + seedOffset;
    const x = (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
    const y = (((Math.sin(n * 78.233) * 24634.6345) % 1) + 1) % 1;
    const r = 0.8 + (i % 4) * 0.55;
    const op = (0.18 + ((i * 37) % 60) / 100).toFixed(2);
    parts.push(`<circle cx="${(x * w).toFixed(1)}" cy="${(y * h).toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" opacity="${op}"/>`);
  }
  return parts.join("\n    ");
}

function harmonicCurvePath(cx: number, cy: number, R: number, r: number, p: number, q: number, turns: number, steps = 220): string {
  const cmds: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI * 2 * turns;
    const rad = R + r * Math.cos(p * th);
    const x = cx + rad * Math.cos(q * th);
    const y = cy + rad * Math.sin(q * th);
    cmds.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return cmds.join(" ") + " Z";
}

function phiSparks(cx: number, cy: number, innerR: number, outerR: number, count: number, color: string): string {
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const n = i + 1;
    const ang = n * GOLDEN_ANGLE;
    const rad = innerR + (outerR - innerR) * Math.sqrt(n / count);
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const sz = 1.6 + (i % 3) * 1.1;
    const op = (0.35 + ((i * 29) % 55) / 100).toFixed(2);
    parts.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${sz.toFixed(1)}" fill="${color}" opacity="${op}"/>`);
  }
  return parts.join("\n    ");
}

function lumiEyes(mood: Mood, p: Palette): string {
  if (mood === "sleepy" || mood === "zen") {
    return `
      <path d="M -52,-12 Q -36,2 -20,-12" fill="none" stroke="${p.eye}" stroke-width="6" stroke-linecap="round"/>
      <path d="M 20,-12 Q 36,2 52,-12" fill="none" stroke="${p.eye}" stroke-width="6" stroke-linecap="round"/>`;
  }
  if (mood === "blood") {
    return `
      <path d="M -62,-32 L -18,-18 L -28,4 Q -46,8 -58,-4 Z" fill="${p.eye}" filter="url(#glow)"/>
      <path d="M 62,-32 L 18,-18 L 28,4 Q 46,8 58,-4 Z" fill="${p.eye}" filter="url(#glow)"/>
      <ellipse cx="-38" cy="-12" rx="4" ry="11" fill="#180205"/>
      <ellipse cx="38" cy="-12" rx="4" ry="11" fill="#180205"/>
      <circle cx="-44" cy="-18" r="3" fill="#fff" opacity="0.8"/>
      <circle cx="32" cy="-18" r="3" fill="#fff" opacity="0.8"/>`;
  }
  if (mood === "harmonic" || mood === "focused") {
    return `
      <ellipse cx="-38" cy="-12" rx="19" ry="15" fill="#07111a"/>
      <ellipse cx="38" cy="-12" rx="19" ry="15" fill="#07111a"/>
      <ellipse cx="-38" cy="-10" rx="13" ry="11" fill="${p.eye}" opacity="0.92" filter="url(#glow)"/>
      <ellipse cx="38" cy="-10" rx="13" ry="11" fill="${p.eye}" opacity="0.92" filter="url(#glow)"/>
      <circle cx="-38" cy="-10" r="5" fill="#050b12"/>
      <circle cx="38" cy="-10" r="5" fill="#050b12"/>
      <circle cx="-43" cy="-15" r="4" fill="#fff"/>
      <circle cx="33" cy="-15" r="4" fill="#fff"/>
      <path d="M -59,-20 Q -38,-31 -17,-18" fill="none" stroke="${p.furShadow}" stroke-width="5" stroke-linecap="round"/>
      <path d="M 17,-18 Q 38,-31 59,-20" fill="none" stroke="${p.furShadow}" stroke-width="5" stroke-linecap="round"/>`;
  }
  const tilt = mood === "curious" ? -4 : 0;
  return `
      <ellipse cx="-38" cy="${-14 + tilt}" rx="20" ry="22" fill="#0e0e22"/>
      <ellipse cx="38" cy="${-14 - tilt}" rx="20" ry="22" fill="#0e0e22"/>
      <ellipse cx="-38" cy="${-12 + tilt}" rx="12" ry="14" fill="${p.primary}" opacity="0.55"/>
      <ellipse cx="38" cy="${-12 - tilt}" rx="12" ry="14" fill="${p.primary}" opacity="0.55"/>
      <circle cx="-44" cy="${-22 + tilt}" r="6" fill="#fff"/>
      <circle cx="32" cy="${-22 - tilt}" r="6" fill="#fff"/>
      <circle cx="-32" cy="${-6 + tilt}" r="3" fill="#fff" opacity="0.7"/>
      <circle cx="44" cy="${-6 - tilt}" r="3" fill="#fff" opacity="0.7"/>`;
}

function lumiMouth(mood: Mood, p: Palette): string {
  if (mood === "blood") {
    return `
      <path d="M -38,24 Q 0,10 38,24 Q 26,56 0,56 Q -26,56 -38,24 Z" fill="#1a0407" stroke="#30090d" stroke-width="3"/>
      <path d="M -28,22 L -20,38 L -12,20 M 12,20 L 20,38 L 28,22 M -6,20 L 0,30 L 6,20" fill="#fff" stroke="#ddd" stroke-width="1"/>
      <path d="M -18,52 L -12,42 L -6,54 M 6,54 L 12,42 L 18,52" fill="#fff"/>`;
  }
  if (mood === "celebrate" || mood === "happy") {
    return `
      <path d="M -24,22 Q 0,54 24,22 Z" fill="#ff758f" stroke="#2c1d3d" stroke-width="3"/>
      <path d="M -16,24 Q 0,36 16,24" fill="none" stroke="#fff" stroke-width="2" opacity="0.7"/>`;
  }
  if (mood === "curious") {
    return `<circle cx="0" cy="30" r="8" fill="#1c2238" stroke="${p.primary}" stroke-width="2"/>`;
  }
  if (mood === "sleepy") {
    return `<path d="M -10,28 Q 0,34 10,28" fill="none" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>`;
  }
  return `<path d="M -20,24 Q 0,36 20,24" fill="none" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>`;
}

function lumiCharacter(cx: number, cy: number, scale: number, era: Era, mood: Mood, uid: string): string {
  const p = PALETTES[era];
  const cheek = era === "happy" ? "#ffb3d9" : era === "blood" ? "#ff3b4f" : "#67e8f9";
  const halo =
    era === "harmonic" || mood === "zen"
      ? `<path d="${harmonicCurvePath(0, 10, 158, 22, 3, 2, 1, 180)}" fill="none" stroke="${p.primary}" stroke-width="3.5" opacity="0.75" filter="url(#glow)"/>
         <circle cx="0" cy="10" r="185" fill="none" stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="6 14" opacity="0.45"/>`
      : era === "happy"
      ? `<circle cx="-150" cy="-90" r="18" fill="none" stroke="${p.primary}" stroke-width="2.5" opacity="0.65"/>
         <circle cx="155" cy="-70" r="13" fill="none" stroke="${p.secondary}" stroke-width="2.5" opacity="0.7"/>
         <circle cx="132" cy="-120" r="8" fill="${p.accent}" opacity="0.75"/>`
      : `<path d="M -165,-40 L -190,-10 L -158,15 M 165,-40 L 190,-10 L 158,15" fill="none" stroke="${p.primary}" stroke-width="2.5" opacity="0.55"/>`;

  return `
  <g transform="translate(${cx},${cy}) scale(${scale})">
    ${halo}
    <!-- Wings -->
    <g opacity="0.96">
      <path d="M -45,25 C -130,-40 -225,-30 -255,35 C -210,32 -180,55 -165,92 C -130,68 -95,82 -70,115 C -55,88 -45,62 -45,25 Z" fill="url(#wing-${uid})" stroke="${p.primary}" stroke-width="3"/>
      <path d="M 45,25 C 130,-40 225,-30 255,35 C 210,32 180,55 165,92 C 130,68 95,82 70,115 C 55,88 45,62 45,25 Z" fill="url(#wing-${uid})" stroke="${p.primary}" stroke-width="3"/>
      <path d="M -78,42 L -205,28 M -68,62 L -158,76 M 78,42 L 205,28 M 68,62 L 158,76" stroke="${p.accent}" stroke-width="2" opacity="0.55"/>
    </g>
    <!-- Tail -->
    <path d="M 42,135 Q 112,168 156,118 Q 170,98 158,82 Q 142,115 112,126 Q 74,132 45,108 Z" fill="url(#fur-${uid})" stroke="${p.furShadow}" stroke-width="3"/>
    <!-- Body -->
    <ellipse cx="0" cy="112" rx="68" ry="64" fill="url(#fur-${uid})" stroke="${p.furShadow}" stroke-width="2"/>
    <!-- Belly scales -->
    <path d="M -32,82 Q 0,94 32,82 M -38,104 Q 0,118 38,104 M -34,126 Q 0,140 34,126 M -22,148 Q 0,158 22,148" fill="none" stroke="${p.primary}" stroke-width="3" opacity="0.45"/>
    <!-- Horns -->
    <path d="M -52,-68 Q -74,-128 -44,-146 Q -34,-112 -22,-80 Z" fill="url(#horn-${uid})" stroke="${p.accent}" stroke-width="2"/>
    <path d="M 52,-68 Q 74,-128 44,-146 Q 34,-112 22,-80 Z" fill="url(#horn-${uid})" stroke="${p.accent}" stroke-width="2"/>
    <!-- Ears / Fluffy Mane -->
    <path d="M -76,-12 L -108,-38 L -84,18 L -102,42 L -62,56 L -38,84 L 0,72 L 38,84 L 62,56 L 102,42 L 84,18 L 108,-38 L 76,-12 L 64,-68 L 28,-90 L 0,-108 L -28,-90 L -64,-68 Z" fill="url(#fur-${uid})" stroke="${p.furShadow}" stroke-width="2.5"/>
    <!-- Cheeks -->
    <ellipse cx="-62" cy="14" rx="14" ry="8" fill="${cheek}" opacity="0.42"/>
    <ellipse cx="62" cy="14" rx="14" ry="8" fill="${cheek}" opacity="0.42"/>
    <!-- Eyes & Mouth -->
    ${lumiEyes(mood, p)}
    ${lumiMouth(mood, p)}
    <!-- Paws -->
    <ellipse cx="-44" cy="158" rx="22" ry="15" fill="${p.furLight}" stroke="${p.furShadow}" stroke-width="2"/>
    <ellipse cx="44" cy="158" rx="22" ry="15" fill="${p.furLight}" stroke="${p.furShadow}" stroke-width="2"/>
  </g>`;
}

function defsBlock(era: Era, uid: string): string {
  const p = PALETTES[era];
  return `
  <defs>
    <radialGradient id="bg-${uid}" cx="50%" cy="42%" r="70%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg0}"/>
    </radialGradient>
    <linearGradient id="fur-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${p.furLight}"/>
      <stop offset="100%" stop-color="${p.furShadow}"/>
    </linearGradient>
    <linearGradient id="wing-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.wingInner}"/>
      <stop offset="100%" stop-color="${p.wingOuter}"/>
    </linearGradient>
    <linearGradient id="horn-${uid}" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="${p.furShadow}"/>
      <stop offset="100%" stop-color="${p.accent}"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;
}

function makeAvatar(mood: Mood, era: Era, label: string): string {
  const p = PALETTES[era];
  const uid = `av-${mood}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${defsBlock(era, uid)}
  <rect width="1024" height="1024" rx="88" fill="url(#bg-${uid})"/>
  <g>${starField(1024, 1024, 55, p.secondary, mood.length * 13)}</g>
  ${phiSparks(512, 512, 260, 460, 48, era === "harmonic" ? p.accent : p.primary)}
  <rect x="44" y="44" width="936" height="936" rx="64" fill="none" stroke="${p.frame}" stroke-width="3" opacity="0.45"/>
  ${lumiCharacter(512, 486, 1.55, era, mood, uid)}
  <text x="512" y="925" text-anchor="middle" fill="${p.secondary}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="38" font-weight="700" letter-spacing="6">${label}</text>
</svg>\n`;
}

function makeBanner(era: Era, title: string, subtitle: string, mood: Mood): string {
  const p = PALETTES[era];
  const uid = `bn-${era}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500" width="1500" height="500">
  ${defsBlock(era, uid)}
  <rect width="1500" height="500" fill="url(#bg-${uid})"/>
  <g>${starField(1500, 500, 75, p.secondary, title.length * 19)}</g>
  <path d="M 0,360 Q 420,250 860,340 T 1500,260" fill="none" stroke="${p.primary}" stroke-width="6" opacity="0.32" filter="url(#glow)"/>
  <path d="M 0,375 Q 420,265 860,355 T 1500,275" fill="none" stroke="${p.accent}" stroke-width="2" opacity="0.45"/>
  ${phiSparks(1180, 250, 140, 310, 40, p.accent)}
  ${lumiCharacter(1195, 248, 0.92, era, mood, uid)}
  <text x="96" y="218" fill="${p.furLight}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="68" font-weight="800" letter-spacing="2">${title}</text>
  <text x="98" y="274" fill="${p.primary}" font-family="ui-monospace,SFMono-Regular,Consolas,monospace" font-size="24" font-weight="600" letter-spacing="3">${subtitle}</text>
</svg>\n`;
}

function makeTrilogyBanner(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 500" width="1500" height="500">
  <defs>
    <linearGradient id="tri-bg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0b1230"/>
      <stop offset="50%" stop-color="#1d060b"/>
      <stop offset="100%" stop-color="#05131e"/>
    </linearGradient>
    <linearGradient id="fur-t1" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#dce3ff"/></linearGradient>
    <linearGradient id="wing-t1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#ff9de2"/><stop offset="100%" stop-color="#6ef3ff"/></linearGradient>
    <linearGradient id="horn-t1" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="#dce3ff"/><stop offset="100%" stop-color="#ffe66d"/></linearGradient>
    <linearGradient id="fur-t2" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#f6f2f2"/><stop offset="100%" stop-color="#c9b5b8"/></linearGradient>
    <linearGradient id="wing-t2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e62436"/><stop offset="100%" stop-color="#590910"/></linearGradient>
    <linearGradient id="horn-t2" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="#c9b5b8"/><stop offset="100%" stop-color="#ff6b6b"/></linearGradient>
    <linearGradient id="fur-t3" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#d4e6f2"/></linearGradient>
    <linearGradient id="wing-t3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00e5ff"/><stop offset="100%" stop-color="#17324d"/></linearGradient>
    <linearGradient id="horn-t3" x1="0%" y1="100%" x2="0%" y2="0%"><stop offset="0%" stop-color="#d4e6f2"/><stop offset="100%" stop-color="#ffab00"/></linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="1500" height="500" fill="url(#tri-bg)"/>
  <g>${starField(1500, 500, 90, "#fff6d6", 7)}</g>
  <path d="M 380,250 L 600,250 M 900,250 L 1120,250" stroke="#fff6d6" stroke-width="2" stroke-dasharray="6 10" opacity="0.35"/>
  ${lumiCharacter(260, 225, 0.78, "happy", "happy", "t1")}
  ${lumiCharacter(750, 225, 0.78, "blood", "blood", "t2")}
  ${lumiCharacter(1240, 225, 0.78, "harmonic", "harmonic", "t3")}
  <text x="260" y="440" text-anchor="middle" fill="#7be3ff" font-family="ui-monospace,monospace" font-size="22" font-weight="700" letter-spacing="4">I · ENTROPY</text>
  <text x="750" y="440" text-anchor="middle" fill="#ff2a3d" font-family="ui-monospace,monospace" font-size="22" font-weight="700" letter-spacing="4">II · EDGE</text>
  <text x="1240" y="440" text-anchor="middle" fill="#00e5ff" font-family="ui-monospace,monospace" font-size="22" font-weight="700" letter-spacing="4">III · HARMONY</text>
</svg>\n`;
}

function makeOgCard(id: string, title: string, line1: string, line2: string, era: Era, mood: Mood): string {
  const p = PALETTES[era];
  const uid = `og-${id}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  ${defsBlock(era, uid)}
  <rect width="1200" height="630" fill="url(#bg-${uid})"/>
  <g>${starField(1200, 630, 60, p.secondary, id.length * 31)}</g>
  <rect x="34" y="34" width="1132" height="562" rx="34" fill="none" stroke="${p.frame}" stroke-width="2.5" opacity="0.45"/>
  ${phiSparks(920, 315, 130, 260, 34, p.accent)}
  ${lumiCharacter(920, 315, 0.92, era, mood, uid)}
  <text x="86" y="210" fill="${p.accent}" font-family="ui-monospace,monospace" font-size="22" font-weight="700" letter-spacing="4">AWESOME-OS · B8G</text>
  <text x="86" y="295" fill="${p.furLight}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="58" font-weight="800">${title}</text>
  <text x="86" y="365" fill="${p.primary}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="26" font-weight="500">${line1}</text>
  <text x="86" y="408" fill="${p.secondary}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="24" opacity="0.82">${line2}</text>
</svg>\n`;
}

function makeHex(id: string, era: Era, label: string, sub: string, mood?: Mood): string {
  const p = PALETTES[era];
  const uid = `hx-${id}`;
  const center = mood
    ? lumiCharacter(256, 224, 0.72, era, mood, uid)
    : `<path d="${harmonicCurvePath(256, 212, 86, 26, 3, 2, 1, 180)}" fill="none" stroke="${p.primary}" stroke-width="6" filter="url(#glow)"/>
       <circle cx="256" cy="212" r="24" fill="${p.accent}" opacity="0.9"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${defsBlock(era, uid)}
  <polygon points="256,22 464,138 464,374 256,490 48,374 48,138" fill="url(#bg-${uid})" stroke="${p.frame}" stroke-width="10"/>
  <polygon points="256,42 444,148 444,364 256,470 68,364 68,148" fill="none" stroke="${p.accent}" stroke-width="2" opacity="0.45"/>
  ${center}
  <text x="256" y="392" text-anchor="middle" fill="${p.furLight}" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="36" font-weight="800" letter-spacing="4">${label}</text>
  <text x="256" y="428" text-anchor="middle" fill="${p.primary}" font-family="ui-monospace,monospace" font-size="18" letter-spacing="3">${sub}</text>
</svg>\n`;
}

function makeSticker(id: string, title: string, color: string, icon: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <filter id="st-glow-${id}" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect x="46" y="92" width="420" height="328" rx="64" fill="#0c111d" stroke="${color}" stroke-width="12" filter="url(#st-glow-${id})"/>
  <text x="256" y="242" text-anchor="middle" fill="${color}" font-family="ui-monospace,monospace" font-size="112" font-weight="800">${icon}</text>
  <text x="256" y="352" text-anchor="middle" fill="#fff6d6" font-family="Inter,Segoe UI,system-ui,sans-serif" font-size="44" font-weight="800" letter-spacing="4">${title}</text>
</svg>\n`;
}

function makeAnimated(id: string, mode: "pulse" | "scan" | "orbit"): string {
  const p = PALETTES.harmonic;
  const extra =
    mode === "pulse"
      ? `<circle cx="256" cy="256" r="140" fill="none" stroke="${p.primary}" stroke-width="5" opacity="0.75">
           <animate attributeName="r" values="120;210;120" dur="3.2s" repeatCount="indefinite"/>
           <animate attributeName="opacity" values="0.85;0.1;0.85" dur="3.2s" repeatCount="indefinite"/>
         </circle>`
      : mode === "scan"
      ? `<line x1="60" y1="256" x2="452" y2="256" stroke="${p.primary}" stroke-width="4" opacity="0.8">
           <animate attributeName="y1" values="90;422;90" dur="2.6s" repeatCount="indefinite"/>
           <animate attributeName="y2" values="90;422;90" dur="2.6s" repeatCount="indefinite"/>
         </line>`
      : `<g transform="translate(256,256)">
           <g>
             <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="6s" repeatCount="indefinite"/>
             <circle cx="170" cy="0" r="14" fill="#7be3ff"/>
             <circle cx="-85" cy="147" r="14" fill="#ff2a3d"/>
             <circle cx="-85" cy="-147" r="14" fill="#00e5ff"/>
           </g>
         </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  ${defsBlock("harmonic", `an-${id}`)}
  <rect width="512" height="512" rx="64" fill="url(#bg-an-${id})"/>
  ${extra}
  ${lumiCharacter(256, 256, 0.72, "harmonic", "harmonic", `an-${id}`)}
</svg>\n`;
}

interface AssetEntry {
  id: string;
  category: string;
  era: string;
  width: number;
  height: number;
  path: string;
  sha512: string;
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = join(root, "assets");
const entries: AssetEntry[] = [];

function emit(category: string, id: string, era: string, width: number, height: number, svg: string): void {
  const dir = join(assetsDir, category);
  mkdirSync(dir, { recursive: true });
  const relPath = `assets/${category}/${id}.svg`;
  writeFileSync(join(root, relPath), svg, "utf8");
  entries.push({ id, category, era, width, height, path: relPath, sha512: sha512(svg) });
}

// 8 Avatars (1024x1024)
emit("avatars", "lumi-happy", "happy", 1024, 1024, makeAvatar("happy", "happy", "LUMI · HAPPY"));
emit("avatars", "lumi-blood", "blood", 1024, 1024, makeAvatar("blood", "blood", "LUMI · EDGE"));
emit("avatars", "lumi-harmonic", "harmonic", 1024, 1024, makeAvatar("harmonic", "harmonic", "LUMI · HARMONIC"));
emit("avatars", "lumi-curious", "happy", 1024, 1024, makeAvatar("curious", "happy", "LUMI · CURIOUS"));
emit("avatars", "lumi-focused", "harmonic", 1024, 1024, makeAvatar("focused", "harmonic", "LUMI · FOCUSED"));
emit("avatars", "lumi-celebrate", "happy", 1024, 1024, makeAvatar("celebrate", "happy", "LUMI · SHIPPED"));
emit("avatars", "lumi-sleepy", "neutral", 1024, 1024, makeAvatar("sleepy", "neutral", "LUMI · IDLE"));
emit("avatars", "lumi-zen", "harmonic", 1024, 1024, makeAvatar("zen", "harmonic", "LUMI · ZEN"));

// 4 Banners (1500x500)
emit("banners", "banner-happy", "happy", 1500, 500, makeBanner("happy", "Lumi · Entropy", "OPEN CURIOSITY · PASTEL WONDER", "happy"));
emit("banners", "banner-blood", "blood", 1500, 500, makeBanner("blood", "Lumi · Edge", "FIERCE FOCUS · ZERO BLOAT", "blood"));
emit("banners", "banner-harmonic", "harmonic", 1500, 500, makeBanner("harmonic", "Harmonic Lumi", "OBSERVATION COMPRESSES φ INTO ORDER", "harmonic"));
emit("banners", "banner-trilogy", "harmonic", 1500, 500, makeTrilogyBanner());

// 4 Open Graph Cards (1200x630)
emit("cards", "og-awesome-os", "harmonic", 1200, 630, makeOgCard("aos", "Awesome-OS", "Strict ISO C11 · Planetary CAS", "Zero-Import WASM32 · Verified Receipts", "harmonic", "harmonic"));
emit("cards", "og-planetary-cas", "harmonic", 1200, 630, makeOgCard("cas", "Planetary CAS", "SHA-512 Addressed · Fail-Closed", "Closed relations pack · φ stays residual", "harmonic", "focused"));
emit("cards", "og-harmony-vs-growth", "happy", 1200, 630, makeOgCard("hvg", "Harmony vs. Growth", "Entropy → Observation → Harmony", "3:2 Closed Loops &amp; Golden Ratio φ", "happy", "curious"));
emit("cards", "og-b8g", "blood", 1200, 630, makeOgCard("b8g", "B8G Benchmarks", "Strict C11 · Zero Dependencies", "RECEIPT.md + repro.sh + SHA512SUMS", "blood", "blood"));

// 6 Hex Emblems (512x512)
emit("hex", "hex-happy", "happy", 512, 512, makeHex("happy", "happy", "HAPPY", "ERA I", "happy"));
emit("hex", "hex-blood", "blood", 512, 512, makeHex("blood", "blood", "EDGE", "ERA II", "blood"));
emit("hex", "hex-harmonic", "harmonic", 512, 512, makeHex("harmonic", "harmonic", "LUMI", "ERA III", "harmonic"));
emit("hex", "hex-cas", "harmonic", 512, 512, makeHex("cas", "harmonic", "CAS", "SHA-512"));
emit("hex", "hex-c11", "neutral", 512, 512, makeHex("c11", "neutral", "ISO C11", "-WERROR"));
emit("hex", "hex-wasm", "happy", 512, 512, makeHex("wasm", "happy", "WASM32", "0-IMPORT"));

// 6 Stickers (512x512)
emit("stickers", "sticker-verified", "harmonic", 512, 512, makeSticker("ver", "VERIFIED", "#00e676", "✓"));
emit("stickers", "sticker-compress", "harmonic", 512, 512, makeSticker("cmp", "PACKED", "#00e5ff", "3:2"));
emit("stickers", "sticker-residual", "harmonic", 512, 512, makeSticker("res", "RESIDUAL", "#ffab00", "φ"));
emit("stickers", "sticker-gpu", "blood", 512, 512, makeSticker("gpu", "ZERO-SDK", "#ff2a3d", "GPU"));
emit("stickers", "sticker-fast", "happy", 512, 512, makeSticker("fst", "60 FPS", "#7be3ff", "⚡"));
emit("stickers", "sticker-ship-it", "harmonic", 512, 512, makeSticker("shp", "SHIP IT", "#fff6d6", "★"));

// 3 Animated SVGs (512x512)
emit("animated", "anim-lumi-harmonic-pulse", "harmonic", 512, 512, makeAnimated("pulse", "pulse"));
emit("animated", "anim-lumi-observer-scan", "harmonic", 512, 512, makeAnimated("scan", "scan"));
emit("animated", "anim-lumi-trilogy-orbit", "harmonic", 512, 512, makeAnimated("orbit", "orbit"));

const manifest = {
  schemaVersion: 1,
  name: "awesome-os/lumi-factory",
  version: "0.1.0",
  license: "MIT",
  totalAssets: entries.length,
  assets: entries,
};
writeFileSync(join(root, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`LUMI_FACTORY_OK assets=${entries.length}`);
