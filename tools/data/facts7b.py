import pandas as pd, numpy as np
L=[]
for y in range(2021,2027):
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d)
d=pd.concat(L,ignore_index=True); d['desc']=d.desc.fillna('')
r=d[d.play_type.isin(['run','pass'])&(d.qb_kneel!=1)&(d.qb_spike!=1)&d.down.notna()].copy()
r['ex']=((r.play_type=='run')&(r.yards_gained>=12)|(r.play_type=='pass')&(r.yards_gained>=16)).astype(int)
r['neg']=((r.yards_gained<0)|(r.sack==1)).astype(int)
g=r[r.season>=2023].groupby(['game_id','fixed_drive']).agg(res=('fixed_drive_result','first'),n=('down','size'),ex=('ex','sum'),neg=('neg','sum'),st=('yardline_100','first'),s=('half_seconds_remaining','first'))
g['pts']=g.res.map({'Touchdown':7,'Field goal':3}).fillna(0); g['sc']=g.pts>0; g=g[g.s>150]
print('explosive plays per drive ->score, TD'); print(g.groupby(g.ex.clip(upper=3)).agg(n=('sc','size'),score=('sc','mean'),td=('pts',lambda x:(x==7).mean()),pts=('pts','mean')).round(3))
print('sack or loss in drive'); print(g.groupby(g.neg.clip(upper=3)).agg(n=('sc','size'),score=('sc','mean'),pts=('pts','mean')).round(3))
print('TD drives by plays'); t=g[g.pts==7]; print('median plays',t.n.median(),'share >=10',(t.n>=10).mean().round(3)); print('10+ play drives overall share',(g.n>=10).mean().round(3))
# m) first 15 plays
o=r[r.season>=2023].sort_values(['game_id','play_id']).copy(); o['k']=o.groupby(['game_id','posteam']).cumcount()+1
b=pd.cut(o.k,[0,15,30,45,100]); print(o.groupby(b,observed=True).agg(epa=('epa','mean'),succ=('success','mean'),yds=('yards_gained','mean'),n=('epa','size')).round(3))
fd=g.reset_index(); 
o2=d[(d.season>=2023)].drop_duplicates(['game_id','fixed_drive']); o2=o2[o2.posteam.notna()].copy(); o2['dn']=o2.groupby(['game_id','posteam']).cumcount()+1; o2['pts']=o2.fixed_drive_result.map({'Touchdown':7,'Field goal':3}).fillna(0); print('points by drive number'); print(o2.groupby(o2.dn.clip(upper=8)).pts.mean().round(2).to_dict())
# success by down
r3=r[r.season>=2023]; print('success by down',r3.groupby('down').success.mean().round(3).to_dict()); print('explosive rate run/pass',r3.groupby('play_type').ex.mean().round(3).to_dict())
# go rate by season on 4th & 1, 2, 3-5 between the 40s etc
f=d[(d.down==4)&d.play_type.isin(['run','pass','punt','field_goal'])&(d.qtr<=3)].copy(); f['go']=f.play_type.isin(['run','pass']); f['b']=pd.cut(f.ydstogo,[0,1,2,4,7,30]); print('go rate q1-3'); print(f.groupby(['season','b'],observed=True).go.mean().unstack().round(2))
m=f[f.yardline_100.between(35,55)]; print('go rate from midfield to 35'); print(m.groupby(['season','b'],observed=True).go.mean().unstack().round(2))
# backed up
bk=d[(d.season>=2021)&(d.down==1)&(d.ydstogo==10)&d.play_type.isin(['run','pass'])]; bk=bk.assign(b=pd.cut(bk.yardline_100,[89,94,97,99])); q=bk.groupby('b',observed=True); print('backed up 1st down',q.agg(n=('epa','size'),ep=('ep','mean'),run=('rush','mean')).round(2)); 
dr=d.drop_duplicates(['game_id','fixed_drive']); dr=dr[dr.yardline_100>=95]; print('drives starting own 1-5',len(dr),dr.fixed_drive_result.value_counts(normalize=True).round(3).to_dict()); sf=d[(d.safety==1)&(d.yardline_100>=90)]; print('safeties',len(d[d.safety==1]),len(sf))
