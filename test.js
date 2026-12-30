// Run with: node test.js
const assert = require('assert');
const { applyFilters, computeDuplicateIds, validateFilter, normalizeItem, itemsToCsv, toSeconds, fromSeconds, Core, core, hlSelect, hlAdd, hlRemove, hlTest, hlRefreshControls, openHilightEditor, updateUI } = require('./gopro-toolkit.user.js');

const clip = (id, extra) => normalizeItem({ id, filename: 'GX010001.MP4', file_size: '1000', captured_at: '2024-06-01T10:00:00Z', type: 'Video', moments_count: '0', ...extra });

// Duplicates: same filename + size + capture time. The oldest upload is the keeper, never marked.
const library = [
  clip('newer', { created_at: '2024-06-03T00:00:00Z' }),
  clip('oldest', { created_at: '2024-06-01T00:00:00Z' }),
  clip('middle', { created_at: '2024-06-02T00:00:00Z' }),
  clip('other-size', { created_at: '2024-06-01T00:00:00Z', file_size: '2000' }),
];
const dups = computeDuplicateIds(library);
assert.deepStrictEqual([...dups].sort(), ['middle', 'newer']);
// Other filters on top of "duplicates only" can never reach the keeper.
assert.deepStrictEqual(applyFilters(library, { duplicatesOnly: 'true', types: 'Video' }, dups).map((i) => i.id).sort(), ['middle', 'newer']);
// Once the original is gone (fresh library), its twin is the keeper and is not marked.
assert.strictEqual(computeDuplicateIds(library.filter((i) => i.id !== 'oldest')).has('middle'), false);

// HiLight filters.
const tagged = [clip('none'), clip('one', { moments_count: '1' }), clip('three', { moments_count: '3' })];
const ids = (f) => applyFilters(tagged, f).map((i) => i.id);
assert.deepStrictEqual(ids({ hilights: 'with' }), ['one', 'three']);
assert.deepStrictEqual(ids({ hilights: 'without' }), ['none']);
assert.deepStrictEqual(ids({ minMoments: '3' }), ['three']);
assert.deepStrictEqual(ids({}), ['none', 'one', 'three']);
assert.ok(validateFilter({ hilights: 'without', minMoments: '2' }));

// HiLight times are milliseconds, including a tag at 0:00.
assert.strictEqual(fromSeconds(90), 90000);
assert.strictEqual(toSeconds(0), 0);
assert.strictEqual(toSeconds(fromSeconds(12.3456)), 12.346);

// Form values are strings. Match local date boundaries to the same instants in UTC.
const pick = (items, f) => applyFilters(items, f).map((i) => i.id);
const day = (n) => `2024-06-0${n}T00:00`;
const at = (n) => new Date(day(n)).toISOString();

// Both dates count. Uploads follow capture by one day.
const dated = [1, 2, 3, 4].map((n) => clip(`d${n}`, { captured_at: at(n), created_at: at(n + 1) }));
dated.push(clip('undated', { captured_at: null, created_at: null }));
const range = { lowerBoundaryDate: day(2), higherBoundaryDate: day(3) };
assert.deepStrictEqual(pick(dated, range), ['d2', 'd3']);
assert.deepStrictEqual(pick(dated, { ...range, dateType: 'uploaded' }), ['d1', 'd2']);
assert.deepStrictEqual(pick(dated, { ...range, intervalType: 'exclude' }), ['d1', 'd4', 'undated']);
assert.deepStrictEqual(pick(dated, { lowerBoundaryDate: day(3) }), ['d3', 'd4']);
assert.deepStrictEqual(pick(dated, { higherBoundaryDate: day(2) }), ['d1', 'd2']);

// Filename matching is case-sensitive and treats missing names as empty strings.
const named = [clip('gx'), clip('gh', { filename: 'GH010002.MP4' }), clip('unnamed', { filename: null })];
assert.deepStrictEqual(pick(named, { fileNameRegex: '^GX' }), ['gx']);
assert.deepStrictEqual(pick(named, { fileNameRegex: '^GX', fileNameMatchType: 'exclude' }), ['gh', 'unnamed']);
assert.deepStrictEqual(pick(named, { fileNameRegex: 'mp4|null' }), []);

