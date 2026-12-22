import test from 'node:test';
import assert from 'node:assert/strict';
import {rasterTriangle} from './dist/software3d.js';
const triangle=z=>new Float32Array([1,1,z,1,7,z,7,1,z]);
const shades=new Float32Array([1,1,1]);
test('depth buffer correctly hides a distant actor behind nearer geometry regardless of draw order',()=>{
 let c=new Uint32Array(64),d=new Float32Array(64);d.fill(Infinity);
 rasterTriangle(c,d,8,8,triangle(-.25),0,3,6,0xff3300,shades);
 let reference=c[18];assert.notEqual(reference,0);
 rasterTriangle(c,d,8,8,triangle(.3),0,3,6,0x0044ff,shades);
 assert.equal(c[18],reference);
 rasterTriangle(c,d,8,8,triangle(-.6),0,3,6,0x0044ff,shades);
 assert.notEqual(c[18],reference);assert.ok(Math.abs(d[18]+.6)<1e-6)
});
test('translucent effect blends without replacing nearer opaque depth',()=>{
 let c=new Uint32Array(64),d=new Float32Array(64);d.fill(Infinity);
 rasterTriangle(c,d,8,8,triangle(.1),0,3,6,0xffffff,shades);
 rasterTriangle(c,d,8,8,triangle(-.2),0,3,6,0x000000,shades,.5);
 assert.ok((c[18]&255)>=127&&(c[18]&255)<=128);assert.ok(Math.abs(d[18]-.1)<1e-6)
});
