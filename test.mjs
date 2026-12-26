import assert from 'node:assert/strict';
import fs from 'node:fs';
import {startStaticServer} from './core/render/server.mjs';
import {resolveTargetUrl} from './core/render/browser.mjs';
const ids=fs.readdirSync('styles').filter(id=>fs.existsSync('styles/'+id+'/style.json'));
assert.equal(ids.length,132);
const server=await startStaticServer();
try {
  for(const id of ids){
    JSON.parse(fs.readFileSync('styles/'+id+'/style.json'));
    const r=await fetch(server.baseUrl+resolveTargetUrl(id,'',process.cwd()).urlPath);
    assert.equal(r.status,200,id);
    assert.ok(!r.headers.has('access-control-allow-origin'));
    assert.ok(r.headers.has('content-security-policy'));
    assert.ok((await r.text()).length>100);
  }
  for(const file of ['/package.json','/models/voices-v1.0.bin','/core/runtime/.env','/external/index.html','/core/runtime/%2e%2e%2fpackage.json']){
    assert.equal((await fetch(server.baseUrl+file)).status,403);
  }
  assert.equal((await fetch(server.baseUrl+'/core/runtime/stage.js',{headers:{Origin:'https://example.org'}})).status,403);
  assert.throws(()=>resolveTargetUrl('../index.html','',process.cwd()));
  assert.throws(()=>startStaticServer({host:'0.0.0.0'}));
  console.log('132 style demos and local server checks passed');
} finally {await server.close()}