// Size limits are exclusive, with 1048576 bytes per MB.
const sized = [1, 2, 3].map((n) => clip(`${n}MB`, { file_size: String(n * 1048576) }));
sized.push(clip('unknown', { file_size: null }));
assert.deepStrictEqual(pick(sized, { minSizeMb: '1' }), ['2MB', '3MB']);
assert.deepStrictEqual(pick(sized, { maxSizeMb: '3' }), ['1MB', '2MB']);
assert.deepStrictEqual(pick(sized, { minSizeMb: '1', maxSizeMb: '3' }), ['2MB']);

// Resolution limits are inclusive. Unknown dimensions fail even a minimum of zero.
const shaped = [['wide', 1920, 1080], ['tall', 1080, 1920], ['4k', 3840, 2160], ['unknown', null, null]]
  .map(([id, width, height]) => clip(id, { width, height }));
assert.deepStrictEqual(pick(shaped, { minWidth: '1920' }), ['wide', '4k']);
assert.deepStrictEqual(pick(shaped, { minHeight: '1920' }), ['tall', '4k']);
assert.deepStrictEqual(pick(shaped, { minWidth: '0' }), ['wide', 'tall', '4k']);
assert.deepStrictEqual(pick(shaped, { minHeight: '0' }), ['wide', 'tall', '4k']);

// Duration limits are inclusive seconds. Clip durations are in milliseconds.
const timed = [9, 10, 30, 31].map((s) => clip(`${s}s`, { source_duration: String(s * 1000) }));
timed.push(clip('unknown'));
assert.deepStrictEqual(pick(timed, { minDuration: '10' }), ['10s', '30s', '31s']);
assert.deepStrictEqual(pick(timed, { maxDuration: '30' }), ['9s', '10s', '30s']);
assert.deepStrictEqual(pick(timed, { minDuration: '10', maxDuration: '30' }), ['10s', '30s']);
assert.deepStrictEqual(pick(timed, { minDuration: '0' }), ['9s', '10s', '30s', '31s']);

// Distinct values make swapped CSV columns visible.
const csvHeader = 'id,filename,title,type,cameraModel,capturedAt,capturedAtTimezone,uploadedAt,sizeBytes,width,height,durationMs,hilightTags,readyToView,itemCount,token';
const full = clip('c1', {
  content_title: 'Title', camera_model: 'Camera', captured_at_timezone: 'UTC', created_at: '2024-06-02T10:00:00Z',
  width: '1920', height: '1080', source_duration: '5000', moments_count: '2', ready_to_view: 'ready', item_count: '3', token: 'fake',
});
assert.strictEqual(itemsToCsv([]), csvHeader);
assert.strictEqual(itemsToCsv([full]), `${csvHeader}\r\nc1,GX010001.MP4,Title,Video,Camera,2024-06-01T10:00:00Z,UTC,2024-06-02T10:00:00Z,1000,1920,1080,5000,2,ready,3,fake`);

// Quote separators, quotes and line breaks. Prefix potential spreadsheet formulas with an apostrophe.
for (const [title, cell] of [
  [null, ''], ['a-b', 'a-b'], ['a,b', '"a,b"'], ['say "hi"', '"say ""hi"""'], ['a\nb', '"a\nb"'], ['a\rb', '"a\rb"'],
  ['=1', "'=1"], ['+1', "'+1"], ['-1', "'-1"], ['@a', "'@a"], ['\ta', "'\ta"], ['\ra', '"\'\ra"'],
  ['=a,"b"', '"\'=a,""b"""'], [{ a: 1 }, '"{""a"":1}"'],
]) {
  const csv = itemsToCsv([clip('e', { content_title: title })]);
  assert.ok(csv.startsWith(`${csvHeader}\r\ne,GX010001.MP4,${cell},Video,`), JSON.stringify(title));
}

