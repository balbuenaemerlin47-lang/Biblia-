import React from 'react';
import {Composition} from 'remotion';
import {Prueba} from './Video';
import {DURATION, FPS} from './timeline';
import {Film} from './film/Film';
import {karansebes} from './film/karansebes';
import {maraton} from './film/maraton';
// cada película es una historia (Story) animada por el mismo motor
const Karansebes: React.FC = () => <Film story={karansebes} />;
const Maraton: React.FC = () => <Film story={maraton} />;
export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Short" component={Prueba} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  <Composition id="Karansebes" component={Karansebes} durationInFrames={karansebes.DURATION} fps={30} width={1080} height={1920} />
  <Composition id="Maraton" component={Maraton} durationInFrames={maraton.DURATION} fps={30} width={1080} height={1920} />
  </>
);
