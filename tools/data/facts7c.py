import pandas as pd, numpy as np
L=[]
for y in range(2021,2027):
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d)
d=pd.concat(L,ignore_index=True); d['desc']=d.desc.fillna('')
# challenges
c=d[d.desc.str.contains('challenged',case=False)]; c=c[~c.desc.str.contains('Replay Official|Replay Assistant',case=False)]
print('coach challenges by season'); print(c.groupby('season').agg(n=('play_id','size'),won=('desc',lambda x:x.str.contains('REVERSED').mean())).round(3)); print('all',len(c),c.desc.str.contains('REVERSED').mean().round(3))
# two point: run vs pass
t=d[(d.two_point_attempt==1)&d.two_point_conv_result.notna()]; print('2pt',t.groupby('play_type').two_point_conv_result.agg(['size',lambda x:(x=='success').mean()]).round(3))
# overtime since 2025
ot=d[(d.qtr>=5)&(d.season>=2025)&(d.season_type=='REG')]; G=ot.groupby('game_id'); print('OT games 2025-26',G.ngroups); res=[]
for k,x in G:
    p=x[x.posteam.notna()&x.play_type.isin(['run','pass','field_goal','punt'])]; 
    if len(p)==0: continue
    first=p.posteam.iloc[0]; h=x.home_team.iloc[0]; m=x.result.iloc[0]; win=None if m==0 else (h if m>0 else x.away_team.iloc[0]); res.append((k,first==win,m==0,p.drop_duplicates('fixed_drive').fixed_drive_result.tolist()[:4]))
print('first team with ball won',sum(a for _,a,t,_ in res),'ties',sum(t for _,a,t,_ in res),'of',len(res)); 
fd=[x[3][0] for x in res]; print('first drive result',pd.Series(fd).value_counts().to_dict())
# drives starting inside the last 2 minutes of a half by timeouts and field position: points
q=d[d.play_type.isin(['run','pass','field_goal','punt','qb_spike','qb_kneel'])].drop_duplicates(['game_id','fixed_drive']); q=q[(q.half_seconds_remaining<=120)&(q.half_seconds_remaining>=20)&(q.qtr==2)&(q.yardline_100.between(55,85))].copy(); q['pts']=q.fixed_drive_result.map({'Touchdown':7,'Field goal':3}).fillna(0); q['tb']=pd.cut(q.half_seconds_remaining,[19,40,60,90,120]); 
print('end of first half, start own 15-45: points by time and timeouts'); print(q.pivot_table(index='tb',columns='posteam_timeouts_remaining',values='pts',aggfunc=['mean','size'],observed=True).round(2)); print('scored share',q.groupby('tb',observed=True).pts.agg(lambda x:(x>0).mean()).round(3).to_dict())
# drives needing TD in last 2:00 of game down 4-8, needing FG down 1-3
w=d[d.play_type.isin(['run','pass'])].drop_duplicates(['game_id','fixed_drive']); w=w[(w.qtr==4)&(w.half_seconds_remaining<=120)&(w.half_seconds_remaining>=30)&(w.yardline_100.between(55,85))].copy(); w['td']=w.fixed_drive_result=='Touchdown'; w['sc']=w.fixed_drive_result.isin(['Touchdown','Field goal']); 
for nm,x in [('down 4-8',w[w.score_differential.between(-8,-4)]),('down 1-3',w[w.score_differential.between(-3,-1)]),('level',w[w.score_differential==0])]: print(nm,len(x),'TD',x.td.mean().round(3),'any score',x.sc.mean().round(3))
# kneel: seconds between a kneel and the next snap when the other team has no timeout
s=d[d.qb_kneel==1].copy(); n=d.shift(-1).loc[s.index]; x=(s.game_seconds_remaining-n.game_seconds_remaining)[(n.qb_kneel==1)&(s.defteam_timeouts_remaining==0)&(n.game_id==s.game_id)]; print('kneel to kneel seconds',x.describe().round(1).to_dict())
# halftime leads
h=d[(d.qtr==3)].drop_duplicates('game_id'); h=h.assign(hd=np.where(h.posteam==h.home_team,h.score_differential,-h.score_differential)); h=h[h.hd.notna()]; h['lead']=h.hd.abs(); h['won']=np.where(h.hd>0,h.result>0,h.result<0); print('win when leading at half',h[h.lead>0].groupby(pd.cut(h.lead,[0,3,7,10,14,21,60]),observed=True).won.agg(['mean','size']).round(3))
# receiving second half kickoff matters? penalties presnap by down
p=d[(d.penalty==1)&d.penalty_type.isin(['False Start','Delay of Game'])]; al=d[d.down.notna()&d.play_type.isin(['run','pass','no_play'])]; print('false start rate by down & long',{(k):round(v,4) for k,v in (p.groupby('down').size()/al.groupby('down').size()).items()})
# weather/roof fg
k=d[(d.field_goal_attempt==1)]; k=k.assign(ind=k.roof.isin(['dome','closed'])); print('FG 45+ indoors/outdoors',k[k.kick_distance>=45].groupby('ind').field_goal_result.agg(lambda x:(x=='made').mean()).round(3).to_dict()); w2=k[(k.kick_distance>=45)&(k.wind>=15)]; print('45+ wind>=15',len(w2),(w2.field_goal_result=='made').mean().round(3))
