const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const Roster = require('../roster');
const Soft = require('../soft');
const Curd = require('../curd');
const read = name => fs.readFileSync(path.join(__dirname, '..', 'guide', name), 'utf8');
const context = vm.createContext({Roster, URLSearchParams, location:{search:''}});
const trials = vm.runInContext(read('trials.js')+'\nEraserTrials', context);
const guide = vm.runInContext(read('book.js')+'\nPlayerGuide', context);
test('both sets of measurements cover the current roster and 2D material data',()=>{
  assert.equal(trials.length,Roster.list.length);
  for(const [id,player] of Roster.list.entries()){
    const r=trials[id];
    assert.equal(player.id,id);
    assert.equal(r[0],Soft.kind(id));
    assert.equal(r[1],Curd.level(id)?.[0]||0);
    assert(['tofu','sphere','gel','rigid','yield'].includes(r[4]));
    for(const i of [2,3,5,6]) assert(Number.isFinite(r[i])&&r[i]>=0,player.name);
  }
});
test('launch links set only valid first slots, including the standard eraser at ID 0',()=>{
  const teams=[[159,11,12],[173,116,53]];
  for(const search of ['?fighter=999','?fighter=-2','?fighter=','?rival=1','?fighter=1.2']){
    context.location.search=search;
    guide.applyLink(teams);
    assert.deepEqual(teams,[[159,11,12],[173,116,53]]);
  }
  context.location.search='?fighter=0&rival=178';
  guide.applyLink(teams);
  assert.deepEqual(teams,[[0,11,12],[178,116,53]]);
  context.location.search='?fighter=116&rival=999';
  guide.applyLink(teams);
  assert.deepEqual(teams,[[116,11,12],[0,116,53]]);
});
