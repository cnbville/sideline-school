import pandas as pd, json, numpy as np
A=[pd.read_pickle(f'nfl-data/pbp_{y}.pkl') for y in (2023,2024,2025,2026)]
d=pd.concat(A); r=d[d.down.notna()&((d['pass']==1)|(d['rush']==1))&(d.play_type!='no_play')&(d.half_seconds_remaining>120)&(d.score_differential.abs()<=16)].copy()
r=r[~((r.qtr==4)&(r.game_seconds_remaining<420))] if 'qtr' in r else r[~(r.game_seconds_remaining<420)]
def zone(y): return 0 if y<=5 else 1 if y<=10 else 2 if y<=20 else 3 if y<=50 else 4
def tg(x): return 0 if x<=2 else 1 if x<=5 else 2 if x<=8 else 3 if x<=10 else 4
r['z']=r.yardline_100.map(zone); r['t']=r.ydstogo.map(tg); r['conv']=(r.yards_gained>=r.ydstogo).astype(int); r['td']=((r.touchdown==1)&(r.yards_gained>=r.yardline_100)).astype(int)
out=[]
for (dn,z,t),q in r.groupby(['down','z','t']):
    if len(q)<150: continue
    s=q.sample(min(8,len(q)),random_state=3)
    out.append(dict(d=int(dn),z=int(z),t=int(t),n=len(q),conv=q.conv.mean(),y=q.yards_gained.mean(),td=q.td.mean(),ps=q['pass'].mean(),yp=q[q['pass']==1].yards_gained.mean(),yr=q[q['rush']==1].yards_gained.mean(),cp=q[q['pass']==1].conv.mean(),cr=q[q['rush']==1].conv.mean(),
      s=[dict(yl=int(a.yardline_100),down=int(a.down),dist=int(a.ydstogo),diff=int(a.score_differential),gs=int(a.game_seconds_remaining),hs=int(a.half_seconds_remaining)) for a in s.itertuples()]))
json.dump(json.loads(json.dumps(out,default=float)),open('nfl-data/bk.json','w')); print(len(out),sum(o['n'] for o in out))
