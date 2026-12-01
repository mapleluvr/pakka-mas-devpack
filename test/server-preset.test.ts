import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeMasServerOptions, createServerContribution } from '../src/server.ts';

test('MAS server preset preserves Telegraph switches and rejects invalid profile and grant selection', () => {
  for (const telegraphByProfile of [undefined, {}, {default:{}}, {default:{reasoning:true}}, {default:{communication:true}}, {default:{reasoning:true,communication:true}}, {default:{reasoning:false,communication:false}}]) {
    const options = JSON.parse(JSON.stringify({profiles:{default:['discover']},telegraphByProfile}));
    assert.deepEqual(decodeMasServerOptions(options, ['default','plain']), options);
    const contribution = createServerContribution(options, {profiles:['default','plain'],getMas:()=>undefined});
    assert.equal(contribution.fixedProfileAuthority,true);
    assert.equal(contribution.profiles.has('plain'),false);
    contribution.close?.();
  }
  for (const telegraphByProfile of [null,[],true,{default:null},{default:[]},{default:{reasoning:'true'}},{default:{communication:1}},{default:{communications:true}},{plain:{reasoning:true}},{missing:{communication:true}}]) {
    assert.throws(()=>decodeMasServerOptions({profiles:{default:['discover']},telegraphByProfile},['default','plain']), /Telegraph/);
  }
  for (const profiles of [{missing:['discover']},{default:['forged']},{default:['send','send']},{}]) assert.throws(()=>decodeMasServerOptions({profiles},['default']));
});
