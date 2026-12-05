import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Img, Audio, Sequence, staticFile,
  useCurrentFrame, useVideoConfig, interpolate, spring,
  delayRender, continueRender, Easing,
} from 'remotion';
import tokens from '../public/voice/tokens.json';

const FPS = 30;
const OUTLINE = '#2a2138';
const SKIN = '#f2b183';
const SKIN_D = '#e09a5f';
const ms2f = (ms) => Math.round((ms / 1000) * FPS);

const S = tokens.sentences; // { "1": {startMs, endMs}, ... }
const sentStart = (n) => ms2f(S[String(n)].startMs);
const TOTAL_F = ms2f(tokens.totalSec * 1000) + 18;

// ---------- font ----------
const useFont = () => {
  const [handle] = useState(() => delayRender('load-font'));
  useEffect(() => {
    const face = new FontFace('Montserrat', `url(${staticFile('fonts/Montserrat-ExtraBold.ttf')})`, { weight: '800' });
    face.load().then(() => { document.fonts.add(face); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [handle]);
};

// ---------- moths ----------
const Moth = ({ frame, i, fall, cx, cy, tx }) => {
  const t = frame / FPS;
  const phase = i * 0.83 + (fall ? 0.31 : 0);
  let x, y, op = 1;
  if (fall) {
    const p = (t * 0.085 + phase) % 1;
    const ang = phase * 6.28 + p * 5.2;
    const r = 92 * (1 - p * 0.6);
    x = cx + Math.cos(ang) * r - p * (tx ? tx - cx : 0) * p;
    y = cy + Math.sin(ang) * r * 0.5 + p * p * 300;
    op = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;
  } else {
    const ang = phase * 6.28 + t * (0.7 + (i % 3) * 0.33);
    const r = 42 + (i % 4) * 27;
    x = cx + Math.cos(ang) * r;
    y = cy + Math.sin(ang * 1.3 + phase) * r * 0.46;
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

// ---------- farmer (parameterised) ----------
const Farmer = ({ frame, expr, stalk }) => {
  const smile = expr === 'smile';
  const blink = (frame % 97 >= 88 && frame % 97 <= 91);
  const breathe = Math.sin((frame / FPS) * ((2 * Math.PI) / 2.6)) * 2.4;
  return (
    <g>
      <ellipse cx="0" cy="4" rx="128" ry="20" fill="rgba(0,0,0,0.35)" />
      <path d="M -122 0 Q -128 -46 -84 -54 L 0 -38 L 84 -54 Q 128 -46 122 0 Q 0 16 -122 0 Z" fill="#33549e" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
      <path d="M -84 -54 L 0 -38 L 84 -54" fill="none" stroke="#26406e" strokeWidth="4" />
      <ellipse cx="-92" cy="-8" rx="21" ry="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
      <ellipse cx="92" cy="-8" rx="21" ry="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
      <g transform={`translate(0 ${breathe})`}>
        <path d="M -58 -48 C -65 -118 -57 -170 -44 -198 Q 0 -214 44 -198 C 57 -170 65 -118 58 -48 Q 0 -34 -58 -48 Z" fill="#9c6b3f" stroke={OUTLINE} strokeWidth="5" />
        <path d="M 12 -206 Q 46 -196 52 -120 Q 56 -76 50 -44 Q 26 -36 12 -38 Z" fill="rgba(0,0,0,0.13)" />
        <polygon points="-21,-200 0,-180 21,-200 14,-210 -14,-210" fill="#7d5430" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
        <line x1="2" y1="-176" x2="2" y2="-52" stroke="#7d5430" strokeWidth="3" />
        {[-148, -116, -84].map((cy) => (<circle key={cy} cx="2" cy={cy} r="4.4" fill="#5f3f22" />))}
        <path d="M -50 -182 C -88 -156 -100 -108 -88 -68" fill="none" stroke={OUTLINE} strokeWidth="16" strokeLinecap="round" />
        <path d="M -50 -182 C -88 -156 -100 -108 -88 -68" fill="none" stroke="#9c6b3f" strokeWidth="9" strokeLinecap="round" />
        <path d="M 50 -182 C 88 -156 100 -108 88 -68" fill="none" stroke={OUTLINE} strokeWidth="16" strokeLinecap="round" />
        <path d="M 50 -182 C 88 -156 100 -108 88 -68" fill="none" stroke="#9c6b3f" strokeWidth="9" strokeLinecap="round" />
        <line x1="-88" y1="-68" x2="-40" y2="-42" stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
        <line x1="88" y1="-68" x2="40" y2="-42" stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
        <circle cx="-36" cy="-40" r="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3" />
        <circle cx="36" cy="-40" r="10" fill={SKIN} stroke={OUTLINE} strokeWidth="3" />
        {stalk && (
          <g transform="translate(46 -46) rotate(24)">
            <path d="M 0 0 Q 6 -70 26 -118" fill="none" stroke="#c9a437" strokeWidth="5" strokeLinecap="round" />
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <ellipse key={k} cx={14 + k * 4.5} cy={-72 - k * 9} rx="6" ry="13" fill="#eec95f" stroke="#b9863f" strokeWidth="2" transform={`rotate(${28 + k * 5} ${14 + k * 4.5} ${-72 - k * 9})`} />
            ))}
            {[0, 1, 2, 3].map((k) => (
              <ellipse key={k} cx={8 + k * 3} cy={-84 - k * 9} rx="5.4" ry="11" fill="#e2b84e" stroke="#b9863f" strokeWidth="2" transform={`rotate(${-24 - k * 4} ${8 + k * 3} ${-84 - k * 9})`} />
            ))}
          </g>
        )}
        <rect x="-13" y="-228" width="26" height="24" fill={SKIN_D} />
        <g>
          <circle cx="-65" cy="-266" r="12" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="65" cy="-266" r="12" fill={SKIN} stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="0" cy="-272" r="65" fill={SKIN} stroke={OUTLINE} strokeWidth="5.5" />
          <path d="M -116 -312 L 116 -312 L 30 -376 L -30 -376 Z" fill="#eec95f" stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
          <line x1="-84" y1="-330" x2="84" y2="-330" stroke="#c9a437" strokeWidth="4" />
          <line x1="-54" y1="-350" x2="54" y2="-350" stroke="#c9a437" strokeWidth="4" />
          <circle cx="0" cy="-378" r="7" fill="#d9b84a" stroke={OUTLINE} strokeWidth="3" />
          {smile && !blink ? (
            <g fill={OUTLINE}><circle cx="-25" cy="-272" r="6" /><circle cx="25" cy="-272" r="6" /></g>
          ) : (
            <g stroke={OUTLINE} strokeWidth="5" strokeLinecap="round">
              <line x1="-33" y1="-272" x2="-17" y2="-272" /><line x1="17" y1="-272" x2="33" y2="-272" />
            </g>
          )}
          {smile && (<g fill="rgba(240,120,90,0.35)"><circle cx="-40" cy="-250" r="8" /><circle cx="40" cy="-250" r="8" /></g>)}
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

// ---------- sprayer (side view, walking) ----------
const Sprayer = ({ frame }) => {
  const t = frame / FPS;
  const swing = Math.sin(t * 5.2) * 16;
  const bob = Math.abs(Math.sin(t * 5.2)) * -4;
  const mist = Array.from({ length: 16 }, (_, k) => {
    const p = ((t * 0.9 + k * 0.37) % 1);
    return { x: 128 + p * 120, y: -52 + p * 46 + Math.sin(k * 7.3) * 12 * p, r: 3 + p * 9, o: 0.5 * (1 - p) };
  });
  return (
    <g transform={`translate(0 ${bob})`}>
      {/* legs */}
      <line x1="-6" y1="-88" x2={-10 + swing} y2="-4" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" />
      <line x1="-6" y1="-88" x2={-10 + swing} y2="-4" stroke="#33549e" strokeWidth="10" strokeLinecap="round" />
      <line x1="8" y1="-88" x2={12 - swing} y2="-4" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" />
      <line x1="8" y1="-88" x2={12 - swing} y2="-4" stroke="#33549e" strokeWidth="10" strokeLinecap="round" />
      {/* tank on back */}
      <rect x="-52" y="-196" width="42" height="86" rx="12" fill="#e8e4da" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="-52" y="-178" width="42" height="12" fill="#3f9e63" />
      {/* torso leaning forward */}
      <path d="M -34 -198 Q 26 -206 34 -160 L 26 -92 Q -8 -84 -30 -96 Q -40 -150 -34 -198 Z" fill="#3f7d5a" stroke={OUTLINE} strokeWidth="5" />
      {/* arm + wand */}
      <path d="M 22 -178 Q 58 -150 66 -104" fill="none" stroke={OUTLINE} strokeWidth="14" strokeLinecap="round" />
      <path d="M 22 -178 Q 58 -150 66 -104" fill="none" stroke="#3f7d5a" strokeWidth="8" strokeLinecap="round" />
      <line x1="66" y1="-104" x2="126" y2="-58" stroke="#555" strokeWidth="6" strokeLinecap="round" />
      {/* head + cap */}
      <circle cx="16" cy="-232" r="34" fill={SKIN} stroke={OUTLINE} strokeWidth="5" />
      <path d="M -20 -244 Q 18 -268 54 -246 L 66 -238 Q 20 -228 -14 -234 Z" fill="#3f9e63" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="27" cy="-230" r="4" fill={OUTLINE} />
      <line x1="22" y1="-208" x2="38" y2="-208" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
      {/* mist */}
      {mist.map((m, k) => (<circle key={k} cx={m.x} cy={m.y} r={m.r} fill="#dff3ff" opacity={m.o} />))}
    </g>
  );
};

// ---------- scenes ----------
const NightWide = ({ frame, from, punch, smileAt }) => {
  const lf = frame - from;
  const base = punch ? 1.15 : 1.0;
  const scale = base + 0.07 * Math.min(1, Math.max(0, lf / (5 * FPS)));
  const expr = smileAt !== null && frame >= smileAt ? 'smile' : 'flat';
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0b1e3a' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '54% 42%' }}>
        <Img src={staticFile('bg-night.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
          {Array.from({ length: 7 }, (_, i) => (<Moth key={i} frame={frame} i={i} cx={722} cy={460} />))}
          <g transform="translate(408 1425)"><Farmer frame={frame} expr={expr} /></g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const LampCrop = ({ frame, bucket }) => {
  const scale = 2.0;
  const left = bucket ? 540 - 688 * scale : 560 - 722 * scale;
  const top = bucket ? 860 - 778 * scale : 640 - 460 * scale;
  const flick = 0.82 + 0.18 * Math.sin(frame * 0.85) * Math.sin(frame * 0.33 + 1);
  const ripple = (frame % 45) / 45;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0b1e3a' }}>
      <Img src={staticFile('bg-night.webp')} style={{ position: 'absolute', width: 1080 * scale, height: 1920 * scale, left, top }} />
      {!bucket && (
        <div style={{ position: 'absolute', left: 560, top: 640, width: 420, height: 420, transform: 'translate(-50%,-50%)', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,208,110,0.55) 0%, rgba(255,180,80,0.18) 45%, rgba(255,180,80,0) 70%)', mixBlendMode: 'screen', opacity: flick }} />
      )}
      <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        {bucket ? (
          <>
            {Array.from({ length: 3 }, (_, i) => (<Moth key={i} frame={frame} i={i} fall cx={560} cy={300} tx={540} />))}
            {Array.from({ length: 5 }, (_, i) => (<Moth key={`o${i}`} frame={frame} i={i + 3} cx={560} cy={300} />))}
            <ellipse cx="540" cy="800" rx={14 + ripple * 44} ry={(14 + ripple * 44) * 0.32} fill="none" stroke="#cfe8ff" strokeWidth="3" opacity={0.75 * (1 - ripple)} />
          </>
        ) : (
          Array.from({ length: 11 }, (_, i) => (<Moth key={i} frame={frame} i={i} cx={560} cy={640} />))
        )}
      </svg>
    </AbsoluteFill>
  );
};

const DaySpray = ({ frame, from, dur }) => {
  const lf = frame - from;
  const p = Math.min(1, lf / Math.max(1, dur));
  const x = interpolate(p, [0, 1], [150, 640]);
  const scale = 1 + 0.06 * p;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#7db3d9' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '50% 60%' }}>
        <Img src={staticFile('bg-day.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={x} cy="1330" rx="110" ry="16" fill="rgba(0,0,0,0.25)" />
          <g transform={`translate(${x} 1330) scale(1.55)`}><Sprayer frame={frame} /></g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const StemPush = ({ frame, from, dur }) => {
  const p = Math.min(1, Math.max(0, (frame - from) / Math.max(1, dur)));
  const scale = interpolate(p, [0, 1], [1.02, 1.17], { easing: Easing.inOut(Easing.quad) });
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#06231f' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '50% 44%' }}>
        <Img src={staticFile('bg-stem.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    </AbsoluteFill>
  );
};

const GoldFinal = ({ frame, from, dur }) => {
  const p = Math.min(1, Math.max(0, (frame - from) / Math.max(1, dur)));
  const scale = interpolate(p, [0, 1], [1.09, 1.0]);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#3a2a10' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: '50% 55%' }}>
        <Img src={staticFile('bg-gold.webp')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
          <g transform="translate(540 1620) scale(1.3)"><Farmer frame={frame} expr="smile" stalk /></g>
        </svg>
      </div>
    </AbsoluteFill>
  );
};

// ---------- captions ----------
const Captions = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chunks = tokens.chunks;
  const idx = chunks.findIndex((c, i) => {
    const start = ms2f(c.startMs);
    const end = i + 1 < chunks.length ? ms2f(chunks[i + 1].startMs) : ms2f(c.endMs) + 8;
    return frame >= start && frame < end;
  });
  if (idx < 0) return null;
  const c = chunks[idx];
  const p = spring({ frame: frame - ms2f(c.startMs), fps, config: { damping: 13, mass: 0.55 } });
  const scale = interpolate(p, [0, 1], [0.82, 1]);
  return (
    <div style={{ position: 'absolute', top: 1305, left: 0, width: 1080, display: 'flex', justifyContent: 'center', padding: '0 92px', boxSizing: 'border-box' }}>
      <div style={{
        transform: `scale(${scale})`, fontFamily: 'Montserrat, sans-serif', fontWeight: 800,
        fontSize: 62, lineHeight: 1.16, textAlign: 'center', textTransform: 'uppercase',
        color: '#FFD21F', WebkitTextStroke: '2px rgba(10,10,10,0.95)',
        textShadow: '3px 3px 0 #0a0a0a, -3px 3px 0 #0a0a0a, 3px -3px 0 #0a0a0a, -3px -3px 0 #0a0a0a, 0 8px 18px rgba(0,0,0,0.5)',
      }}>{c.text}</div>
    </div>
  );
};

// ---------- main ----------
export const DemoFinal = () => {
  useFont();
  const frame = useCurrentFrame();
  const smileChunk = tokens.chunks.find((c) => c.text.startsWith('the biggest'));
  const smileAt = smileChunk ? ms2f(smileChunk.startMs) : null;
  const bounds = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => sentStart(n));
  const shotDur = (n) => (n < 8 ? bounds[n] - bounds[n - 1] : TOTAL_F - bounds[n - 1]);
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Sequence from={bounds[0]} durationInFrames={shotDur(1)}>
        <NightWide frame={frame} from={bounds[0]} punch={false} smileAt={null} />
      </Sequence>
      <Sequence from={bounds[1]} durationInFrames={shotDur(2)}>
        <NightWide frame={frame} from={bounds[1]} punch smileAt={smileAt} />
      </Sequence>
      <Sequence from={bounds[2]} durationInFrames={shotDur(3)}>
        <LampCrop frame={frame} bucket={false} />
      </Sequence>
      <Sequence from={bounds[3]} durationInFrames={shotDur(4)}>
        <LampCrop frame={frame} bucket />
      </Sequence>
      <Sequence from={bounds[4]} durationInFrames={shotDur(5)}>
        <DaySpray frame={frame} from={bounds[4]} dur={shotDur(5)} />
      </Sequence>
      <Sequence from={bounds[5]} durationInFrames={shotDur(6)}>
        <StemPush frame={frame} from={bounds[5]} dur={shotDur(6)} />
      </Sequence>
      <Sequence from={bounds[6]} durationInFrames={shotDur(7)}>
        <LampCrop frame={frame} bucket={false} />
      </Sequence>
      <Sequence from={bounds[7]} durationInFrames={shotDur(8)}>
        <GoldFinal frame={frame} from={bounds[7]} dur={shotDur(8)} />
      </Sequence>

      <Captions />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 92% 72% at 50% 42%, rgba(2,6,24,0) 68%, rgba(2,6,24,0.38) 100%)' }} />

      <Audio src={staticFile('music.mp3')} volume={0.13} />
      <Audio src={staticFile('voice/voice.mp3')} volume={1} />
      {bounds.slice(1).map((b) => (
        <Sequence key={b} from={Math.max(0, b - 5)} durationInFrames={14}>
          <Audio src={staticFile('whoosh.mp3')} volume={0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
