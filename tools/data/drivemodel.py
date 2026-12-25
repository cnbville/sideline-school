# fit: result shares and lengths of late drives, by time left and score, smoothed toward the overall numbers; writes data/drivemodel.json
import pandas as pd, numpy as np, json
s=pd.read_pickle('nfl-data/drives.pkl'); h=s[(s.q>=3)&s.yl.between(55,85)].copy(); h['R']=h.res.map({'Touchdown':'TD','Field goal':'FG'}).fillna('NO')
T=[0,60,120,180,300,480,900,1800]; S=[-99,-17,-9,-4,-1,0,3,8,16,99]
h['tb']=pd.cut(h.t0,T,labels=False); h['sb']=pd.cut(h['diff'],S,labels=False)
base=h[h.t0>900].R.value_counts(normalize=True)
rowp=h.groupby('sb').R.value_counts(normalize=True).unstack().fillna(0)
P=[]; 
for tb in range(len(T)-1):
    r=[]
    for sb in range(len(S)-1):
        g=h[(h.tb==tb)&(h.sb==sb)]; same=h[(h.tb==tb)].R.value_counts(normalize=True); k=18; near=h[(h.sb==sb)&(h.tb.between(tb-1,tb+1))].R.value_counts(normalize=True)
        v=[(( (g.R==x).sum()+k*near.get(x,0))/(len(g)+k)) for x in ('TD','FG')]; r.append([round(float(z),3) for z in v])
    P.append(r)
# drives that ran out the clock count as "no points", length = all the time that was left
def q(x): return [int(v) for v in np.quantile(x,[.05,.15,.25,.35,.45,.55,.65,.75,.85,.95])]
long=h[h.t0>600]; D={x:q(long[long.R==x].dur) for x in ('TD','FG','NO')}
# late drives are faster when behind, slower when ahead: length as a share of the time left
F=[]
for tb in range(len(T)-1):
    r=[]
    for lo,hi in ((-99,-1),(0,0),(1,99)):
        g=h[(h.tb.between(max(0,tb),tb))&h['diff'].between(lo,hi)]; x={}
        for R in ('TD','FG','NO'):
            y=g[g.R==R]; y=y if len(y)>=25 else h[(h.tb.between(tb-1,tb+1))&(h.R==R)]
            x[R]=[round(float(v),3) for v in np.quantile(y.dur/y.t0,[.08,.25,.42,.58,.75,.92])]
        r.append(x)
    F.append(r)
json.dump({'T':T,'S':S,'P':P,'F':F},open('nfl-data/drivemodel.json','w'),separators=(',',':')); print(len(open('nfl-data/drivemodel.json').read())); print(P)
