import test from 'node:test';
import assert from 'node:assert/strict';
import {projectProgressCompare} from '../shared/progress-compare';
const now=new Date('2026-12-02T12:00:00Z'),at='2026-12-01T12:00:00Z';
const source=(rows:unknown[],ownerId='a',available=true)=>({ownerId,available,rows});
const meal={id:'m',userId:'a',mealText:'Synthetic meal',loggedAt:at,totalCalories:0,totalProtein:10,totalCarbs:null,totalFat:null};
const record=(id:string,minutes:number|null)=>({id,kind:'activity',createdAt:at,updatedAt:at,payload:{title:'Synthetic walk',startedAt:at,minutes,effort:null,source:'manual',timeZone:'UTC',notes:''}});
test('aligned dates preserve known zero, unknown duration and distinct source links',()=>{
 const r=projectProgressCompare('a',source([meal]),source([record('unknown',null),record('known',5)]),7,now);assert.equal(r.rows.length,1);assert.equal(r.rows[0].food?.totals.calories,0);assert.equal(r.rows[0].minutes,5);assert.equal(r.rows[0].missingDurations,1);assert.equal(r.rows[0].activity.length,2);
 const unknown=projectProgressCompare('a',source([]),source([record('unknown',null)]),7,now);assert.equal(unknown.rows[0].minutes,null);assert.equal(unknown.rows[0].food,undefined);
});
test('unavailable or foreign owned feeds never become plausible values',()=>{
 for(const food of[source([meal],'other'),source([meal],'a',false)])assert.equal(projectProgressCompare('a',food,source([]),7,now).rows.length,0);
 const r=projectProgressCompare('a',source([meal]),source([{...record('foreign',30),userId:'b'}]),7,now);assert.equal(r.sources.activity,'unavailable');assert.equal(r.rows[0].minutes,null);
});
test('duplicates never double count; contradictory nutrient copies abstain',()=>{
 assert.equal(projectProgressCompare('a',source([meal,meal]),source([]),7,now).rows[0].food?.meals,1);
 const r=projectProgressCompare('a',source([meal,{...meal,totalCalories:999}]),source([]),7,now);assert.equal(r.rows.length,0);assert.equal(r.withheld.conflict,1);
});
test('corrections, deletion and future/out-of-period records update without a second store',()=>{
 const food=source([meal]),activity=source([record('a',5)]),before=JSON.stringify([food,activity]);assert.equal(projectProgressCompare('a',food,activity,7,now).rows[0].minutes,5);assert.equal(JSON.stringify([food,activity]),before);
 assert.equal(projectProgressCompare('a',food,source([record('a',20)]),7,now).rows[0].minutes,20);assert.equal(projectProgressCompare('a',source([]),source([]),7,now).rows.length,0);
 assert.equal(projectProgressCompare('a',source([{...meal,loggedAt:'2026-12-03T12:00:00Z'}]),source([]),7,now).rows.length,0);
 assert.equal(projectProgressCompare('a',source([{...meal,loggedAt:'2026-11-01T12:00:00Z'}]),source([]),7,now).rows.length,0);
});

const session=(id='training',status='completed',minutes=30)=>({id,kind:'session',createdAt:at,updatedAt:at,payload:{title:'Synthetic training',startsAt:at,minutes,intensity:'moderate',discipline:'strength-power',status,notes:'',rpe:null}});
test('completed training is an explicit alternative to manual activity, never a guessed combined load',()=>{
 const records=source([record('manual',5),session(),session('planned','planned'),session('cancelled','cancelled')]);
 assert.equal(projectProgressCompare('a',source([meal]),records,7,now).rows[0].minutes,5);
 const training=projectProgressCompare('a',source([meal]),records,7,now,'session');assert.equal(training.rows[0].minutes,30);assert.equal(training.rows[0].activity.length,1);assert.equal(training.rows[0].activity[0].href,'/athlete?session=training');assert.equal(training.rows[0].activity[0].kind,'session');assert.equal(training.rows[0].food?.totals.calories,0);
 assert.equal(projectProgressCompare('a',source([]),source([session(),session()]),7,now,'session').rows[0].minutes,30);
});
test('training comparison reflects source correction/cancellation/deletion and abstains on conflicts or unavailable owners',()=>{
 const compare=(rows:unknown[],owner='a',available=true)=>projectProgressCompare('a',source([]),source(rows,owner,available),7,now,'session');
 assert.equal(compare([session('training','completed',40)]).rows[0].minutes,40);
 for(const rows of[[],[session('training','cancelled')],[session(),session('training','completed',40)],[{...session(),payload:{...session().payload,startsAt:'2027-01-01T00:00:00Z'}}]])assert.equal(compare(rows).rows.length,0);
 assert.equal(compare([session()],'other').rows.length,0);assert.equal(compare([session()],'a',false).rows.length,0);assert.equal(compare([{...session(),userId:'other'}]).rows.length,0);
});
