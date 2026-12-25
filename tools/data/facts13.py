import pandas as pd
B='nfl-data/'; L=[]
for y in (2023,2024,2025): L.append(pd.read_pickle(f'{B}pbp_{y}.pkl'))
d=pd.concat(L,ignore_index=True); d=d[d.series_success.notna()&(d.qb_kneel!=1)&(d.qb_spike!=1)]
rp=d.play_type.isin(['run','pass'])
F={'rp hs>120 |d|<=10':rp&(d.half_seconds_remaining>120)&(d.score_differential.abs()<=10),'rp hs>120 |d|<=8':rp&(d.half_seconds_remaining>120)&(d.score_differential.abs()<=8),'rp all':rp,'rp q1-3':rp&(d.qtr<=3)&(d.half_seconds_remaining>120),'rp |d|<=8':rp&(d.score_differential.abs()<=8),'rp |d|<=10 20-80':rp&(d.half_seconds_remaining>120)&(d.score_differential.abs()<=10)&d.yardline_100.between(20,80),'rp 20-80':rp&d.yardline_100.between(20,80)}
for k,m in F.items():
    a=d[m&(d.down==1)&(d.ydstogo==10)]; r=[round(100*a[a.yards_gained.between(lo,hi)].series_success.mean(),1) for lo,hi in ((-30,-1),(0,0),(1,2),(3,3),(4,5),(6,9))]
    b=d[m&(d.down==2)]; s=[round(100*b[b.ydstogo.between(lo,hi)].series_success.mean(),1) for lo,hi in ((1,2),(3,4),(5,6),(7,8),(9,10),(11,15))]
    c=d[m&(d.down==3)]; t=[round(100*c[c.ydstogo.between(lo,hi)].series_success.mean(),1) for lo,hi in ((1,2),(3,4),(5,6),(7,8),(9,10))]
    print(k,r,s,t)
print('lesson              45 53 59 66 71 83 | 89 80 72 63 57 47 | 75 58 50 40 36')
