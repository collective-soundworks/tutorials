import '@soundworks/helpers/polyfills.js';
import { Client } from '@soundworks/core/client.js';
import { loadConfig, launcher } from '@soundworks/helpers/node.js';

import {
  AudioContext,
  GainNode,
  OscillatorNode,
} from 'node-web-audio-api';
import {
  decibelToLinear,
  midiToFrequency,
} from '@ircam/sc-utils';

// - General documentation: https://soundworks.dev/
// - API documentation:     https://soundworks.dev/api
// - Issue Tracker:         https://github.com/collective-soundworks/soundworks/issues
// - Wizard & Tools:        `npx soundworks`

async function bootstrap() {
  const config = loadConfig(process.env.ENV, import.meta.url);
  const client = new Client(config);

  // Eventually register plugins
  // client.pluginManager.register('my-plugin', plugin);

  // https://soundworks.dev/tools/helpers.html#nodelauncher
  launcher.register(client);

  await client.start();

  console.log(`Hello ${client.config.app.name}!`);

  const audioContext = new AudioContext();
  const global = await client.stateManager.attach('global');

  // handle general volume update
  const volume = new GainNode(audioContext, { gain: decibelToLinear(global.get('volume')) });
  volume.connect(audioContext.destination);

  global.onUpdate('volume', value => {
    const now = audioContext.currentTime;
    const gain = decibelToLinear(value);
    volume.gain.setTargetAtTime(gain, now, 0.001);
  });

  global.onUpdate('note', note => {
    const frequency = midiToFrequency(note);
    const now = audioContext.currentTime;
    const duration = global.get('period') * 4;
    const osc = new OscillatorNode(audioContext, { frequency });
    const env = new GainNode(audioContext, { gain: 0 });
    osc.connect(env).connect(volume);

    env.gain
      .setValueAtTime(0, now)
      .linearRampToValueAtTime(1, now + 0.01)
      .exponentialRampToValueAtTime(0.001, now + duration);

    osc.start(now);
    osc.stop(now + duration);
  });
}

// The launcher allows to launch multiple clients in the same terminal window
// e.g. `EMULATE=10 npm run watch thing` to run 10 clients side-by-side
launcher.execute(bootstrap, {
  numClients: process.env.EMULATE ? parseInt(process.env.EMULATE) : 1,
  moduleURL: import.meta.url,
});
