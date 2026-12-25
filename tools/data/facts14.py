import pandas as pd, numpy as np, json
B='nfl-data/'; L=[]
for y in (2023,2024,2025): L.append(pd.read_pickle(f'{B}pbp_{y}.pkl'))
d=pd.concat(L,ignore_index=True); d=d[d.series_success.notna()&(d.qb_kneel!=1)&(d.qb_spike!=1)&d.play_type.isin(['run','pass'])]
def sm(x,n,k):
    x=np.nan_to_num(np.asarray(x,float)); n=np.nan_to_num(np.asarray(n,float)); i=np.arange(len(x)); r=[]
    for j in i:
        w=np.exp(-.5*((i-j)/k)**2)*np.sqrt(n+1)*(n>0); r.append((x*w).sum()/w.sum())
    return [round(100*float(v)) for v in r]
o={}
a=d[(d.down==1)&(d.ydstogo==10)]; g=a.groupby(a.yards_gained.clip(-8,9)).series_success.agg(['mean','size']).reindex(range(-8,10)); o['after1']=sm(g['mean'],g['size'],.7); print('all 1st&10',a.series_success.mean())
for dn,k in ((2,.6),(3,.7)):
    b=d[(d.down==dn)&d.ydstogo.between(1,20)]; g=b.groupby('ydstogo').series_success.agg(['mean','size']).reindex(range(1,21)); o[f'set{dn}']=sm(g['mean'],g['size'],k)
for k,v in o.items(): print(k,v)
t=json.load(open(B+'tools.json')); t.update(o); json.dump(t,open(B+'tools.json','w'))
print({k:t[k] for k in ('rzTD','rzFG','dr_td','dr_fg','dr_punt')})
