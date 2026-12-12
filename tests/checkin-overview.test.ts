import test from 'node:test';
import assert from 'node:assert/strict';
import {latestCheckinSummaries} from '../shared/checkin-sleep';
const record=(id:string,date:string,mode='everyday',sleepHours=0,energy=0)=>({id,kind:'checkin',payload:{date,mode,energy,hunger:3,digestion:6,sleepHours,soreness:null,adherence:2,focus:'Synthetic private focus',notes:'Synthetic private reflection',professionalReview:false}});
test('overview retains latest date for each mode separately, preserving reported zero without an invented night or average',()=>{
 const rows=[record('old','2026-11-01'),record('new','2026-12-01'),record('athlete','2026-12-01','athlete',5,7)],before=JSON.stringify(rows),r=latestCheckinSummaries('a','a',rows,'2026-12-04');
 assert.deepEqual(r.latest.map(x=>x.id),['new','athlete']);assert.equal(r.latest[0].sleepHours,0);assert.equal(r.latest[0].energy,0);assert.equal(r.latest[1].sleepHours,5);assert.equal(JSON.stringify(rows),before);assert.ok(!JSON.stringify(r.latest).includes('Synthetic private'));
});
test('current corrections and deletion update summaries; ambiguous same-mode dates and unowned/unavailable sources abstain',()=>{
 const r=(rows:unknown[],owner='a')=>latestCheckinSummaries('a',owner,rows,'2026-12-04');assert.deepEqual(r([]).latest,[]);assert.equal(r([record('new','2026-12-01','everyday',7)]).latest[0].sleepHours,7);
 assert.deepEqual(r([record('a','2026-12-01'),record('b','2026-12-01')]).latest,[]);assert.deepEqual(r([record('x','2026-12-01')],'other').latest,[]);assert.deepEqual(r([{...record('x','2026-12-01'),userId:'other'}]).latest,[]);assert.deepEqual(r([record('future','2027-01-01'),record('invalid','2026-02-30')]).latest,[]);
});
