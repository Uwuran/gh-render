import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing } from 'remotion';

// deterministic pseudo-random
const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const OUTLINE = '#241d38';
const GREENS = ['#2e8b74', '#37a184', '#2a7d68', '#45ad8a', '#57c79a'];

// one rice clump: fan of curved blades from base point
const Clump = ({ x, y, h, color, w }) => {
  const leans = [-36, -22, -9, 3, 15, 28, 40];
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round">
      {leans.map((lean, i) => {
        const bh = h * (0.78 + ((i * 37) % 10) / 32);
        return <path key={i} d={`M 0 0 Q ${lean * 0.5} ${-bh * 0.55} ${lean} ${-bh}`} />;
      })}
    </g>
  );
};

const House = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-46" y="-38" width="92" height="40" fill="#d7dce8" stroke={OUTLINE} strokeWidth="3" />
    <polygon points="-56,-36 0,-66 56,-36" fill="#b0514a" stroke={OUTLINE} strokeWidth="3" />
    <rect x="-10" y="-22" width="20" height="24" fill="#31456e" stroke={OUTLINE} strokeWidth="2.5" />
  </g>
);

const RoundTree = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-5" y="-34" width="10" height="36" fill="#5a4632" />
    <circle cx="0" cy="-58" r="30" fill="#3f8260" />
    <circle cx="-24" cy="-42" r="20" fill="#35704f" />
    <circle cx="24" cy="-42" r="20" fill="#35704f" />
  </g>
);

const Palm = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#2c5f47" fill="none" strokeLinecap="round">
    <path d="M 0 0 Q 8 -70 22 -104" strokeWidth="7" />
    <g strokeWidth="5">
      <path d="M 22 -104 Q -14 -122 -38 -104" />
      <path d="M 22 -104 Q 2 -128 -16 -124" />
      <path d="M 22 -104 Q 30 -130 52 -122" />
      <path d="M 22 -104 Q 52 -118 66 -100" />
      <path d="M 22 -104 Q 14 -126 30 -134" />
    </g>
  </g>
);

