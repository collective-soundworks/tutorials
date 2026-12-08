import '@soundworks/helpers/polyfills.js';
import { Client } from '@soundworks/core/client.js';
import { loadConfig, launcher } from '@soundworks/helpers/browser.js';
import { html, render } from 'lit';

// - General documentation: https://soundworks.dev/
// - API documentation:     https://soundworks.dev/api
// - Issue Tracker:         https://github.com/collective-soundworks/soundworks/issues
// - Wizard & Tools:        `npx soundworks`

import '@ircam/sc-components/sc-text.js';
import '@ircam/sc-components/sc-toggle.js';
import '@ircam/sc-components/sc-slider.js';
import '@ircam/sc-components/sc-radio.js';


async function main($container) {
  const config = loadConfig();
  const client = new Client(config);

  // cf. https://soundworks.dev/tools/helpers.html#browserlauncher
  launcher.register(client, {
    initScreensContainer: $container,
    reloadOnVisibilityChange: false,
  });

  await client.start();

  const global = await client.stateManager.attach('global');
  global.onUpdate(renderApp, true);

  console.log(global.getDescription('sonificationStrategy').list);

  function renderApp() {
    render(html`
      <div class="controller-layout">
        <header>
          <h1>${client.config.app.name} | ${client.role}</h1>
          <sw-audit .client="${client}"></sw-audit>
        </header>
        <section>
          <p>Hello ${client.config.app.name}!</p>

          <div>
            <sc-text>start</sc-text>
            <sc-toggle
              ?active=${global.get('start')}
              @change=${e => global.set('start', e.detail.value)}
            ></sc-toggle>
          </div>
          <div>
            <sc-text>volume</sc-text>
            <sc-slider
              number-box
              value=${global.get('volume')}
              min=${global.getDescription('volume').min}
              max=${global.getDescription('volume').max}
              @input=${e => global.set('volume', e.detail.value)}
            ></sc-slider>
          </div>
          <div>
            <sc-text>period</sc-text>
            <sc-slider
              number-box
              value=${global.get('period')}
              min=${global.getDescription('period').min}
              max=${global.getDescription('period').max}
              @input=${e => global.set('period', e.detail.value)}
            ></sc-slider>
          </div>
          <div>
            <sc-text>baseMidiNote</sc-text>
            <sc-slider
              number-box
              value=${global.get('baseMidiNote')}
              min=${global.getDescription('baseMidiNote').min}
              max=${global.getDescription('baseMidiNote').max}
              @input=${e => global.set('baseMidiNote', e.detail.value)}
            ></sc-slider>
          </div>
          <div>
            <sc-text>arpeggio</sc-text>
            <sc-text
              editable
              @change=${function(e) {
                const str = e.detail.value.trim();
                const arpeggio = str
                  .split(',') // ['az ', ]
                  .map(el => {
                    el = el.trim();
                    el = parseFloat(el);
                    if (Number.isFinite(el)) {
                      return el;
                    } else {
                      return null;
                    }
                  }) // [0, null, ]
                  .filter(el => el !== null);

                global.set('arpeggio', arpeggio);
               }}
              value=${global.get('arpeggio')}
            ></sc-text>
          </div>
          <div>
            <sc-text>sonification strategy</sc-text>
            <sc-radio
              .options=${global.getDescription('sonificationStrategy').list}
              value=${global.get('sonificationStrategy')}
              @change=${e => global.set('sonificationStrategy', e.detail.value)}
            ></sc-radio>
          </div>
        </section>
      </div>
    `, $container);
  }

  renderApp();
}

launcher.execute(main, {
  numClients: parseInt(new URLSearchParams(window.location.search).get('emulate') || '') || 1,
  width: '50%',
});
