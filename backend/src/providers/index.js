const mock = require('./mockProvider');

// To add a real provider later: create telebirrProvider.js with the same
// functions (initiate, verify, isEnabled) and add it here.
const providers = {
  [mock.name]: mock,
};

function getProvider(name) {
  return providers[name] || null;
}

// only the providers that are switched on
function listProviders() {
  return Object.values(providers)
    .filter((p) => p.isEnabled())
    .map((p) => ({ name: p.name, label: p.label }));
}

module.exports = { getProvider, listProviders };