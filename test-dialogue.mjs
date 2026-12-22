import test from 'node:test';import assert from 'node:assert/strict';
import {start,travel,interact,missions} from './dist/engine.js';
import {friendPrompt,gossipCost} from './dist/dialogue.js';
import {nextLead} from './dist/guide.js';
for(let i=0;i<5;i++)test('tale '+(i+1)+' gossip is optional and never gives a free clue',()=>{
 let s=start(i);travel(s,'friends');let t=s.t,opening=friendPrompt(s);
 assert.equal(opening.choices[0][1],'friend');assert.equal(opening.choices[1][1],'gossip');
 let reply=interact(s,'friends','gossip');assert.ok(reply.length>30);assert.equal(s.t-t,gossipCost[0]);assert.equal(s.friend,false);assert.equal(s.notes.length,0);assert.equal(nextLead(s),'friends');assert.equal(s.banterStage,1);
 let second=interact(s,'friends','gossip');assert.notEqual(second,reply);assert.equal(s.banterMinutes,14);assert.ok(!friendPrompt(s).choices.some(x=>x[1]==='gossip'));
 assert.match(interact(s,'friends','friend'),new RegExp(missions[i].code));assert.equal(s.friend,true);assert.equal(s.t-t,17);
});
test('straight to the point is still the fastest path',()=>{let s=start(0);travel(s,'friends');let t=s.t;assert.match(friendPrompt(s).line,/club yesterday/);assert.match(interact(s,'friends','friend'),/R-12/);assert.equal(s.t-t,3);assert.equal(s.banterMinutes,0)});
test('older saves safely initialize banter and you cannot gossip after already receiving advice',()=>{let s=start(0);delete s.banterStage;delete s.banterMinutes;travel(s,'friends');interact(s,'friends','gossip');assert.equal(s.banterMinutes,6);interact(s,'friends','friend');let t=s.t;interact(s,'friends','gossip');assert.equal(s.t,t)});
