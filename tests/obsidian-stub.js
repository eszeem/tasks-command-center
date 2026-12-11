// A minimal stand-in for the obsidian module, so that the pure functions of main.js can be tested with Node.
const moment = require('moment');

class Component {
  load() {}
  unload() {}
  addChild(c) { return c; }
  register() {}
  registerEvent() {}
  registerDomEvent() {}
  registerInterval() {}
}

module.exports = {
  Component,
  ItemView: class extends Component {},
  Keymap: { isModEvent: () => false },
  MarkdownRenderChild: class extends Component { constructor(el) { super(); this.containerEl = el; } },
  MarkdownRenderer: { render: async () => {} },
  Menu: class { addItem() { return this; } addSeparator() { return this; } showAtMouseEvent() {} },
  Modal: class { constructor(app) { this.app = app; } open() {} close() {} },
  Notice: class { constructor(message) { this.message = message; } hide() {} },
  Platform: { isDesktop: true, isMobile: false },
  Plugin: class extends Component { constructor(app, manifest) { super(); this.app = app; this.manifest = manifest; } },
  PluginSettingTab: class {},
  Setting: class {},
  SuggestModal: class { constructor(app) { this.app = app; } setPlaceholder() {} open() {} },
  debounce: (fn) => fn,
  getLanguage: () => 'en',
  moment,
  requestUrl: async () => ({ status: 200, json: {} }),
  setIcon: () => {},
  setTooltip: () => {},
};
