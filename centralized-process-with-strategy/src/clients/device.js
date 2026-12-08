import '@soundworks/helpers/polyfills.js';
import { Client } from '@soundworks/core/client.js';
import { loadConfig, launcher } from '@soundworks/helpers/node.js';

import {
  AudioContext,
  GainNode,
} from 'node-web-audio-api';
import {
  decibelToLinear,
} from '@ircam/sc-utils';

import { triggerSine } from './synths/sine.js';
import { triggerAudioBuffer } from './synths/audio-buffer.js';

async function bootstrap() {
  const config = loadConfig(process.env.ENV, import.meta.url);
  const client = new Client(config);

  launcher.register(client);

  await client.start();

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

  global.onUpdate('note', function() {
    switch (global.get('sonificationStrategy')) {
      case 'sine': {
        triggerSine(audioContext, volume, global);
        break;
      }
      case 'audio-buffer': {
        triggerAudioBuffer(audioContext, volume, global);
        break;
      }
    }
  });
}

// The launcher allows to launch multiple clients in the same terminal window
// e.g. `EMULATE=10 npm run watch thing` to run 10 clients side-by-side
launcher.execute(bootstrap, {
  numClients: process.env.EMULATE ? parseInt(process.env.EMULATE) : 1,
  moduleURL: import.meta.url,
});
