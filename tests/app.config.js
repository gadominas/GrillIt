// GrillIt's per-app values for the app-blueprints testkit (recipes/testing.md › Per-app values).
module.exports = {
  name: 'GrillIt',
  script: '../GrillIt.js',
  folder: 'GrillIt',
  now: '2026-11-29T08:32:00Z',
  timezone: 'Europe/Vilnius',
  locale: 'en_US',

  // A returning user: the team's server is set, the AI invitation was dismissed
  settings: { cfg: { serverUrl: 'https://grillit.test' }, displayName: 'Gediminas', aiInvite: { off: true }, autoIcons: false },   // icons: scenario 14 turns them on
  // …and their data: one channel in the cache (as the server last said), no drafts yet
  seed: (h) => ({ files: {
    [h.path('cache.json')]: JSON.stringify({ at: Date.parse('2026-11-29T08:00:00Z'), channels: [{ id: 'ch-seed', name: 'Platform ideas', role: 'owner', memberId: 'm-seed',
      displayName: 'Gediminas', memberCount: 3, ideaCount: 1, latestAt: Date.parse('2026-11-28T15:00:00Z'),
      recent: [{ id: 'i-seed', title: 'Retire the old wiki', author: 'Bohdan', authorId: 'm-b', at: Date.parse('2026-11-28T15:00:00Z') }] }], feeds: {}, ideas: {} }),
    [h.path('drafts.json')]: JSON.stringify({}),
  }, kc: {} }),
  data: ['cache.json', 'drafts.json'],

  routes: require('./fixtures').routes,
  offline: [],

  packs: 'auto',
  skipPacks: {},
  lint: { ignoreActs: [], allowDuplicates: [] },
};
