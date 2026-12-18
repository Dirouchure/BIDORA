const mock = require('./mockProvider');
const telebirr = require('./telebirrProvider');
const cbebirr = require('./cbebirrProvider');
const ebirr = require('./ebirrProvider');
const awashbirr = require('./awashbirrProvider');
const amole = require('./amoleProvider');
const mpesa = require('./mpesaProvider');

// All available payment providers
const providers = {
  [mock.name]: mock,
  [telebirr.name]: telebirr,
  [cbebirr.name]: cbebirr,
  [ebirr.name]: ebirr,
  [awashbirr.name]: awashbirr,
  [amole.name]: amole,
  [mpesa.name]: mpesa,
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