// moth: two triangle wings + body, flapping via scaleX
const Moth = ({ cx, cy, r, speed, phase, size, frame, fall }) => {
  const t = frame / 30;
  let x, y, op = 1;
  if (fall) {
    const p = ((t * 0.09 + phase) % 1);
    const ang = phase * 6.28 + p * 5.0;
    x = cx + Math.cos(ang) * r * (1 - p * 0.55);
    y = cy + Math.sin(ang) * r * 0.55 + p * p * 330;
    op = p > 0.92 ? Math.max(0, 1 - (p - 0.92) / 0.08) : 1;
  } else {
    const ang = phase * 6.28 + t * speed;
    x = cx + Math.cos(ang) * r;
    y = cy + Math.sin(ang * 1.3 + phase) * r * 0.45;
  }
  const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 26 + phase * 9));
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.sin(t * 3 + phase * 7) * 18})`} opacity={op}>
      <g transform={`scale(${flap} 1)`}>
        <path d="M 0 0 L -15 -8 L -12 7 Z" fill="#ecc978" stroke="#5a4517" strokeWidth="1.6" />
        <path d="M 0 0 L 15 -8 L 12 7 Z" fill="#ecc978" stroke="#5a4517" strokeWidth="1.6" />
      </g>
      <ellipse cx="0" cy="0" rx="2.6" ry="5.5" fill="#6b5222" />
      <g transform={`scale(${size / 14})`} />
    </g>
  );
};

const Farmer = ({ frame }) => {
  const smile = frame >= 140;
  const blink = (frame >= 205 && frame <= 209) || (frame >= 256 && frame <= 260);
  const breathe = Math.sin((frame / 30) * ((2 * Math.PI) / 2.6)) * 2.2;
  const tilt = smile ? interpolate(frame, [140, 165], [-2.2, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : -2.2;
  return (
    <g transform="translate(428 1158)">
      {/* crossed legs */}
      <path d="M -88 78 L 88 78 L 58 118 L -58 118 Z" fill="#33549e" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
      <g transform={`translate(0 ${breathe})`}>
        {/* body */}
        <path d="M -52 -118 Q -58 -10 -50 74 L 50 74 Q 58 -10 52 -118 Q 0 -134 -52 -118 Z" fill="#9c6b3f" stroke={OUTLINE} strokeWidth="5" />
        <line x1="0" y1="-112" x2="0" y2="70" stroke="#7d5430" strokeWidth="3" />
        {[-78, -38, 2, 42].map((cy) => (
          <circle key={cy} cx="0" cy={cy} r="4.5" fill="#5f3f22" />
        ))}
        {/* arms */}
        <path d="M -52 -96 Q -84 -30 -66 52" fill="none" stroke={OUTLINE} strokeWidth="13" strokeLinecap="round" />
        <path d="M -52 -96 Q -84 -30 -66 52" fill="none" stroke="#9c6b3f" strokeWidth="7" strokeLinecap="round" />
        <path d="M 52 -96 Q 84 -30 66 52" fill="none" stroke={OUTLINE} strokeWidth="13" strokeLinecap="round" />
        <path d="M 52 -96 Q 84 -30 66 52" fill="none" stroke="#9c6b3f" strokeWidth="7" strokeLinecap="round" />
        {/* head */}
        <g transform={`rotate(${tilt} 0 -150)`}>
          <circle cx="0" cy="-158" r="76" fill="#f2b183" stroke={OUTLINE} strokeWidth="5.5" />
          {/* conical hat */}
          <path d="M -118 -196 L 118 -196 L 26 -262 L -26 -262 Z" fill="#eec95f" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
          <line x1="-84" y1="-214" x2="84" y2="-214" stroke="#c9a437" strokeWidth="4" />
          <line x1="-52" y1="-234" x2="52" y2="-234" stroke="#c9a437" strokeWidth="4" />
          {/* face */}
          {smile && !blink ? (
            <g fill={OUTLINE}>
              <circle cx="-27" cy="-158" r="6" />
              <circle cx="27" cy="-158" r="6" />
            </g>
          ) : (
            <g stroke={OUTLINE} strokeWidth="5" strokeLinecap="round">
              <line x1="-35" y1="-158" x2="-19" y2="-158" />
              <line x1="19" y1="-158" x2="35" y2="-158" />
            </g>
          )}
          {smile ? (
            <path d="M -17 -128 Q 0 -113 17 -128" fill="none" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
          ) : (
            <line x1="-13" y1="-124" x2="13" y2="-124" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
};

export const Demo = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 299], [0, 1], { easing: Easing.inOut(Easing.quad), extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cam = (cx, cy, s) => `translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})`;
  const flick = 0.86 + 0.14 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37 + 1);

  const rand = rng(42);
  const farClumps = Array.from({ length: 30 }, () => ({ x: rand() * 1080, y: 520 + rand() * 230, h: 55 + rand() * 55, c: GREENS[Math.floor(rand() * 3)], w: 4.5 }));
  const rand2 = rng(7);
  const midClumps = [];
  while (midClumps.length < 24) {
    const y = 780 + rand2() * 420;
    const x = rand2() * 1080;
    const pathCx = 700 - ((y - 1010) / (1920 - 1010)) * 180;
    if (Math.abs(x - pathCx) < 150) continue;
    midClumps.push({ x, y, h: 110 + rand2() * 85, c: GREENS[Math.floor(rand2() * 4)], w: 6.5 });
  }
  const rand3 = rng(99);
  const fgClumps = Array.from({ length: 13 }, (_, i) => {
    const left = i % 2 === 0;
    return { x: left ? rand3() * 250 : 830 + rand3() * 250, y: 1560 + rand3() * 360, h: 250 + rand3() * 180, c: GREENS[Math.floor(rand3() * 2)], w: 10 };
  });
  const stars = Array.from({ length: 26 }, (_, i) => ({ x: (i * 173) % 1080, y: (i * 89) % 330, r: 1.4 + ((i * 7) % 3) * 0.7, o: 0.25 + ((i * 13) % 10) / 22 }));

  return (
    <AbsoluteFill style={{ backgroundColor: '#101f3d' }}>
      <svg viewBox="0 0 1080 1920" width="1080" height="1920">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#131f42" />
            <stop offset="100%" stopColor="#2a4a7f" />
          </linearGradient>
          <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a5a50" />
            <stop offset="100%" stopColor="#0b2e30" />
          </linearGradient>
          <linearGradient id="pathG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7d9c58" />
            <stop offset="100%" stopColor="#93b264" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0%" stopColor="#ffd98a" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#ffca66" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#ffca66" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="vig" cx="50%" cy="42%" r="78%">
            <stop offset="68%" stopColor="#020618" stopOpacity="0" />
            <stop offset="100%" stopColor="#020618" stopOpacity="0.45" />
          </radialGradient>
        </defs>

        {/* BACKGROUND layer */}
        <g transform={cam(560, 950, 1 + 0.05 * p)}>
          <rect x="-80" y="-80" width="1240" height="560" fill="url(#sky)" />
          {stars.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#cfe0ff" opacity={s.o} />
          ))}
          <rect x="-80" y="420" width="1240" height="130" fill="#256b52" />
          <House x={92} y={462} s={0.92} />
          <House x={318} y={470} s={0.78} />
          <House x={856} y={466} s={0.88} />
          <House x={1004} y={458} s={0.72} />
          <RoundTree x={196} y={470} s={0.95} />
          <RoundTree x={492} y={466} s={0.8} />
          <RoundTree x={636} y={472} s={1.0} />
          <RoundTree x={756} y={464} s={0.75} />
          <Palm x={252} y={478} s={1.05} />
          <Palm x={706} y={480} s={0.9} />
          <Palm x={1036} y={482} s={1.1} />
        </g>

        {/* MID layer: field, path, lamp, farmer */}
        <g transform={cam(560, 980, 1 + 0.105 * p)}>
          <rect x="-120" y="470" width="1320" height="1560" fill="url(#field)" />
          {farClumps.map((c, i) => (
            <Clump key={i} x={c.x} y={c.y} h={c.h} color={c.c} w={c.w} />
          ))}
          {/* winding path to the mound */}
          <path d="M 470 1960 L 640 1960 L 700 1080 Q 704 1010 668 1000 L 596 1000 Q 566 1010 560 1090 Z" fill="url(#pathG)" />
          <ellipse cx="610" cy="1420" rx="46" ry="17" fill="#8a6b48" opacity="0.5" />
          <ellipse cx="586" cy="1700" rx="60" ry="22" fill="#8a6b48" opacity="0.45" />
          <ellipse cx="648" cy="1180" rx="34" ry="12" fill="#8a6b48" opacity="0.5" />
          {midClumps.map((c, i) => (
            <Clump key={i} x={c.x} y={c.y} h={c.h} color={c.c} w={c.w} />
          ))}
          {/* mound */}
          <ellipse cx="722" cy="1032" rx="245" ry="72" fill="#7d5f43" />
          <ellipse cx="722" cy="1018" rx="225" ry="60" fill="#8f6f4e" />
          {/* bucket */}
          <g transform="translate(606 1006)">
            <path d="M -54 -60 L 54 -60 L 43 56 L -43 56 Z" fill="#ccd2da" stroke="#5a6472" strokeWidth="4" strokeLinejoin="round" />
            <path d="M -50 -60 Q 0 -104 50 -60" fill="none" stroke="#6a7482" strokeWidth="5" />
            <ellipse cx="0" cy="-60" rx="54" ry="12" fill="#aeb6c2" stroke="#5a6472" strokeWidth="3.5" />
            <ellipse cx="0" cy="-59" rx="46" ry="9" fill="#a8dcd6" />
          </g>
          {/* bamboo lamp pole */}
          <rect x="794" y="556" width="17" height="478" rx="8" fill="#d9a75f" />
          {[614, 672, 730, 788, 846, 904, 962].map((y) => (
            <line key={y} x1="794" y1={y} x2="811" y2={y} stroke="#b9863f" strokeWidth="3" />
          ))}
          <rect x="664" y="548" width="150" height="16" rx="8" fill="#d9a75f" />
          <line x1="676" y1="564" x2="676" y2="598" stroke="#333" strokeWidth="4" />
          {/* lamp glow */}
          <circle cx="676" cy="646" r="150" fill="url(#glow)" opacity={0.75 * flick} />
          <circle cx="676" cy="646" r="66" fill="url(#glow)" opacity={0.9 * flick} />
          <polygon points="642,630 710,630 690,598 662,598" fill="#546a8a" stroke="#2c3a52" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="676" cy="642" r="15" fill="#ffe9a8" opacity={0.75 + 0.25 * flick} />
          {/* moths */}
          {Array.from({ length: 9 }, (_, i) => (
            <Moth key={i} cx={676} cy={646} r={46 + (i % 4) * 26} speed={0.7 + (i % 3) * 0.35} phase={i * 0.83} size={13} frame={frame} />
          ))}
          {Array.from({ length: 3 }, (_, i) => (
            <Moth key={`f${i}`} cx={676} cy={646} r={70 + i * 18} speed={1} phase={i * 0.37 + 0.2} size={13} frame={frame} fall />
          ))}
          <Farmer frame={frame} />
        </g>

        {/* FOREGROUND layer */}
        <g transform={cam(540, 1700, 1 + 0.18 * p)}>
          {fgClumps.map((c, i) => (
            <Clump key={i} x={c.x} y={c.y} h={c.h} color={c.c} w={c.w} />
          ))}
        </g>

        <rect x="0" y="0" width="1080" height="1920" fill="url(#vig)" />
      </svg>
    </AbsoluteFill>
  );
};
