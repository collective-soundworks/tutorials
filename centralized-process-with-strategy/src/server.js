import '@soundworks/helpers/polyfills.js';
import '@soundworks/helpers/catch-unhandled-errors.js';
import { Server } from '@soundworks/core/server.js';
import { loadConfig, configureHttpRouter } from '@soundworks/helpers/server.js';

// - General documentation: https://soundworks.dev/
// - API documentation:     https://soundworks.dev/api
// - Issue Tracker:         https://github.com/collective-soundworks/soundworks/issues
// - Wizard & Tools:        `npx soundworks`

const config = loadConfig(process.env.ENV, import.meta.url);

console.log(`
--------------------------------------------------------
- launching "${config.app.name}" in "${process.env.ENV || 'default'}" environment
- [pid: ${process.pid}]
--------------------------------------------------------
`);

const server = new Server(config);
configureHttpRouter(server);

server.stateManager.defineClass('global', {
  start: {
    type: 'boolean',
    default: false,
  },
  volume: {
    type: 'float',
    default: 0,
    min: -80,
    max: 12,
  },
  period: {
    type: 'float',
    default: 0.5,
    min: 0.01,
    max: 4,
  },
  note: {
    type: 'float',
    event: true,
  },
  baseMidiNote: {
    type: 'float',
    min: 12,
    max: 80,
    default: 60,
  },
  arpeggio: {
    type: 'any',
    default: [0, 2, 5, 7, 11, 12, 14, 11, 7, 5, 7],
  },
  sonificationStrategy: {
    type: 'enum',
    list: ['sine', 'audio-buffer'],
    default: 'sine',
  },
});

await server.start();

const global = await server.stateManager.create('global');

let timeoutId = null;
let arpeggioIndex = 0;

global.onUpdate('arpeggio', function() {
  arpeggioIndex = 0;
});

function generateNote() {
  const arpeggio = global.get('arpeggio');
  const baseMidiNote = global.get('baseMidiNote');
  const note = baseMidiNote + arpeggio[arpeggioIndex];
  global.set('note', note);

  arpeggioIndex += 1;
  arpeggioIndex = arpeggioIndex % arpeggio.length;

  // call itself recursively every "period"
  timeoutId = setTimeout(generateNote, global.get('period') * 1000);
}

global.onUpdate('start', function(value) {
  if (value) {
    generateNote();
  } else {
    clearTimeout(timeoutId);
  }
});

