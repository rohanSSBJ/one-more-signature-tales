// Independent walkability and A* logic shared by live renderer and tests.
export function blocked(x,z,colliders,bound=12.85){return Math.abs(x)>bound||Math.abs(z)>bound||colliders.some(c=>Math.abs(x-c.x)<c.hx+.20&&Math.abs(z-c.z)<c.hz+.20)}
export function findGridPath(start,goal,isBlocked,step=.48){
 const round=v=>Math.round(v/step),key=(x,z)=>x+','+z,first=[round(start.x),round(start.z)],end=[round(goal.x),round(goal.z)],goalKey=key(...end);
 if(isBlocked(goal.x,goal.z))return [];
 let todo=[{x:first[0],z:first[1],g:0,f:0}],prev=new Map(),best=new Map([[key(...first),0]]),found=null;
 for(let n=0;todo.length&&n<5000;n++){todo.sort((a,b)=>a.f-b.f);let cur=todo.shift(),ck=key(cur.x,cur.z);if(cur.x===end[0]&&cur.z===end[1]){found=ck;break}
 for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let x=cur.x+dx,z=cur.z+dz,k=key(x,z),g=cur.g+1;if(isBlocked(x*step,z*step)&&k!==goalKey)continue;if(g>=(best.get(k)??Infinity))continue;best.set(k,g);prev.set(k,ck);todo.push({x,z,g,f:g+Math.abs(x-end[0])+Math.abs(z-end[1])})}}
 if(!found)return [];let route=[];let k=found;
 while(prev.has(k)){let [x,z]=k.split(',').map(Number);route.push({x:x*step,z:z*step});k=prev.get(k)}route.reverse();route.push({...goal});
 let simple=[];for(let i=0;i<route.length;i++){if(i===0||i===route.length-1){simple.push(route[i]);continue}let a=route[i-1],b=route[i],c=route[i+1];if(Math.abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))>.001)simple.push(b)}return simple
}
