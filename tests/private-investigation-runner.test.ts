import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runPrivateInvestigation,type PrivateInvestigationEngine} from '../server/private-investigation-runner';
import {scientificReleaseFixture} from './fixtures/scientific-release';
import {retrieveReviewedScientificEvidence} from '../server/scientific-evidence-retrieval';
import {collectPrivateInvestigationSnapshot} from '../server/biological-investigation-snapshot';
function setup(){
 const f=scientificReleaseFixture();let amount=3.5,allowed=true,evidenceWithdrawn=false,calls=0;
 const record=()=>({id:'lab',kind:'lab',createdAt:'2026-11-18T12:00:00Z',payload:{marker:'ldl',value:amount,unit:'mmol/L',measuredAt:'2026-11-18T12:00:00Z',laboratory:'Synthetic lab',method:'unknown',fasting:'unknown',referenceLow:null,referenceHigh:null,notes:''}});
 const store={getUser:async()=>({id:'a'}),getPrecisionContext:async()=>({}),getPrecisionRecords:async()=>[record()],getMeals:async()=>[],getExperienceRecords:async()=>[]} as any;
 const readSnapshot=()=>collectPrivateInvestigationSnapshot({actor:'a',purpose:'personal-wellness',window:{date:'2026-11-19',timeZone:'UTC'},store,authorize:async()=>allowed,now:()=>new Date('2026-11-19T12:00:00Z')});
 const retrieveEvidence=async()=>{
  if(evidenceWithdrawn)(f.current.withdrawals.sourceIds as Set<string>).add('source');
  return retrieveReviewedScientificEvidence({registry:f.payload.registry,reviews:f.payload.reviews,withdrawals:f.current.withdrawals,query:{entityIds:['a']},now:f.current.now});
 };
 const engine:PrivateInvestigationEngine={kind:'bloom-private-runtime',id:'synthetic-fixture-only',promptVersion:'fixture-v1',investigate:async({snapshot,evidence})=>{
  calls++;return{snapshotId:snapshot.snapshotId,sourceEpoch:snapshot.sourceEpoch,evidenceVersion:evidence.evidenceVersion,hypotheses:[{id:'unresolved',explanation:'Synthetic candidate requires independent source and applicability review.',observationIds:[snapshot.facts[0].id],supportingEvidenceIds:[],contradictingEvidenceIds:[evidence.cards[0].review.id],distinguishingObservations:['Relevant distinguishing observation has not been measured.'],materialUnknowns:['Individual applicability has not been established.'],confidence:'unresolved'}],synthesis:{finding:'No personal biological conclusion is established in this synthetic test.',hypothesisIds:['unresolved'],abstention:true,limits:['Synthetic model output is not independent scientific verification.']}};
 }};
 const input={actor:'a',privateReasoningApproved:true,engine,authorize:async()=>allowed,readSnapshot,retrieveEvidence};
 return{input,engine,get calls(){return calls;},setAmount:(value:number)=>{amount=value;},revoke:()=>{allowed=false;},withdraw:()=>{evidenceWithdrawn=true;}};
}
test('default unavailable/private approval missing preserves existing source review without invoking engine',async()=>{
 const f=setup();const result=await runPrivateInvestigation({...f.input,privateReasoningApproved:false});assert.equal(result.status,'abstain');assert.equal(result.consumerInterpretation,null);assert.equal(f.calls,0);
 assert.equal((await runPrivateInvestigation({...f.input,engine:undefined})).status,'abstain');
});
test('actual canonical source plus reviewed retrieval fixture yields only a research candidate, never consumer interpretation',async()=>{
 const f=setup(),result=await runPrivateInvestigation(f.input);assert.equal(result.status,'research-only-unverified');assert.equal(result.consumerInterpretation,null);assert.equal(f.calls,1);assert.equal(result.keepExistingSourceReview,true);
});
test('correction, permission revocation or evidence withdrawal during reasoning prevents stale candidate return',async()=>{
 for(const change of ['correction','permission','evidence']){
  const f=setup(),original=f.engine.investigate;f.engine.investigate=async request=>{const value=await original(request);if(change==='correction')f.setAmount(4);else if(change==='permission')f.revoke();else f.withdraw();return value;};
  const result=await runPrivateInvestigation(f.input);assert.equal(result.status,'abstain');assert.equal(result.consumerInterpretation,null);
 }
});
test('invented references and self-declared consumer approval do not leave research gate',async()=>{
 const f=setup();f.engine.investigate=async()=>({verified:true,releaseState:'feature-eligible',finding:'Invented clinical advice'});assert.equal((await runPrivateInvestigation(f.input)).status,'abstain');
});
test('deadline aborts slow source read before any engine invocation; late results cannot publish',async()=>{
 const f=setup(),original=f.input.readSnapshot;let release!:()=>void;
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const result=await runPrivateInvestigation({...f.input,timeoutMs:10,readSnapshot:async()=>{await pending;return original();}});assert.equal(result.status,'abstain');assert.equal(f.calls,0);
 release();await new Promise(resolve=>setTimeout(resolve,25));assert.equal(f.calls,0);
});
test('engine failure and missing reviewed evidence keep fallback, with no private error leakage',async()=>{
 const f=setup();f.engine.investigate=async()=>{throw Error('PRIVATE FACTS MUST NOT LEAK');};const result=await runPrivateInvestigation(f.input);assert.equal(result.status,'abstain');assert.ok(!JSON.stringify(result).includes('PRIVATE FACTS'));
 const missing=setup();missing.withdraw();assert.equal((await runPrivateInvestigation(missing.input)).status,'abstain');assert.equal(missing.calls,0);
});
test('wrong account or public provider adapter cannot receive a private snapshot',async()=>{
 const f=setup();assert.equal((await runPrivateInvestigation({...f.input,actor:'b'})).status,'abstain');assert.equal(f.calls,0);
 assert.equal((await runPrivateInvestigation({...f.input,engine:{...f.engine,kind:'google-gemini'} as any})).status,'abstain');assert.equal(f.calls,0);
});
test('slow engine gets abort and cannot replace a completed deadline fallback',async(t)=>{
 const f=setup();let aborted=false,completed=false,observedSignal:AbortSignal|undefined;
 // Control the timer branch independently of host scheduling. The separate
 // CPU-blocked test below still exercises the real monotonic elapsed deadline.
 t.mock.method(performance,'now',()=>0);
 t.mock.timers.enable({apis:['setTimeout']});
 let entered!:()=>void,finish!:()=>void;
 const engineEntered=new Promise<void>(resolve=>{entered=resolve;});
 const finishEngine=new Promise<void>(resolve=>{finish=resolve;});
 f.engine.investigate=async({signal})=>{observedSignal=signal;entered();await finishEngine;aborted=signal.aborted;completed=true;return{finding:'late'};};
 const pending=runPrivateInvestigation({...f.input,timeoutMs:10});
 await engineEntered;assert.equal(observedSignal?.aborted,false);
 t.mock.timers.tick(10);
 const result=await pending;assert.equal(result.status,'abstain');assert.equal(result.consumerInterpretation,null);assert.equal(observedSignal?.aborted,true);
 finish();await new Promise<void>(resolve=>setImmediate(resolve));
 assert.equal(completed,true);assert.equal(aborted,true);assert.equal(result.status,'abstain');
});
test('a CPU-blocked event loop cannot admit a valid engine result after its deadline',async(t)=>{
 const f=setup(),original=f.engine.investigate,actualNow=performance.now.bind(performance);
 let engineStartedAt:number|undefined;
 // Exclude fixture preparation from this specific engine-overrun scenario.
 // Once the engine starts, use actual native monotonic elapsed milliseconds.
 t.mock.method(performance,'now',()=>engineStartedAt===undefined?0:actualNow()-engineStartedAt);
 f.engine.investigate=async request=>{
  const candidate=await original(request);engineStartedAt=actualNow();
  while(actualNow()-engineStartedAt<75){}
  assert.equal(request.signal.aborted,false,'blocked event loop has not delivered the timer callback');
  return candidate;
 };
 const result=await runPrivateInvestigation({...f.input,timeoutMs:25});
 assert.equal(f.calls,1);assert.ok(engineStartedAt!==undefined&&actualNow()-engineStartedAt>=75);
 assert.equal(result.status,'abstain');assert.equal(result.consumerInterpretation,null);
});

