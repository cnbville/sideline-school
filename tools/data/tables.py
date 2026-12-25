import pandas as pd, numpy as np, json, sys
sys.path.insert(0,'tools/data')
from nets import train,run,out
D='nfl-data/'
S=pd.read_pickle(D+'S.pkl'); S['db']=S.qb_dropback==1
CV={'COVER_1':'C1','COVER_2':'C2','COVER_3':'C3','COVER_4':'C4','COVER_6':'C6','COVER_9':'C6','COVER_0':'C0','2_MAN':'2M'}
S['cv']=S.defense_coverage_type.map(CV)
d=S[S.db&S.cv.notna()].copy(); d['att']=(d.sack!=1)&(d.qb_scramble!=1)&(d.is_throw_away.astype(str).str.upper()!='TRUE')
RT={'QUICK OUT':'out','HITCH/CURL':'hitch','IN/DIG':'dig','GO':'go','DEEP OUT':'deepout','SHALLOW CROSS/DRAG':'drag','SLANT':'slant','POST':'post','SWING':'swing','CORNER':'corner','WHEEL':'wheel','TEXAS/ANGLE':'angle','SCREEN':'screen'}
t=d[d.att&d.route.isin(RT)].copy(); t['r']=t.route.map(RT); f=t[(t.yardline_100>20)]
Q=np.linspace(0,1,21); logit=lambda p:np.log(p/(1-p)); sg=lambda x:1/(1+np.exp(-x))
R={}
for r,g in f.groupby('r'):
    c0=g.complete_pass.mean(); i0=g.interception.mean(); q0=np.quantile(g[g.complete_pass==1].yards_gained,Q)
    o=dict(n=len(g),air=round(float(g.air_yards.median()),1),c=round(float(c0),3),i=round(float(i0),4),q=[int(x) for x in np.round(q0)],cv={})
    for v in ('C0','C1','2M','C2','C3','C4','C6'):
        h=g[g.cv==v]; n=len(h); k=250; c=(h.complete_pass.sum()+k*c0)/(n+k); m0=g[g.complete_pass==1].yards_gained.mean(); hc=h[h.complete_pass==1].yards_gained; m=(hc.sum()+120*m0)/(len(hc)+120); ii=(h.interception.sum()+900*i0)/(n+900)
        o['cv'][v]=[round(float(logit(c)-logit(c0)),3),round(float(m/m0),3),round(float(ii/i0),3)]
    R[r]=o
for r,o in R.items(): print(r,o['n'],'air',o['air'],'comp',o['c'],'int',o['i'],'med',o['q'][10],{v:x[:2] for v,x in o['cv'].items()})
# how completions shrink near the goal line, by depth
t['z']=pd.cut(t.yardline_100,[0,5,10,20,99],labels=['5','10','20','f']); base=t[t.yardline_100>20].groupby('r').complete_pass.mean(); t['exp']=t.r.map(base); t['deep']=np.where(t.air_yards<=5,'s',np.where(t.air_yards<=14,'m','l'))
zz=t.groupby(['z','deep'],observed=True).agg(a=('complete_pass','mean'),e=('exp','mean'),n=('exp','size'),i=('interception','mean')); zz['d']=logit(zz.a)-logit(zz.e); print(zz)
# pressure by rushers and kind of play
d['rk']=d.number_of_pass_rushers.clip(3,6); d['cls']=np.select([d.is_screen_pass,d.is_play_action,(d.route.isin(['SLANT','QUICK OUT','HITCH/CURL'])&(d.air_yards<=6))],['screen','pa','quick'],'drop')
print(d.groupby(['cls','rk']).agg(p=('was_pressure','mean'),n=('epa','size'),sack=('sack','mean'),ttt=('time_to_throw','mean')))
pr=d[d.was_pressure]; print('under pressure: sack',pr.sack.mean(),'scramble',pr.qb_scramble.mean()); a=pr[(pr.sack!=1)&(pr.qb_scramble!=1)]; print('throw comp',a.complete_pass.mean(),'int',a.interception.mean(),'exp',a.route.map({k:base[v] for k,v in RT.items()}).mean(),'throwaway',(a.is_throw_away.astype(str).str.upper()=='TRUE').mean())
npz=d[~d.was_pressure]; b=npz[(npz.sack!=1)&(npz.qb_scramble!=1)]; print('clean: scramble',npz.qb_scramble.mean(),'comp',b.complete_pass.mean(),'int',b.interception.mean(),'exp',b.route.map({k:base[v] for k,v in RT.items()}).mean())
print('comp by cov under pressure delta logit', logit(a.complete_pass.mean())-logit(b.complete_pass.mean()))
sq=np.quantile(d[d.sack==1].yards_gained,Q); scq=np.quantile(d[d.qb_scramble==1].yards_gained,Q); print('sack q',sq,'scr',scq); 
print('sack|pressure by rush',pr.groupby('rk').sack.mean().to_dict(),'scr man/zone',d.groupby('cv').qb_scramble.mean().to_dict())
# runs
r=S[~S.db&(S.play_type=='run')&~S.is_trick_play&~S.is_qb_sneak].copy(); r['box']=r.defenders_in_box.fillna(r.n_defense_box); r=r[r.box.between(4,11)&(r.yardline_100>12)]; r['k']=np.where(r.run_location=='middle','mid',np.where(r.run_gap=='end','end',np.where(r.run_gap=='tackle','tackle','guard'))); r['bx']=r.box.clip(5,9).astype(int); r.loc[r.bx==5,'bx']=6
RU={}
for k in('mid','guard','tackle','end'):
    for b in (6,7,8,9):
        g=r[(r.k==k)&(r.bx==b)&(r.ydstogo>2)]; g=g if len(g)>150 else r[(r.bx==b)&(r.ydstogo>2)]; RU[f'{k}{b}']=[int(x) for x in np.round(np.quantile(g.yards_gained,np.linspace(0,1,41)))]; print(k,b,len(g),round(g.yards_gained.mean(),2),round((g.yards_gained<=0).mean(),3),round((g.yards_gained>=10).mean(),3))
sh=S[~S.db&(S.play_type=='run')&(S.ydstogo<=2)&(S.down>=2)].copy(); sh['box']=sh.defenders_in_box.fillna(sh.n_defense_box); print('short yardage conv by box',sh[~sh.is_qb_sneak].assign(c=lambda x:(x.first_down==1)|(x.touchdown==1)).groupby(['ydstogo',sh.box.clip(6,10)]).c.agg(['mean','size']))
print('fumble lost run',r.fumble_lost.mean(),'pass comp',d[d.complete_pass==1].fumble_lost.mean(),'sack',d[d.sack==1].fumble_lost.mean())
json.dump(dict(routes=R,runs=RU,sack=[int(x) for x in np.round(sq)],scr=[int(x) for x in np.round(scq)]),open(D+'tables.json','w'))
