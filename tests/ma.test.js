import assert from 'node:assert/strict';
import test from 'node:test';

let moduleId = 0;
const freshAPI = () => import(`../src/api/ma.js?test=${moduleId++}`);
const entry = { entry_id: 'test-entry', domain: 'mass_queue' };
const track = { uri: 'library://track/1', name: 'Test track' };

function fakeHass(response, { fallback = false } = {}) {
  const calls = [];
  return {
    calls,
    states: {},
    async callService(...args) {
      calls.push({ transport: 'service', args });
      if (fallback) throw new Error('Use WebSocket fallback');
      return response;
    },
    async callWS(message) {
      calls.push({ transport: 'ws', message });
      if (message.type === 'config_entries/get') return [entry];
      return response;
    }
  };
}

for (const [label, wrap] of [
  ['legacy nested response', data => ({ context: {}, response: { response: data } })],
  ['legacy direct response', data => ({ context: {}, response: data })],
  ['Queue Actions 1.0', data => ({ context: {}, response: { result: data } })],
  ['REST service envelope', data => ({ service_response: { result: data } })],
  ['direct payload', data => data]
]) {
  for (const fallback of [false, true]) {
    test(`${label} reads a provider library via ${fallback ? 'WebSocket' : 'callService'}`, async () => {
      const api = await freshAPI();
      const hass = fakeHass(wrap([track]), { fallback });
      assert.deepEqual(await api.getLibraryTracksByProvider(hass, 'account-id', { limit: 3 }), [track]);
      const command = fallback
        ? hass.calls.find(c => c.message?.type === 'call_service').message
        : hass.calls.find(c => c.transport === 'service').args[2];
      const data = fallback ? command.service_data : command;
      assert.equal(data.config_entry_id, entry.entry_id);
      assert.equal(data.data.provider, 'account-id');
      assert.equal(data.data.limit, 3);
    });
  }
}

test('discovers both available Apple Music accounts and filters unrelated providers', async () => {
  const api = await freshAPI();
  const bruno = { type: 'music', domain: 'apple_music', name: 'Bruno', available: true };
  const maria = { type: 'music', domain: 'apple_music', name: 'Maria', available: true };
  const hass = fakeHass({ response: { result: [
    bruno, maria,
    { type: 'music', available: false },
    { type: 'player', available: true }
  ] } });
  assert.deepEqual(await api.getMusicProviders(hass), [bruno, maria]);
});

test('a failed account lookup can recover instead of caching an empty result', async () => {
  const api = await freshAPI();
  const hass = fakeHass(undefined);
  hass.callService = async () => { throw new Error('Not loaded yet'); };
  assert.deepEqual(await api.getMusicProviders(hass), []);
  const account = { type: 'music', name: 'Recovered', available: true };
  hass.callService = async () => ({ response: { result: [account] } });
  assert.deepEqual(await api.getMusicProviders(hass), [account]);
});

test('new empty results stay empty', async () => {
  const api = await freshAPI();
  assert.deepEqual(await api.getLibraryTracksByProvider(fakeHass({ response: { result: [] } }), 'account-id'), []);
});

test('Music Assistant library responses retain their items envelope', async () => {
  const api = await freshAPI();
  const hass = fakeHass({ response: { items: [track], result: 'metadata' } });
  assert.deepEqual(await api.getLibrary(hass, 'ma-entry', 'tracks'), [track]);
});

test('Music Assistant search preserves categorized results', async () => {
  const api = await freshAPI();
  const hass = fakeHass({ response: { tracks: [track], result: 'metadata' } });
  const found = await api.search(hass, 'ma-entry', 'Test');
  assert.deepEqual(found.tracks, [track]);
  assert.deepEqual(found.albums, []);
});

test('browse_media retains its entity-keyed response', async () => {
  const api = await freshAPI();
  const media = { title: 'Library', children: [] };
  const hass = fakeHass({ response: { 'media_player.test': media } });
  assert.deepEqual(await api.browse(hass, 'media_player.test'), media);
});
