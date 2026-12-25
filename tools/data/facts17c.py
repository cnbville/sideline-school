# Field goals, extra points, fakes, onside kicks; run facts17.py first
import pandas as pd, numpy as np
d=pd.read_pickle('nfl-data/st.pkl'); P=print
f=d[(d.field_goal_attempt==1)].copy(); f['good']=f.field_goal_result=='made'; f['blk']=f.field_goal_result=='blocked'
P('fg',len(f),'good %.1f blocked %.2f'%(f.good.mean()*100,f.blk.mean()*100)); P('by season good/blocked/50+ share/50+ good', {y:(round(x.good.mean()*100,1),round(x.blk.mean()*100,2),round((x.kick_distance>=50).mean()*100,1),round(x[x.kick_distance>=50].good.mean()*100,1),len(x)) for y,x in f.groupby('season')})
b=pd.cut(f.kick_distance,[0,29,34,39,44,49,54,59,75]); P(f.groupby(b,observed=True).agg(n=('good','size'),good=('good','mean'),blk=('blk','mean')).round(3).to_string())
f['w']=pd.to_numeric(f.wind,errors='coerce'); f['t']=pd.to_numeric(f.temp,errors='coerce'); ind=f.roof.isin(['dome','closed']); far=f.kick_distance>=40
P('40+ indoors %.1f (%d), outdoors %.1f (%d)'%(f[far&ind].good.mean()*100,(far&ind).sum(),f[far&~ind].good.mean()*100,(far&~ind).sum()))
o=f[far&~ind]; P(o.groupby(pd.cut(o.w,[-1,4,9,14,19,60])).good.agg(['mean','size']).round(3).to_string()); P(o.groupby(pd.cut(o.t,[-20,32,45,60,75,110])).good.agg(['mean','size']).round(3).to_string())
x=d[d.extra_point_attempt==1]; P('xp', {y:(round((v.extra_point_result=='good').mean()*100,1),round((v.extra_point_result=='blocked').mean()*100,2),len(v)) for y,v in x.groupby('season')})
bk=f[f.blk]; P('blocked fg returned for td',int(bk.return_touchdown.fillna(0).sum()),'of',len(bk))
# fakes
t=d[d.desc.str.contains('formation',case=False,na=False)&d.play_type.isin(['run','pass'])]; fp=t[t.desc.str.contains('punt formation',case=False)&(t.down==4)&(t.penalty.fillna(0)==0)]; fg=t[t.desc.str.contains('field goal formation',case=False)&(t.down==4)&(t.penalty.fillna(0)==0)]
for n,z in (('fake punt',fp),('fake field goal',fg)):
    z=z[(z.aborted_play.fillna(0)==0)]; P(n,len(z),'first down %.1f'%((z.fourth_down_converted==1).mean()*100),'per season',z.groupby('season').size().to_dict(),'togo',z.ydstogo.describe().round(1).to_dict()); P(z.groupby(pd.cut(z.ydstogo,[0,1,2,4,7,30]),observed=True).fourth_down_converted.agg(['mean','size']).round(2).to_string()); P('run/pass',z.groupby('play_type').fourth_down_converted.agg(['mean','size']).round(2).to_dict()); P(z.desc.sample(min(4,len(z)),random_state=3).str.slice(0,150).tolist())
# onside kicks by score, 2026
on=d[(d.kickoff_attempt==1)&d.desc.str.contains('onside',case=False,na=False)&(d.penalty.fillna(0)==0)].copy(); on['lead']=-on.score_differential  # posteam receives
P('onside by the kicking team s score 2026',on[on.season==2026].lead.describe().round(1).to_dict(),'not behind',int((on[on.season==2026].lead>=0).sum()),'in Q1-3',on.assign(e=on.qtr<4).groupby('season').e.sum().to_dict()); P('all 2021-26 recovered %.1f of %d'%(on.own_kickoff_recovery.mean()*100,len(on)))
# what ten yards of field position are worth
s=d[(d.down==1)&(d.ydstogo==10)&d.play_type.isin(['run','pass'])]; e=s.groupby(pd.cut(s.yardline_100,range(5,100,10))).ep.mean(); P('ep by yards to go',e.round(2).to_dict())
# biggest plays by type: share of all plays that swing the chance to win by 20 points or more is not here; mean |epa|
r=d[d.play_type.isin(['punt','field_goal','kickoff','run','pass'])]; P('mean |epa|',r.groupby('play_type').epa.apply(lambda v:v.abs().mean()).round(2).to_dict())
