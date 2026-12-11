// Loads main.js with the stand-in for obsidian and settings like a fresh vault in English.
const Module = require('module');
const stub = require('./obsidian-stub');

const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'obsidian') return stub;
  return load.call(this, request, parent, isMain);
};

const TCC = require('../main.js');
const I = TCC.internals;
I.compile({
  ...I.DEFAULT_SETTINGS, language: 'en', ownerMarker: '👤', myName: 'Sam Taylor', everyoneWords: 'all',
  projectTagPrefix: '#project/', dateFormat: 'YYYY-MM-DD', deadlineWord: 'by', uncertainSuffix: '(assumed)',
});

// A task object as Tasks gives it, enough for the pure functions.
const task = (desc, o = {}) => {
  const m = (d) => (d ? stub.moment(d, 'YYYY-MM-DD') : null);
  return {
    description: desc, priority: o.priority || '3', status: { type: o.type || 'TODO', name: o.type || 'Todo', symbol: ' ' },
    dueDate: m(o.due), scheduledDate: m(o.scheduled), createdDate: m(o.created), doneDate: m(o.done), cancelledDate: m(o.cancelled),
    tags: o.tags || [], path: o.path || 'Projects/Acme.md', taskLocation: { lineNumber: o.line || 0, path: o.path || 'Projects/Acme.md' },
    blockLink: o.block ? ' ^' + o.block : '',
  };
};

module.exports = { I, stub, task };