// Add to Album, against fake replies at fetch level. Nothing here reaches the network.
global.document = { cookie: '', querySelector: () => null };

// lists: item_ids for each album list reply. saves: for each PUT, 500, a raw reply body (string),
// null (HTTP 200 whose body can't be read) or (sent) => item_ids in the reply. The last entry of each repeats.
async function addToAlbum({ lists, saves = [(sent) => sent], count = 1, inAlbum = [], found = (ids) => ids, version = ['v1'], newId = (mediaId) => `item-${mediaId}` }) {
  const calls = { lists: 0, albums: 0, checks: 0, created: [], puts: [] };
  const next = (list, n) => list[Math.min(n, list.length - 1)];
  // version: updated_at for each album GoPro sends, in the list or as a save's reply. The last entry repeats.
  const album = (item_ids) => ({ type: 'collection', id: 'album-1', title: 'Test album', item_ids, updated_at: next(version, calls.albums++) });
  const reply = (data, status = 200) => ({ status, ok: status < 300, text: async () => JSON.stringify(data) });
  global.fetch = async (url, { method, body }) => {
    const path = url.replace('https://api.gopro.com', '').split('?')[0];
    const sent = body ? JSON.parse(body) : null;
    if (method === 'GET' && path === '/media/items') return reply({ items: [album(next(lists, calls.lists++))] });
    if (method === 'POST' && path === '/media/items/album-1/media/check') {
      calls.checks++;
      return reply({ found: found(sent.medium_ids.filter((id) => inAlbum.includes(id))) });
    }
    if (method === 'POST' && path === '/media/items') {
      calls.created.push(sent.medium_id);
      return reply({ type: 'medium', id: newId(sent.medium_id) });
    }
    if (method === 'PUT' && path === '/media/items/album-1') {
      const save = next(saves, calls.puts.push(sent.item_ids) - 1);
      if (save === null) return { status: 200, ok: true, text: async () => { throw new Error('body lost'); } };
      if (typeof save === 'string') return { status: 200, ok: true, text: async () => save };
      return save === 500 ? reply({}, 500) : reply(album(save(sent.item_ids)));
    }
    throw new Error(`unexpected request: ${method} ${url}`);
  };
  const core = new Core();
  core.setLibrary(Array.from({ length: count }, (_, i) => clip(`m${i}`)));
  const lines = [], errors = [];
  const { log, error } = console;
  console.log = (...args) => lines.push(args.join(' '));
  console.error = (...args) => { lines.push(args.join(' ')); errors.push(args.join(' ')); };
  try { await core.run('addToAlbum', {}, {}, { album: { id: 'album-1', label: 'Test album' } }); }
  finally { Object.assign(console, { log, error }); }
  return { ...calls, log: lines.join('\n'), errors: errors.join('\n') };
}

async function libraryTests() {
  const page = (total_pages, ...ids) => ({
    _pages: { total_pages }, _embedded: { media: ids.map(id => ({ id })) },
  });
  async function load(reply) {
    const core = new Core();
    core.api.request = async url => reply(Number(new URL(url).searchParams.get('page')));
    const lines = [];
    const { log } = console;
    console.log = line => lines.push(line);
    try { assert.strictEqual(await core.loadLibrary(), true); }
    finally { console.log = log; }
    return { ids: core.library.map(item => item.id), log: lines.join('\n') };
  }

  let r = await load(n => n === 1 ? page(5, 'a') : page(5));
  assert.deepStrictEqual(r.ids, ['a']);
  assert.match(r.log, /page 2 of 5 was empty/i);
  assert.doesNotMatch(r.log, /Library loaded:/);

  r = await load(n => page(n === 1 ? 3 : undefined, String(n)));
  assert.deepStrictEqual(r.ids, ['1', '2', '3']);
  assert.match(r.log, /Library loaded: 3 items/);

  r = await load(() => page(undefined, ...Array.from({ length: 100 }, (_, i) => String(i))));
  assert.strictEqual(r.ids.length, 100);
  assert.match(r.log, /may be incomplete/i);
  assert.doesNotMatch(r.log, /Library loaded:/);

  r = await load(() => page(10001, 'a'));
  assert.match(r.log, /page limit/i);
  assert.doesNotMatch(r.log, /Library loaded:/);

  assert.match((await load(n => page(2, String(n)))).log, /Library loaded: 2 items/);
  assert.match((await load(() => page(0))).log, /Library loaded: 0 items/);
}

