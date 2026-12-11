import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Icon,{hasBotanicalNavigationGlyph} from '../client/src/components/BotanicalNavigationIcon';
import {primaryNavigation,athletePrimaryNavigation,navigationCurrent} from '../client/src/content/navigation';
test('all five primary routes have decorative botanical glyphs without replacing Athlete destinations',()=>{
 for(const route of primaryNavigation.map(n=>n.path)){
  const svg=renderToStaticMarkup(createElement(Icon,{route}));
  assert.match(svg,/aria-hidden="true"/);assert.match(svg,/data-navigation-glyph=/);assert.match(svg,/width="24"/);assert.equal(hasBotanicalNavigationGlyph(route),true);
 }
 assert.equal(hasBotanicalNavigationGlyph('/saved-meals'),false);
 assert.equal(renderToStaticMarkup(createElement(Icon,{route:'/unknown'})),'');
 assert.deepEqual(athletePrimaryNavigation.map(n=>n.path),['/athlete','/athlete/fueling','/nutrition','/athlete/recovery','/athlete/competition']);
 assert.equal(navigationCurrent('/nutrition','/log-meal','everyday'),'location');
});
test('Biology reuses the original logo dot, leaf and vein geometry rather than a DNA or enclosing-circle symbol',()=>{
 const original=readFileSync(new URL('../client/public/brand/bloom-wordmark-dark.svg',import.meta.url),'utf8');
 const svg=renderToStaticMarkup(createElement(Icon,{route:'/precision'}));
 const paths=[...original.matchAll(/<path d="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(paths.length,3);for(const path of paths)assert.ok(svg.includes(`d="${path}"`));
 assert.match(svg,/<circle cx="64" cy="19" r="11"/);assert.equal((svg.match(/<circle/g)||[]).length,1);
});
