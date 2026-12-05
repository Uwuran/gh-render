import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';

const OUTLINE = '#2a2138';
const SKIN = '#f2b183';
const SKIN_D = '#e09a5f';

// moth around the lantern (722,460); fallers spiral down to the bucket (688,760)
const Moth = ({ frame, i, fall }) => {
  const t = frame / 30;
  const phase = i * 0.83 + (fall ? 0.31 : 0);
  let x, y, op = 1;
  if (fall) {
    const p = (t * 0.085 + phase) % 1;
    const ang = phase * 6.28 + p * 5.2;
    const r = 92 * (1 - p * 0.6);
    x = 722 + Math.cos(ang) * r - p * 34;
    y = 460 + Math.sin(ang) * r * 0.5 + p * p * 300;
    op = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;
  } else {
    const ang = phase * 6.28 + t * (0.7 + (i % 3) * 0.33);
    const r = 42 + (i % 4) * 27;
    x = 722 + Math.cos(ang) * r;
    y = 460 + Math.sin(ang * 1.3 + phase) * r * 0.46;
  }
  const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 26 + phase * 9));
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.sin(t * 3 + phase * 7) * 20})`} opacity={op}>
      <g transform={`scale(${flap} 1)`}>
        <path d="M 0 0 L -16 -9 L -13 8 Z" fill="#f5d98a" stroke="#7a5c1e" strokeWidth="1.6" />
        <path d="M 0 0 L 16 -9 L 13 8 Z" fill="#f5d98a" stroke="#7a5c1e" strokeWidth="1.6" />
      </g>
      <ellipse cx="0" cy="0" rx="2.8" ry="6" fill="#8a6a24" />
    </g>
  );
};

const FarmerV2 = ({ frame }) => {
  const smile = frame >= 140;
  const blink = (frame >= 205 && frame <= 209) || (frame >= 256 && frame <= 260);
  const breathe = Math.sin((frame / 30) * ((2 * Math.PI) / 2.6)) * 2.4;
  const tilt = smile
    ? interpolate(frame, [140, 168], [-2.4, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : -2.4;
  return (
    <g transform="translate(408 1425)">
      <ellipse cx="0" cy="4" rx="128" ry="20" fill="rgba(0,0,0,0.35)" />
      {/* crossed legs */}
      <path d="M -122 0 Q -128 -46 -84 -54 L 0 -38 L 84 -54 Q 128 -46 122 0 Q 0 16 -122 0 Z" fill="#33549e" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
      <path d="M -84 -54 L 0 -38 L 84 -54" fill="none" stroke="#26406e" strokeWidth="4" />
      <ellipse cx="-92" cy="-8" rx="21" ry="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
      <ellipse cx="92" cy="-8" rx="21" ry="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
      <g transform={`translate(0 ${breathe})`}>
        {/* torso */}
        <path d="M -58 -48 C -65 -118 -57 -170 -44 -198 Q 0 -214 44 -198 C 57 -170 65 -118 58 -48 Q 0 -34 -58 -48 Z" fill="#9c6b3f" stroke={OUTLINE} strokeWidth="5" />
        <path d="M 12 -206 Q 46 -196 52 -120 Q 56 -76 50 -44 Q 26 -36 12 -38 Z" fill="rgba(0,0,0,0.13)" />
        <polygon points="-21,-200 0,-180 21,-200 14,-210 -14,-210" fill="#7d5430" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
        <line x1="2" y1="-176" x2="2" y2="-52" stroke="#7d5430" strokeWidth="3" />
        {[-148, -116, -84].map((cy) => (
          <circle key={cy} cx="2" cy={cy} r="4.4" fill="#5f3f22" />
        ))}
        {/* arms: sleeves down, forearms resting toward knees, hands */}
        <path d="M -50 -182 C -88 -156 -100 -108 -88 -68" fill="none" stroke={OUTLINE} strokeWidth="16" strokeLinecap="round" />
        <path d="M -50 -182 C -88 -156 -100 -108 -88 -68" fill="none" stroke="#9c6b3f" strokeWidth="9" strokeLinecap="round" />
        <path d="M 50 -182 C 88 -156 100 -108 88 -68" fill="none" stroke={OUTLINE} strokeWidth="16" strokeLinecap="round" />
        <path d="M 50 -182 C 88 -156 100 -108 88 -68" fill="none" stroke="#9c6b3f" strokeWidth="9" strokeLinecap="round" />
        <line x1="-88" y1="-68" x2="-40" y2="-42" stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
        <line x1="88" y1="-68" x2="40" y2="-42" stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
        <circle cx="-36" cy="-40" r="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3" />
        <circle cx="36" cy="-40" r="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3" />
        {/* neck + head */}
        <rect x="-13" y="-228" width="26" height="24" fill={SKIN_D} />
        <g transform={`rotate(${tilt} 0 -272)`}>
          <circle cx="-65" cy="-266" r="12" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="65" cy="-266" r="12" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="0" cy="-272" r="65" fill={SKIN} stroke={OUTLINE} strokeWidth="5.5" />
          {/* conical hat */}
          <path d="M -116 -312 L 116 -312 L 30 -376 L -30 -376 Z" fill="#eec95f" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
          <line x1="-84" y1="-330" x2="84" y2="-330" stroke="#c9a437" strokeWidth="4" />
          <line x1="-54" y1="-350" x2="54" y2="-350" stroke="#c9a437" strokeWidth="4" />
          <circle cx="0" cy="-378" r="7" fill="#d9b84a" stroke={OUTLINE} strokeWidth="3" />
          {/* face */}
          {smile && !blink ? (
            <g fill={OUTLINE}>
              <circle cx="-25" cy="-272" r="6" />
              <circle cx="25" cy="-272" r="6" />
            </g>
          ) : (
            <g stroke={OUTLINE} strokeWidth="5" strokeLinecap="round">
              <line x1="-33" y1="-272" x2="-17" y2="-272" />
              <line x1="17" y1="-272" x2="33" y2="-272" />
            </g>
          )}
          {smile && (
            <g fill="rgba(240,120,90,0.35)">
              <circle cx="-40" cy="-250" r="8" />
              <circle cx="40" cy="-250" r="8" />
            </g>
          )}
          {smile ? (
            <path d="M -16 -240 Q 0 -226 16 -240" fill="none" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
          ) : (
            <line x1="-12" y1="-238" x2="12" y2="-238" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
};

export const DemoV2 = () => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 299], [1, 1.13], {
    easing: Easing.inOut(Easing.quad),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const flick = 0.82 + 0.18 * Math.sin(frame * 0.85) * Math.sin(frame * 0.33 + 1);
  return (
    <AbsoluteFill style={{ backgroundColor: '#0b1e3a' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '54% 42%' }}>
        <Img src={staticFile('bg.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        {/* lantern glow */}
        <div
          style={{
            position: 'absolute',
            left: 722,
            top: 460,
            width: 380,
            height: 380,
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,208,110,0.55) 0%, rgba(255,180,80,0.20) 45%, rgba(255,180,80,0) 70%)',
            mixBlendMode: 'screen',
            opacity: flick,
          }}
        />
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <Moth key={i} frame={frame} i={i} />
          ))}
          {Array.from({ length: 3 }, (_, i) => (
            <Moth key={`f${i}`} frame={frame} i={i} fall />
          ))}
          <FarmerV2 frame={frame} />
        </svg>
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse 90% 70% at 50% 42%, rgba(2,6,24,0) 66%, rgba(2,6,24,0.42) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
