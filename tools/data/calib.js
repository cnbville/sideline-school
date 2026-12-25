// Shifts every concept and every defense a little, so that on average they are worth what plays of that kind are worth in real games.
const fs=require('fs'),dir=__dirname + "/../../site/js/";const P=require(dir+'plays.js'),E=require(dir+'data.js'),M=require(dir+'model.js'),G=require(dir+'game.js');
E.bias={};E.dbias={};
const S=[{yl:68,down:1,dist:10,w:1},{yl:55,down:2,dist:7,w:.8},{yl:60,down:3,dist:6,w:.5}].map(x=>({gs:2400,hs:1200,diff:0,t1:3,t2:3,r2:0,...x}));const T=S.map(s=>M.table(s)),B=S.map(s=>M.ep(s.yl,s.down,s.dist,s.hs));
const early=[S[0],S[1]];const mixD=S.map(s=>{const g=G.create({yl:s.yl,down:s.down,dist:s.dist,clock:600});return G.defenseMix(G.sit(g),'balanced','gun22')});const mixO=S.map(s=>{const g=G.create({yl:s.yl,down:s.down,dist:s.dist,clock:600});return G.offenseMix(G.sit(g),'balanced')});
const target={quick:.03,drop:.035,pa:.085,rpo:.04,screen:-.03},runT={iz:-.03,oz:-.03,duo:-.035,power:-.035,counter:-.03,draw:-.05,toss:-.045,jet:-.045,read:-.025,trap:-.05};
const famT={c3:.015,c1:0,c2:-.01,t2:-.01,c4:.01,c6:-.015,m2:-.015,blitz1:0,c0:.065,fire:.015,sim:-.01,load:.11,drop8:.0,prevent:.07};
const epaP=(id,d,i)=>M.worth(M.outcome(id,d,S[i],{}),T[i])-B[i];
const valC=(id,idx)=>{let v=0,w=0;for(const i of idx)for(const d in mixD[i]){const q=S[i].w*mixD[i][d];v+=q*epaP(id,d,i);w+=q}return v/w};
const valD=d=>{let v=0,w=0;for(const i of [0,1,2])for(const id in mixO[i])if(P.isPass(id)){const q=S[i].w*mixO[i][id];v+=q*epaP(id,d,i);w+=q}return v/w};
for(let it=0;it<14;it++){M.reset();let e1=0,e2=0;const nb={},nd={};for(const id in P.PASS){if(id==='hail'||id==='papop'||id==='fade'&&0)continue;const t=P.PASS[id].type,g=target[t]-valC(id,t==='pa'||t==='rpo'||t==='screen'?[0,1]:[0,1,2]);e1=Math.max(e1,Math.abs(g));nb[id]=(E.bias[id]||0)+g*1.7}for(const id in runT){const g=runT[id]-valC(id,[0,1]);e1=Math.max(e1,Math.abs(g));nb[id]=(E.bias[id]||0)+g*8}
let m=0,n=0;const v={};for(const d in famT){v[d]=valD(d);m+=v[d]-famT[d];n++}m/=n;for(const d in famT){const g=famT[d]+m-v[d];e2=Math.max(e2,Math.abs(g));nd[d]=(E.dbias[d]||0)+g*1.5}Object.assign(E.bias,nb);Object.assign(E.dbias,nd);if(it>11)console.log('step',it,'largest gap plays',e1.toFixed(3),'defenses',e2.toFixed(3))}
const r=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Math.round(v*1000)/1000]));E.bias=r(E.bias);E.dbias=r(E.dbias);E.dbias.goal=0;E.bias.papop=.1;console.log(JSON.stringify(E.bias));console.log(JSON.stringify(E.dbias));
const src=fs.readFileSync(dir+'data.js','utf8'),head=src.split('\n')[0];fs.writeFileSync(dir+'data.js',head+'\n(function (root) { const E = '+JSON.stringify(E)+';\nif (typeof module !== "undefined" && module.exports) module.exports = E; else root.League = E; })(typeof window === "undefined" ? globalThis : window);\n');
