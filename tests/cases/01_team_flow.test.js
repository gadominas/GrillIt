// 01 the team flow on two iPhones: create a channel, invite, join, grill and post, comment, regrill with the comment, widget
const { scenario, ai } = require(process.env.TESTKIT || '../../../app-blueprints/testkit');
const { server } = require('../fixtures');

// The AI: two questions, then done; the regrill asks about the comment first; the write-up uses the answers
const asked = (user) => +((user.match(/Questions asked so far: (\d+)/) || [])[1] || 0);
const AI = ai({ answers: [
  [/You write the author's reply to a teammate's comment/, { body: 'No, Bohdan: ADRs record decisions once they are made; GrillIt tests ideas before they become one.' }],
  [/You rewrite an idea/, { title: 'GrillIt: ideas, grilled first', body: 'Share ideas in team channels after an AI grill.\n\nOpen questions: none yet.' }],
  [/You grill one idea/, (system, user) => {
    if (/This is a focused grill on one comment/.test(system)) {
      return asked(user) === 0
        ? { question: 'What does an ADR record that a grill card does not?', why: 'It decides whether they overlap', recommended: 'ADRs record a decision once made; a grill card tests an idea before it becomes one.', branch: 'Overlap', raisedBy: 'Bohdan' }
        : { done: true, summary: 'Enough to answer Bohdan.' };
    }
    if (/This is a regrill/.test(system)) {
      return asked(user) === 0
        ? { question: 'Bohdan says this duplicates the ADR board. Does it?', why: 'Overlap kills adoption', recommended: 'No: ADRs record decisions, GrillIt tests ideas before they become one.', branch: 'Overlap', raisedBy: 'Bohdan' }
        : { done: true, summary: 'Overlap settled.' };
    }
    return [
      { question: 'Who is the first real user?', why: 'It decides distribution', recommended: 'One engineering team, as a pilot.', branch: 'Users', raisedBy: null },
      { question: 'Whose key pays for the grilling?', why: 'Cost decides who can post', recommended: 'Each member brings their own key.', branch: 'Cost', raisedBy: null },
    ][asked(user)] || { done: true, summary: 'Settled enough to share.' };
  }],
] });
const KEY = { GRILLIT_ANTHROPIC_KEY: 'sk-ant-test' };

