import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

// Smoke test: a title that springs in and fades out over 2s.
export const Smoke: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const scale = spring({frame, fps, config: {damping: 12}});
  const opacity = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#111', justifyContent: 'center', alignItems: 'center'}}>
      <div style={{color: '#fff', fontSize: 140, fontFamily: 'sans-serif', fontWeight: 800, transform: `scale(${scale})`, opacity}}>
        Remotion ✓
      </div>
    </AbsoluteFill>
  );
};
