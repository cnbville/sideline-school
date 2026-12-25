import pandas as pd
B='nfl-data/'
d=pd.concat([pd.read_pickle(f'{B}pbp_{y}.pkl') for y in (2023,2024,2025)],ignore_index=True)
print([c for c in d.columns if 'shot' in c or c in('pass','rush','qb_dropback','pass_attempt','half_seconds_remaining','score_differential')])
f=d[d.play_type.isin(['run','pass'])]; col='qb_dropback' if 'qb_dropback' in d else 'pass'
n=f[(f.down==1)&(f.ydstogo==10)&(f.half_seconds_remaining>120)&(f.score_differential.abs()<=10)]
print('1st&10 neutral',n.groupby('shotgun')[col].agg(['mean','size'])); a=f[f.down==1]; print('all 1st',a.groupby('shotgun')[col].agg(['mean','size']))
for nm,q in (('2 1-3',(f.down==2)&(f.ydstogo<=3)),('2 4-7',(f.down==2)&f.ydstogo.between(4,7)),('2 8+',(f.down==2)&(f.ydstogo>=8)),('3 1-2',(f.down==3)&(f.ydstogo<=2)),('3 3-6',(f.down==3)&f.ydstogo.between(3,6)),('3 7+',(f.down==3)&(f.ydstogo>=7)),('1',f.down==1)):
    print(nm,round(f[q][col].mean(),3),len(f[q]))
