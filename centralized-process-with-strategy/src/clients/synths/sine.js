import {
  midiToFrequency,
} from '@ircam/sc-utils';
import {
  GainNode,
  OscillatorNode,
} from 'node-web-audio-api';

export function triggerSine(audioContext, output, global) {
  const note = global.get('note');
  const frequency = midiToFrequency(note);
  const now = audioContext.currentTime;
  const duration = global.get('period') * 4;
  const osc = new OscillatorNode(audioContext, { frequency });
  const env = new GainNode(audioContext, { gain: 0 });
  osc.connect(env).connect(output);

  env.gain
    .setValueAtTime(0, now)
    .linearRampToValueAtTime(1, now + 0.01)
    .exponentialRampToValueAtTime(0.001, now + duration);

  osc.start(now);
  osc.stop(now + duration);
}