async function albumTests() {
  const old = ['old-1', 'old-2'];
  const added = (n) => Array.from({ length: n }, (_, i) => `item-m${i}`);
  let r;

  // A list that can't be trusted stops before anything is created or saved.
  for (const bad of [undefined, 'old-1', ['old-1', null], ['']]) {
    r = await addToAlbum({ lists: [bad] });
    assert.match(r.log, /no valid clip list/);
    assert.deepStrictEqual([r.checks, r.created.length, r.puts.length], [0, 0, 0]);
  }
  r = await addToAlbum({ lists: [old, undefined], saves: [500] });
  assert.match(r.log, /no valid clip list/);
  assert.strictEqual(r.puts.length, 1);

  // Without updated_at GoPro can't see that the album changed meanwhile: a save would overwrite that change.
  r = await addToAlbum({ lists: [old], version: [undefined] });
  assert.match(r.log, /no valid clip list or change time/);
  assert.deepStrictEqual([r.created.length, r.puts.length], [0, 0]);
  r = await addToAlbum({ lists: [old, [...old, 'other', ...added(25)]], version: ['v1', undefined, 'v2'], count: 26 });
  assert.deepStrictEqual(r.puts, [[...old, ...added(25)], [...old, 'other', ...added(26)]]);

  // An answer that doesn't say which clips are in the album must not count as "none".
  r = await addToAlbum({ lists: [old], found: () => undefined });
  assert.match(r.log, /could not check which clips/i);
  assert.deepStrictEqual([r.created.length, r.puts.length], [0, 0]);

  r = await addToAlbum({ lists: [[]] });
  assert.deepStrictEqual(r.puts, [added(1)]);
  assert.match(r.log, /1 added, 0 already there, 0 failed/);

  r = await addToAlbum({ lists: [old], count: 26 });
  assert.deepStrictEqual(r.puts, [[...old, ...added(25)], [...old, ...added(26)]]);
  assert.match(r.log, /26 added/);

  // A reply lacking any sent item, old or new, or the whole list, stops further batches.
  for (const save of [(sent) => sent.filter((id) => id !== 'old-1'), (sent) => sent.filter((id) => id !== 'item-m0'), () => undefined]) {
    r = await addToAlbum({ lists: [old], saves: [save], count: 26 });
    assert.match(r.log, /STOPPED/);
    assert.deepStrictEqual([r.puts.length, r.created.length], [1, 25]);
  }

  // A 200 reply that can't be read may mean the save happened: stop, never send it again.
  for (const body of ['{}', 'not json', '', null]) {
    r = await addToAlbum({ lists: [old], saves: [body], count: 26 });
    assert.match(r.log, /STOPPED/);
    assert.deepStrictEqual([r.puts.length, r.created.length], [1, 25]);
  }

  // A reply for another album, even with every sent item, never becomes the target of the next save.
  const other = JSON.stringify({ type: 'collection', id: 'album-2', item_ids: [...old, ...added(25)] });
  r = await addToAlbum({ lists: [old], saves: [other], count: 26 });
  assert.match(r.log, /STOPPED: .*different album/);
  assert.deepStrictEqual([r.puts.length, r.created.length], [1, 25]);

  // Numeric item ids from GoPro match the string ids of an album list.
  const newId = (mediaId) => 100 + Number(mediaId.slice(1));
  r = await addToAlbum({ lists: [old], count: 2, newId });
  assert.deepStrictEqual(r.puts, [[...old, '100', '101']]);
  assert.match(r.log, /2 added/);
  r = await addToAlbum({ lists: [old, [...old, 100, 101]], saves: [500, (sent) => sent], count: 2, newId });
  assert.deepStrictEqual(r.puts[1], [...old, '100', '101']);
  assert.match(r.log, /2 added/);

  r = await addToAlbum({ lists: [old], count: 3, inAlbum: ['m1'] });
  assert.deepStrictEqual(r.created.sort(), ['m0', 'm2']);
  assert.match(r.log, /1 clip\(s\) are already in the album and will be skipped/);

  // One retry, never adding a clip twice.
  for (const reloaded of [old, [...old, ...added(2)]]) {
    r = await addToAlbum({ lists: [old, reloaded], saves: [500, (sent) => sent], count: 2 });
    assert.deepStrictEqual(r.puts, [[...old, ...added(2)], [...old, ...added(2)]]);
    assert.match(r.log, /2 added/);
  }
  r = await addToAlbum({ lists: [old], saves: [500] });
  assert.strictEqual(r.puts.length, 2);
  // The final error line, not the per-attempt or retry messages.
  assert.match(r.errors, /^\[GoPro Toolkit\] \[[^\]]*\] HTTP 500/m);
  assert.doesNotMatch(r.log, /1 added/);
}