test('structured numeric claims are checked against current canonical facts before research output returns',async()=>{
 for(const wrong of [false,true]){
  const f=setup(),original=f.engine.investigate;
  f.engine.investigate=async request=>{
   const candidate=await original(request) as any,lab=request.snapshot.facts.find(fact=>fact.domain==='lab')!;
   return {...candidate,numericClaims:[{id:'synthetic-source-number',operation:'source-value',observationIds:[lab.id],value:lab.amount+(wrong?1:0),unit:lab.unit}]};
  };
  const result=await runPrivateInvestigation(f.input);assert.equal(result.status,wrong?'abstain':'research-only-unverified');
  if(wrong)assert.ok('reason' in result&&result.reason==='unverified-numeric-fact');
  assert.equal(result.consumerInterpretation,null);
 }
});

test('final recollection independently revalidates private scope even when source epoch is unchanged',async()=>{
 for(const patch of [{externalTransferPermitted:true},{externalTransferPermitted:undefined},{purpose:'public-research'},{accountScope:'different-synthetic-owner'}]){
  const f=setup(),read=f.input.readSnapshot;let reads=0;
  const result=await runPrivateInvestigation({...f.input,readSnapshot:async()=>{
   const snapshot=await read();return ++reads===3?{...snapshot,...patch} as any:snapshot;
  }});
  assert.equal(f.calls,1);assert.equal(result.status,'abstain');assert.equal(result.consumerInterpretation,null);
  if(result.status==='abstain')assert.equal(result.reason,'permission');
 }
});
