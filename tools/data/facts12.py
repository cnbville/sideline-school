import pandas as pd, numpy as np, json
B='nfl-data/'; L=[]
for y in (2023,2024,2025): L.append(pd.read_pickle(f'{B}pbp_{y}.pkl'))
d=pd.concat(L,ignore_index=True)
q=d[d.play_type.isin(['run','pass'])&(d.half_seconds_remaining>120)&d.series_success.notna()&(d.qb_kneel!=1)]
a=q[(q.down==1)&(q.ydstogo==10)&(q.yardline_100>10)]
g=a.groupby(a.yards_gained.clip(-8,12)).series_success.agg(['mean','size']); print(g.round(3).T.to_string())
for lo,hi in ((-30,-1),(0,0),(1,2),(3,3),(4,5),(6,9)):
    x=a[a.yards_gained.between(lo,hi)]; print(lo,hi,round(x.series_success.mean(),3),len(x))
b=q[(q.down==2)]; print(b.groupby('ydstogo').series_success.agg(['mean','size']).head(16).round(3).T.to_string())
c=d[(d.down==3)&(d.half_seconds_remaining>120)&d.play_type.isin(['run','pass'])&d.series_success.notna()]; print(c.groupby('ydstogo').series_success.agg(['mean','size']).head(16).round(3).T.to_string())
f=d[(d.down==4)&(d.half_seconds_remaining>120)&d.play_type.isin(['run','pass'])]; print(f.groupby('ydstogo').first_down.agg(['mean','size']).head(12).round(3).T.to_string())
# 3rd down: rushers by distance, finer
import glob
p=[]; 
for y in (2023,2024,2025):
    x=pd.read_pickle(f'{B}part_{y}.pkl'); print(y,[c for c in x.columns][:14]); p.append(x)
