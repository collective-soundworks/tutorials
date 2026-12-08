import {
  AudioBufferSourceNode
} from 'node-web-audio-api';
import fs from 'node:fs';
import path from 'node:path';

let buffer;

export async function triggerAudioBuffer(audioContext, output, global) {
  if (!buffer) {
    const pathname = path.join('public', 'clack.wav');
    const file = fs.readFileSync(pathname);
    buffer = await audioContext.decodeAudioData(file.buffer);
  }

  const note = global.get('note');
  const baseMidiNote = global.get('baseMidiNote');
  const interval = note - baseMidiNote;
  const src = new AudioBufferSourceNode(audioContext, { buffer: buffer });
  src.connect(output);
  src.detune.value = interval * 100; // midi to midicent
  src.start();
}