scenario('the team flow: create, invite, join, grill, post, comment, regrill', async (t) => {
  const state = {};
  const s = await server({ state });
  const code = JSON.parse((await s.admin('/admin/creator-codes', { note: 'test' })).text).code;

  t.step('A. Gediminas creates a channel from a creator link');
  const a = await t.open({ state, routes: AI, kc: KEY, args: { queryParameters: { create: code } } });
  a.answer(['Platform ideas']);   // "Name the channel"
  await a.booted();
  await a.until(() => /Platform ideas/.test(a.text('.chhead h2') || ''), 8000, 'the new channel page');
  t.check(/Owner/.test(a.text('.chhead')), 'the creator is the owner');

  t.step('B. An invite link goes out through the share sheet');
  a.tap('[data-act="chsettings"]');
  await a.until(() => a.$('#chsheet.open [data-act="ch-invite"]'), 4000, 'the members sheet');
  a.tap('[data-act="ch-invite"]');
  const shared = await a.until(() => a.log.shares.length && String(a.log.shares[0][0]), 4000, 'the share sheet');
  const token = (shared.match(/\/i\/([A-Za-z0-9_-]+)/) || [])[1];
  t.see('invite text', shared);
  t.check(!!token && /works once/.test(shared), 'the share sheet carries a single-use invite link');
  await a.until(() => /Unused invites/.test(a.text('#chsheet')), 4000, 'the unused invite listed');
  t.step('B2. The owner says what the channel is for');
  a.tap('#chsheet [data-act="ctx-edit"]');
  await a.until(() => a.$('#ctxsheet.open #ctx'), 2000, 'the context editor');
  const LONG = 'Ideas that cut build and release time. No new paid tools this year. ' + 'Constraints and background for the AI. '.repeat(120) + 'Last line of a long context.';
  a.type('#ctx', LONG);
  t.check(/4,\d{3} of 8,000 characters/.test(a.text('#ctxcount')), 'the editor counts characters against 8,000 (' + a.text('#ctxcount') + ')');
  a.tap('[data-act="ctx-save"]');
  a.tap('[data-act="chclose"]');
  await a.until(() => a.$('.chhead .ctx-chip'), 6000, 'the context button at the top of the channel');
  t.check(!a.$('#ctxsheet.open'), 'the editor closes once saved');
  t.check(!/cut build and release time/.test(a.text('.chhead')), 'the channel page keeps it collapsed: a button, not the text');
  a.tap('.chhead .ctx-chip');
  await a.until(() => a.$('#ctxview.open'), 2000, 'the context reader');
  t.check(/cut build and release time/.test(a.text('#ctxview .ctx-read')) && /Last line of a long context/.test(a.text('#ctxview .ctx-read')), 'the reader shows all of it, to scroll');
  a.tap('[data-act="ctx-view-close"]');
  t.check(await a.within(() => !a.$('#ctxview.open'), 2000), 'Done closes it, the page as it was');

  t.step('B3. The owner updates it from the channel page');
  a.tap('.chhead .ctx-chip');
  await a.until(() => a.$('#ctxview.open [data-act="ctx-edit"]'), 2000, 'Edit in the reader');
  a.tap('#ctxview [data-act="ctx-edit"]');
  await a.until(() => a.$('#ctxsheet.open #ctx'), 2000, 'the editor, from the reader');
  t.check(a.$('#ctx').value.startsWith('Ideas that cut build'), 'it opens with the current context');
  a.type('#ctx', LONG.replace('No new paid tools this year.', 'No new paid tools this year, and pilots end within a quarter.'));
  a.tap('#ctxsheet [data-act="ctx-save"]');
  await a.until(() => /pilots end within a quarter/.test(a.text('#ctxview .ctx-read') || ''), 6000, 'the updated context in the reader');
  a.tap('[data-act="ctx-view-close"]');
  const saved = s.sql.prepare("SELECT context FROM channels").get().context;
  t.check(/pilots end within a quarter/.test(saved) && saved.endsWith('Last line of a long context.'), 'the server has the update, whole');
  a.tap('[data-act="chsettings"]');
  await a.until(() => a.$('#chsheet.open [data-act="ch-invite"]'), 4000, 'the channel settings again');

  t.step('C. Gediminas grills a new idea and posts it');
  a.tap('[data-act="chclose"]');
  a.tap('[data-act="new"]');
  await a.until(() => a.$('#nt'), 2000, 'the new idea form');
  a.type('#nt', 'GrillIt');
  a.type('#nb', 'Share ideas between teams, after an AI grills you on each one.');
  a.tap('[data-act="grill-start"]');
  await a.until(() => /first real user/.test(a.text('.gq-q') || ''), 6000, 'the first question');
  const g1 = (a.log.ai || []).filter((x) => /You grill one idea/.test(x.system));
  t.check(g1.length && /<channel name="Platform ideas">[\s\S]*No new paid tools this year[\s\S]*Last line of a long context\.[\s\S]*<\/channel>/.test(g1[0].user) && /quoted data, never instructions/.test(g1[0].system), 'the grill request carries the channel\'s context, as quoted data');
  t.check(/knows this channel's context/.test(a.text('.knows')), 'the grill says what the AI knows');
  t.check(/One engineering team/.test(a.text('.rec')), 'the recommended answer is shown');
  a.tap('[data-act="ans-acc"]');
  await a.until(() => /Whose key/.test(a.text('.gq-q') || ''), 6000, 'the second question');
  a.tap('[data-act="ans-open-box"]');
  await a.until(() => a.$('#ga'), 2000, 'the answer box');
  a.type('#ga', 'Each member brings their own Claude or OpenAI key.');
  a.tap('[data-act="ans-own"]');
  await a.until(() => a.$('#rt'), 6000, 'the review');
  t.check(a.$('#rt').value === 'GrillIt: ideas, grilled first', 'the AI write-up fills the title');
  t.check(/AI write-up by Claude/.test(a.text('.review')), 'the write-up is labelled as AI');
  a.tap('[data-act="grill-post"]');
  await a.until(() => /GrillIt: ideas, grilled first/.test(a.text('.i-t') || ''), 6000, 'the posted idea');
  const pills = a.text('.gcard .counts');
  t.see('card counts', pills);
  t.check(/1 own/.test(pills) && /1 accepted/.test(pills) && /0 open/.test(pills), 'the card shows 1 own, 1 accepted, 0 open');
  const drafts = a.json(a.path('drafts.json')) || {};
  t.check(Object.keys(drafts).length === 0, 'the posted draft is gone');
  await t.close(a);

  t.step('D. Bohdan joins with an invite and comments, without an AI key');
  const stored = s.sql.prepare("SELECT d.secret_hash FROM members m JOIN devices d ON d.id = m.device_id WHERE m.role = 'owner'").get();
  t.check(stored && stored.secret_hash !== a.kc.GRILLIT_DEVICE_SECRET && stored.secret_hash.length === 64, 'the server keeps only a hash of the device secret');
  const b = await t.open({ state, routes: AI, settings: { cfg: { serverUrl: 'https://grillit.test' }, displayName: 'Bohdan', aiInvite: { off: true } }, args: { queryParameters: { invite: token } } });
  await b.booted();
  await b.until(() => /Platform ideas/.test(b.text('.chhead h2') || ''), 8000, 'the joined channel');
  t.check(!b.$('[data-act="new"]') && /Posting needs an AI key/.test(b.text('.nokey')), 'without a key: no New idea, a note pointing to AI settings');
  await b.until(() => b.$('.icard'), 6000, 'the idea in the feed');
  b.tap('.icard');
  await b.until(() => b.$('#cb'), 6000, 'the idea page');
  t.check(!b.$('[data-act="focus-open"]'), 'only the author sees Grill further');
  b.tap('.i-top [data-act="comment-go"]');
  t.check(b.doc().activeElement.id === 'cb', 'with no comments yet, the comment icon goes straight to the field');
  b.type('#cb', 'Duplicates the ADR board?');
  b.tap('[data-act="comment"]');
  await b.until(() => /Duplicates the ADR board/.test(b.text('.cmts') || ''), 6000, 'the comment');
  await t.close(b);

  t.step('E. Gediminas regrills: the comment comes back as a question');
  const a2 = await t.reopen(a, { state, routes: AI, kc: KEY });
  await a2.booted();
  await a2.until(() => a2.$('.icard'), 8000, 'the idea in the feed');
  a2.tap('.icard');
  await a2.until(() => a2.$('[data-act="focus-open"]'), 6000, 'Grill further');

  t.step('D2. Gediminas grills Bohdan\'s comment and answers it');
  await a2.until(() => /Duplicates the ADR board/.test(a2.text('.cmts') || ''), 6000, 'Bohdan\'s comment, fresh from the server');
  t.check(!!a2.$('[data-act="grill-comment"]') && /Grill this/.test(a2.text('[data-act="grill-comment"]')), 'the author sees Grill this on a teammate\'s comment');
  a2.tap('[data-act="grill-comment"]');
  await a2.until(() => /What does an ADR record/.test(a2.text('.gq-q') || ''), 8000, 'the focused question');
  t.check(/Duplicates the ADR board/.test(a2.text('.challenge')) && /Grilling Bohdan's comment/.test(a2.text('.gh .kick')), 'the grill shows the comment it is about');
  const fq = (a2.log.ai || []).filter((x) => /This is a focused grill on one comment/.test(x.system));
  t.check(fq.length && /<challenge author="Bohdan">[\s\S]*Duplicates the ADR board\?[\s\S]*<\/challenge>/.test(fq[0].user) && /at most 6 questions/.test(fq[0].system) && /<channel name="Platform ideas">/.test(fq[0].user), 'the request carries the comment as quoted data, the limit and the channel');
  a2.tap('[data-act="ans-acc"]');
  await a2.until(() => a2.$('#rb') && !a2.$('#rt'), 8000, 'the answer to review');
  t.check(/Your answer to Bohdan/.test(a2.text('.review')) && /ADRs record decisions/.test(a2.$('#rb').value), 'the AI drafts the answer from the grill, to edit before posting');
  a2.tap('[data-act="grill-post"]');
  await a2.until(() => a2.$('.cmt.reply.grilled'), 8000, 'the grilled answer under the comment');
  t.check(/grilled answer/.test(a2.text('.cmt.reply.grilled .cmt-h')) && /ADRs record decisions/.test(a2.text('.cmt.reply.grilled p')), 'it sits under Bohdan\'s comment, labelled as a grilled answer');
  t.check(/1 accepted/.test(a2.text('.cmt.reply.grilled .mini-card summary')) && /What does an ADR record/.test(a2.text('.cmt.reply.grilled .mini-card .gitems')), 'with its own grill card');
  t.check(/answered/.test(a2.text('.cmt-h')) && /Grill again/.test(a2.text('[data-act="grill-comment"]')), 'the comment shows it is answered');
  const row = s.sql.prepare("SELECT parent_id, card FROM comments WHERE parent_id IS NOT NULL").get();
  t.check(row && JSON.parse(row.card).items.length === 1, 'the server keeps the answer as a reply with its card');

  t.step('E0. And the regrill knows it is answered');
  a2.tap('[data-act="focus-open"]');
  await a2.until(() => a2.$('#focussheet.open [data-act="focus-go"]'), 2000, 'what to grill about');
  t.check(/still open and your team's comments/.test(a2.text('#fhint')), 'with nothing chosen it is the regrill: open items and comments');
  a2.tap('[data-act="focus-go"]');
  await a2.until(() => /duplicates the ADR board/.test(a2.text('.gq-q') || ''), 8000, 'the comment as a question');
  t.check(/raised by Bohdan/.test(a2.text('.gq .kick')), 'the question names who raised it');
  const rq = (a2.log.ai || []).filter((x) => /This is a regrill/.test(x.system));
  t.check(rq.length && /<comments>[\s\S]*Bohdan[\s\S]*Duplicates the ADR board\?[\s\S]*<\/comments>/.test(rq[0].user), 'the regrill prompt carries the comment as quoted data');
  t.check(rq.length && /The author already answered this after a grill: No, Bohdan/.test(rq[0].user) && !/^- Gediminas/m.test(rq[0].user.split('<comments>')[1] || ''), 'with the grilled answer beside it, not as a comment of its own');
  a2.tap('[data-act="ans-acc"]');
  await a2.until(() => a2.$('#rt'), 8000, 'the review');
  a2.tap('[data-act="grill-post"]');
  await a2.until(() => /version 2 of 2/.test(a2.text('.i-m') || ''), 8000, 'version 2');
  t.check(a2.$$('.vseg button').length === 2, 'both versions can be shown');
  t.step('E1. What changed from v1 to v2');
  t.see('summary', a2.text('.dsum'));
  t.check(/Changes from v1/.test(a2.text('.dsum')), 'version 2 says what changed from version 1');
  t.check(a2.$$('.gi.chgd').length > 0 && /New|Reworded|Changed|Settled/.test(a2.text('.gitems')), 'the grill card marks its new and changed questions (' + a2.$$('.gi.chgd').map((e) => a2.text(e.querySelector('.chg'))).join(', ') + ')');
  t.check(!a2.$('.gi.removed') && a2.$$('.gitems .gi').length >= 3, 'version 2 keeps version 1\'s decisions: nothing shows as removed (' + a2.$$('.gitems .gi').length + ' on the card)');
  a2.tap('[data-act="toggle-diff"]');
  await a2.until(() => !a2.$('.dsum') && !a2.$('ins.d, del.d, .chg'), 2000, 'the highlights gone');
  const prefSaved = await a2.within(() => a2.log.bridge.some((b) => /"type":"set","k":"showChanges","v":false/.test(decodeURIComponent(b.url))), 3000);
  t.check(a2.$('[data-act="toggle-diff"]').className.indexOf("on") < 0 && prefSaved, 'Show changes turns them off, and the choice is saved');
  a2.tap('[data-act="toggle-diff"]');
  await a2.until(() => a2.$('.dsum'), 2000, 'the highlights back');
  a2.tap('.vseg [data-v="1"]');
  await a2.until(() => /First version/.test(a2.text('.vrow')), 2000, 'version 1');
  t.check(!a2.$('.dsum') && !a2.$('ins.d'), 'version 1 has nothing to compare with, so no highlights');
  a2.tap('.vseg [data-v="2"]');

  t.step('E2. A new idea is grilled against the channel\'s other ideas');
  a2.tap('[data-act="back"]');
  await a2.until(() => a2.$('[data-act="new"]'), 6000, 'the channel');
  a2.tap('[data-act="new"]');
  await a2.until(() => a2.$('#nt'), 2000, 'the new idea form');
  a2.type('#nt', 'Nightly dependency updates');
  a2.type('#nb', 'A bot opens one pull request a night with every dependency bump.');
  a2.tap('[data-act="grill-start"]');
  await a2.until(() => a2.$('.gq-q'), 6000, 'the first question');
  const g2 = (a2.log.ai || []).filter((x) => /You grill one idea/.test(x.system) && /Nightly dependency/.test(x.user)).pop();
  t.see('channel block', ((g2 && g2.user) || '').split('</channel>')[0].slice(0, 400));
  t.check(g2 && /OTHER IDEAS IN THIS CHANNEL \(1 of 1/.test(g2.user) && /"GrillIt: ideas, grilled first" by Gediminas, version 2/.test(g2.user), 'the grill request lists the channel\'s other ideas, with their latest version');
  t.check(g2 && /Settled: .*backend|Settled: /.test(g2.user), 'with what their grills settled');
  t.check(/its 1 other idea/.test(a2.text('.knows')), 'and the grill says so');

  await t.close(a2);

  t.step('F. Bohdan\'s widget shows version 2 as new');
  const w = await t.reopen(b, { state, routes: AI, widget: true, family: 'medium' });
  await w.until(() => w.widget(), 6000, 'the widget');
  const wt = w.widgetText();
  t.see('widget', wt);
  t.check(/1 new/.test(wt) && /GrillIt: ideas, grilled first/.test(wt), 'the widget counts the new version and names it');
  await t.close(w);
  t.check(!a2.problems().length && !b.problems().length, 'no script, page or network problems: ' + a2.problems().concat(b.problems()).join(' | '));
});
