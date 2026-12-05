import test from 'node:test';
import assert from 'node:assert/strict';
import {quickLogHref,quickLogReturn} from '../shared/quick-log';
test('Quick Log only resolves canonical capture routes and exact local return targets',()=>{
 for(const kind of ['food','activity','symptom','checkin','supplement']as const)for(const home of ['/','/athlete']as const){const url=new URL(quickLogHref(kind,home),'https://synthetic.invalid');assert.equal(quickLogReturn(url.pathname,url.search),home);}
 for(const target of ['https://foreign.invalid','//foreign.invalid','/profile','/athlete/recovery','/%2f%2fforeign.invalid','javascript:alert(1)','/\\foreign.invalid'])assert.equal(quickLogReturn('/log-meal','?quickLog=1&returnTo='+encodeURIComponent(target)),null);
 for(const query of ['?returnTo=/','?quickLog=0&returnTo=/','?quickLog=1&returnTo=/&returnTo=/athlete','?quickLog=1&quickLog=1&returnTo=/'])assert.equal(quickLogReturn('/activity',query),null);
 assert.equal(quickLogReturn('/upload','?quickLog=1&returnTo=/'),null);assert.throws(()=>quickLogHref('food','https://foreign.invalid'as any));
});