// HiLight Editor, with a fake page and fake GoPro replies.
process.exitCode = 1; // until the async tests below finish
(async () => {
  await libraryTests();
  await albumTests();

  const item = clip('hl');
  const video = {
    loads: 0,
    removeAttribute(key) { delete this[key]; },
    load() { this.loads++; this.currentTime = this.readyState = 0; this.error = null; },
    loaded() { this.readyState = 1; this.onloadedmetadata?.(); },
  };
  const els = { dryRun: { checked: true }, hlVideo: video, hlClip: { value: 'hl' }, hlCount: {}, hlStatus: {}, hlAdd: {}, hlTest: {} };
  let saved = '{}', requests = 0, confirms = 0, tags = [];
  const save = (hilightApi) => { saved = JSON.stringify({ hilightApi }); };
  global.document = { getElementById: (id) => els[id] ?? null, querySelector: () => null, querySelectorAll: () => [] };
  global.window = { confirm: () => { confirms++; return true; } };
  // defineProperty: newer Node versions have a localStorage of their own
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => saved, setItem: (_, v) => { saved = v; } } });
  core.library = [item];
  core.api = {
    getMoments: async () => { requests++; return [...tags]; },
    getPreviewUrl: async () => 'https://example.com/clip.mp4',
    addMoment: async (_, time) => { requests++; tags.push({ id: `m${time}`, time }); return ''; },
    deleteMoment: async (_, id) => { requests++; tags = tags.filter((m) => m.id !== id); },
  };

  // Dry run: the clip previews, but every edit stops before a confirm box or request.
  save({ add: true, remove: true, clip: 'x', detail: 'saved earlier' });
  await hlSelect('hl');
  assert.strictEqual(els.hlVideo.src, 'https://example.com/clip.mp4');
  video.loaded();
  video.currentTime = 1;
  for (const [name, edit] of Object.entries({ add: hlAdd, remove: () => hlRemove({ id: 'm1000', time: 1000 }), test: hlTest })) {
    requests = confirms = 0;
    els.hlStatus.textContent = '';
    const before = saved;
    await edit();
    assert.deepStrictEqual([requests, confirms, saved], [0, 0, before], name);
    assert.match(els.hlStatus.textContent, /Dry run is on/, name);
  }

  // Without Dry run the same three calls do their work.
  els.dryRun.checked = false;
  save(null);
  await hlTest();
  const result = JSON.parse(saved).hilightApi;
  assert.deepStrictEqual([result.add, result.remove, tags.length], [true, true, 0]);
  await hlAdd();
  assert.strictEqual(tags.length, 1);
  await hlRemove(tags[0]);
  assert.strictEqual(tags.length, 0);

  // GoPro's list still shows the removed tag once, or the removal's reply was lost: the tag is gone, so both count as removed.
  const { getMoments, deleteMoment } = core.api;
  const late = () => {
    let removed = null;
    core.api.deleteMoment = async (id, tagId) => { removed = tags.find((m) => m.id === tagId); return deleteMoment(id, tagId); };
    core.api.getMoments = async () => { const now = await getMoments(); if (removed) { now.push(removed); removed = null; } return now; };
  };
  const lost = () => { core.api.deleteMoment = async (...args) => { await deleteMoment(...args); throw new Error('HTTP 404'); }; };
  for (const [when, setUp] of Object.entries({ late, lost })) {
    setUp();
    save(null);
    await hlTest();
    assert.strictEqual(JSON.parse(saved).hilightApi.remove, true, `${when}: test`);
    await hlAdd();
    await hlRemove(tags[0]);
    assert.match(els.hlStatus.textContent, /^Removed/, `${when}: remove`);
    Object.assign(core.api, { getMoments, deleteMoment });
  }
  // A removal that really failed is still reported.
  core.api.deleteMoment = async () => { throw new Error('HTTP 500'); };
  save(null);
  await hlTest();
  assert.strictEqual(JSON.parse(saved).hilightApi.remove, false);
  assert.match(els.hlStatus.textContent, /HTTP 500/);
  core.api.deleteMoment = deleteMoment;
  tags = [];

  // Adding needs the whole test, also for results saved by older versions.
  for (const old of [null, { add: true }, { add: true, remove: false }]) {
    save(old);
    hlRefreshControls();
    assert.strictEqual(els.hlAdd.disabled, true);
    requests = 0;
    await assert.rejects(core.addHilight(item, 2), /Test editing/);
    assert.strictEqual(requests, 0);
  }
  save({ add: true, remove: true });
  hlRefreshControls();
  assert.strictEqual(els.hlAdd.disabled, false);

  const other = clip('other');
  core.library = [other, item];
  const element = () => ({
    children: [], replaceChildren() { this.children = []; },
    appendChild(child) { this.children.push(child); },
    append(...children) { this.children.push(...children); },
    addEventListener() {}, querySelectorAll: () => [],
  });
  document.createElement = element;
  els.hlTags = element();
  await hlSelect('hl');
  video.loaded();
  video.currentTime = 1;
  for (const edit of [hlAdd, () => hlRemove(tags[0]), hlTest]) {
    const method = edit === hlAdd || edit === hlTest ? 'addMoment' : 'deleteMoment';
    const write = core.api[method];
    let release, started;
    const pending = new Promise((resolve) => { release = resolve; });
    const writing = new Promise((resolve) => { started = resolve; });
    core.api[method] = async (id, arg) => {
      started(id);
      await pending;
      if (edit === hlTest) throw new Error('write failed');
      return write(id, arg);
    };
    const done = edit();
    assert.strictEqual(await writing, 'hl');
    assert.strictEqual(els.hlClip.disabled, true);
    els.hlClip.value = 'other';
    await hlSelect('other');
    openHilightEditor();
    assert.strictEqual(els.hlClip.value, 'hl');
    release();
    await done;
    core.api[method] = write;
    assert.strictEqual(els.hlClip.disabled, false);
    assert.strictEqual(item.moments, tags.length);
    assert.strictEqual(els.hlTags.children[0].children.length, tags.length ? 2 : 0);
  }

  save({ add: true, remove: true });
  const blocked = async () => {
    assert.ok(els.hlAdd.disabled && els.hlTest.disabled);
    const before = [requests, confirms];
    await hlAdd();
    await hlTest();
    assert.deepStrictEqual([requests, confirms], before);
  };
  const oldLoaded = video.onloadedmetadata;
  const loads = video.loads;
  let finish;
  core.api.getMoments = () => new Promise((resolve) => { finish = resolve; });
  const stale = hlSelect('other');
  assert.strictEqual(video.src, undefined);
  assert.strictEqual(video.loads, loads + 1);
  oldLoaded();
  await blocked();
  core.api.getMoments = async () => { throw new Error('tags unavailable'); };
  await hlSelect('hl');
  finish([{ id: 'old', time: 1000 }]);
  await stale;
  assert.strictEqual(video.src, undefined);
  await blocked();
  core.api.getMoments = getMoments;
  const preview = core.api.getPreviewUrl;
  core.api.getPreviewUrl = async () => null;
  await hlSelect('hl');
  await blocked();
  core.api.getPreviewUrl = preview;
  await hlSelect('hl');
  await blocked();
  video.loaded();
  video.error = {};
  video.onerror();
  video.loaded();
  await blocked();
  await hlSelect('hl');
  video.loaded();
  assert.ok(!els.hlAdd.disabled && !els.hlTest.disabled);
  // Hold the first save open with one more batch waiting.
  els.loadLibrary = {};
  els.stopProcess = { style: {} };
  document.querySelectorAll = selector => selector.includes('#loadLibrary') ? [els.loadLibrary] : [];
  core.onStateChange = updateUI;
  const album = { id: 'album', label: 'Test', itemIds: [] };
  let created = 0, refreshes = 0, finishSave;
  core.setLibrary(Array.from({ length: 26 }, (_, i) => clip(String(i))));
  core.api = {
    getAlbum: async () => album,
    checkAlbum: async () => ({ found: [] }),
    createClipItem: async () => String(++created),
    saveAlbumItems: (_, itemIds) => new Promise(resolve => {
      finishSave = () => resolve({ ...album, itemIds });
    }),
    listAlbums: async () => { refreshes++; return []; },
  };
  const adding = core.run('addToAlbum', {}, {}, { album });
  await new Promise(setImmediate);
  assert.strictEqual(typeof finishSave, 'function');
  core.stop();
  updateUI();
  assert.strictEqual(await core.refreshAlbums(), null);
  assert.strictEqual(refreshes, 0);
  assert.strictEqual(els.stopProcess.style.display, 'none');
  assert.strictEqual(els.loadLibrary.disabled, true);
  assert.strictEqual(els.hlAdd.disabled, true);
  finishSave();
  await adding;
  assert.strictEqual(created, 25);
  assert.strictEqual(els.loadLibrary.disabled, false);
  assert.strictEqual(els.hlAdd.disabled, false);
  assert.deepStrictEqual(await core.refreshAlbums(), []);
  core.api.listAlbums = async () => { throw new Error('offline'); };
  assert.strictEqual(await core.refreshAlbums(), null);
  assert.strictEqual(core.busy, false);

  els.libStatus = { classList: { add() {}, remove() {} } };
  assert.ok(core.loadedAt instanceof Date);
  core.loadedAt = new Date(2020, 0, 1, 1, 2, 3);
  updateUI();
  assert.match(els.libStatus.textContent, /loaded 01:02:03$/);

  saved = JSON.stringify({ downloaded: { old: 1000 } });
  core.setLibrary(['old', 'done', 'pending', 'queued'].map(id => clip(id)));
  const downloads = [], aborted = [], sources = [];
  core.api.getDownloadInfo = async id => {
    sources.push(id);
    return { _embedded: { variations: [{ label: 'source', url: 'https://example.com/' + id }] } };
  };
  global.GM_download = options => {
    downloads.push(options);
    return { abort: () => aborted.push(options.url) };
  };
  const downloading = core.run('download', {}, { downloadConcurrency: 2, downloadDelayMs: 0 });
  await new Promise(setImmediate);
  downloads[0].onload();
  core.stop();
  await downloading;
  assert.deepStrictEqual(sources, ['done', 'pending']);
  assert.deepStrictEqual(aborted, ['https://example.com/pending']);
  assert.deepStrictEqual(JSON.parse(saved).downloaded, { old: 1000, done: 1000 });

  process.exitCode = 0;
  console.log('all tests passed');
})();
