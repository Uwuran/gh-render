import React from 'react';
import { Composition } from 'remotion';
import { Demo } from './Demo.jsx';
import { DemoV2 } from './DemoV2.jsx';
import { DemoFinal } from './DemoFinal.jsx';
import tokens from '../public/voice/tokens.json';

export const Root = () => (
  <>
    <Composition
      id="DemoPetani"
      component={Demo}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="DemoPetaniV2"
      component={DemoV2}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="DemoFinal"
      component={DemoFinal}
      durationInFrames={Math.ceil(tokens.totalSec * 30) + 18}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
