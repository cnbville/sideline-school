import pandas as pd, numpy as np, json
B='nfl-data/'; L=[]
for y in (2023,2024,2025,2026): L.append(pd.read_pickle(f'{B}pbp_{y}.pkl').assign(season=y))
d=pd.concat(L,ignore_index=True)
def loess(x,y,n,at,h):
    r=[]
    for a in at:
        w=np.clip(1-(np.abs(x-a)/h)**3,0,None)**3*n; X=np.c_[np.ones(len(x)),x-a]; A=(X*w[:,None]).T@X; r.append(float(np.linalg.lstsq(A,(X*w[:,None]).T@y,rcond=None)[0][0]))
    return np.clip(r,0,1)
t=json.load(open(B+'tools.json'))
# red zone
f=d[(d.down==1)&d.play_type.isin(['run','pass'])&d.yardline_100.between(1,28)&((d.goal_to_go==1)|(d.yardline_100>10))]
g=f.groupby('yardline_100').fixed_drive_result.agg(td=lambda x:(x=='Touchdown').mean(),fg=lambda x:(x=='Field goal').mean(),n='size'); x=g.index.values.astype(float)
for lo,hi in ((1,1),(2,2),(3,3),(4,5),(6,7),(8,10),(11,20)):
    z=f[f.yardline_100.between(lo,hi)]; print(lo,hi,round((z.fixed_drive_result=='Touchdown').mean(),3),round((z.fixed_drive_result=='Field goal').mean(),3),len(z))
for k,c in (('rzTD','td'),('rzFG','fg')): t[k]=[round(100*v) for v in loess(x,g[c].values,g.n.values.astype(float),range(1,21),4.5)]; print(k,t[k])
# drives
e=d[(d.season<=2025)&d.fixed_drive.notna()&d.posteam.notna()&d.play_type.isin(['run','pass'])].sort_values(['game_id','play_id']).groupby(['game_id','fixed_drive']).first().reset_index(); e=e[(e.half_seconds_remaining>180)&e.yardline_100.notna()]; e['own']=100-e.yardline_100; R=e.fixed_drive_result
K=pd.DataFrame({'own':e.own,'td':(R=='Touchdown').astype(float),'fg':(R=='Field goal').astype(float),'punt':(R=='Punt').astype(float),'n':1}); G=K.groupby('own').agg(td=('td','mean'),fg=('fg','mean'),punt=('punt','mean'),n=('n','size')); x=G.index.values.astype(float); at=[1]+list(range(5,100,5))
z=e[e.own<=5]; print('own 1-5',z.fixed_drive_result.value_counts(normalize=True).round(3).to_dict(),len(z))
for c in ('td','fg','punt'): t['dr_'+c]=[round(100*v) for v in loess(x,G[c].values,G.n.values.astype(float),at,14)]; print(c,t['dr_'+c])
print('at',at); json.dump(t,open(B+'tools.json','w'))
