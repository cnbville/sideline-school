# The numbers themselves; run facts17.py first
import pandas as pd, numpy as np
d=pd.read_pickle('nfl-data/st.pkl'); d=d[d.play_type.notna()|d.special_teams_play.eq(1)]
P=lambda *a: print(*a)
g=d.game_id.nunique()/6; games=d.groupby('season').game_id.nunique(); P('games',games.to_dict())
real=d[(d.play_type.isin(['run','pass','punt','field_goal','kickoff','extra_point','qb_kneel','qb_spike']))]
P('plays a game by type', (real.play_type.value_counts()/d.game_id.nunique()).round(2).to_dict())
r26=real[real.season>=2025]; n=r26.game_id.nunique(); P('2025-26 plays a game by type', (r26.play_type.value_counts()/n).round(2).to_dict())
st=real[real.play_type.isin(['punt','field_goal','kickoff','extra_point'])]; P('share of special teams plays', round(len(st)/len(real)*100,1), '2025-26', round(len(st[st.season>=2025])/len(r26)*100,1))
# ---- kickoffs
k=d[(d.kickoff_attempt==1)&(d.penalty.fillna(0)==0)].copy(); on=k.desc.str.contains('onside',case=False,na=False); P('onside a season',k[on].groupby('season').size().to_dict(),'recovered',k[on].groupby('season').own_kickoff_recovery.mean().mul(100).round(1).to_dict())
k=k[~on]; k['ret']=k.return_yards.fillna(0)
for y,x in k.groupby('season'):
    b=x.touchback==1; r=~b&(x.kickoff_fair_catch!=1)&(x.kickoff_out_of_bounds!=1); P(y,'kickoffs',len(x),'TB %.1f'%(b.mean()*100),'oob %.1f'%(x.kickoff_out_of_bounds.mean()*100),'returned %.1f'%(r.mean()*100),'avg ret %.1f'%x[r].ret.mean(),'40+ %.1f'%((x[r].ret>=40).mean()*100),'TD',int(x[r].return_touchdown.fillna(0).sum()),'fumble lost %.2f'%(x[r].fumble_lost.mean()*100))
# start of the next drive after a kickoff
a=d.sort_values(['game_id','play_id']); nx=a.groupby('game_id').shift(-1); a['ny']=nx.yardline_100; a['npos']=nx.posteam; a['ndown']=nx.down; a['ntype']=nx.play_type
kk=a[(a.kickoff_attempt==1)&~a.desc.str.contains('onside',case=False,na=False)&(a.ndown==1)&(a.half_seconds_remaining>30)&a.ntype.isin(['run','pass'])&(a.npos==a.posteam)]
kk=kk.assign(start=100-kk.ny); P('average start after kickoffs',kk.groupby('season').start.mean().round(1).to_dict()); 
z=kk[kk.season>=2025]; rr=z[(z.touchback!=1)&(z.kickoff_out_of_bounds!=1)]; P('2025-26 after a return: start mean %.1f'%rr.start.mean(), 'quantiles',rr.start.quantile([.1,.25,.5,.75,.9]).to_dict(),'share short of 25: %.1f'%((rr.start<25).mean()*100),'25-29 %.1f'%(rr.start.between(25,29).mean()*100),'30-34 %.1f'%(rr.start.between(30,34).mean()*100),'35-39 %.1f'%(rr.start.between(35,39).mean()*100),'40+ %.1f'%((rr.start>=40).mean()*100))
P('2025-26 start 20 (rolled in):', round((z.start==20).mean()*100,1),'start 35',round((z.start==35).mean()*100,1),'start 40',round((z.start==40).mean()*100,1))
P('penalty on kickoff 2025-26 %.1f'%(d[(d.kickoff_attempt==1)&(d.season>=2025)].penalty.mean()*100))
# catch point of returned kicks in 2025-26: "to HOU 3"
m=z.desc.str.extract(r'kicks (\d+) yards? from [A-Z]+ (\d+) to (?:(end zone)|[A-Z]+ (-?\d+)|(\d+))'); z=z.assign(at=np.where(m[2].notna(),0,pd.to_numeric(m[3].fillna(m[4]),errors='coerce'))); z['ret']=(z.touchback!=1)&(z.kickoff_out_of_bounds!=1)
z['ez']=m[2].notna(); w=z[z.ret&~z.ez&z['at'].notna()]; P('landing spot of returned kicks: mean %.1f'%w['at'].mean()); P(w.groupby(pd.cut(w['at'],[-1,2,5,8,12,16,20,40])).start.agg(['mean','size']).round(1).to_string())
# ---- punts
p=d[(d.punt_attempt==1)&(d.penalty.fillna(0)==0)].copy(); P('punts',len(p),'blocked %.2f'%(p.punt_blocked.mean()*100)); q=p[p.punt_blocked!=1].copy(); q['net']=q.kick_distance-q.return_yards.fillna(0)-np.where(q.touchback==1,20,0)
for y,x in q.groupby('season'): P(y,'gross %.1f net %.1f'%(x.kick_distance.mean(),x.net.mean()),'TB %.1f in20 %.1f fair %.1f downed %.1f oob %.1f'%tuple(x[c].mean()*100 for c in ['touchback','punt_inside_twenty','punt_fair_catch','punt_downed','punt_out_of_bounds']))
ret=(q.touchback!=1)&(q.punt_fair_catch!=1)&(q.punt_downed!=1)&(q.punt_out_of_bounds!=1); P('returned %.1f'%(ret.mean()*100),'avg %.1f'%q[ret].return_yards.mean(),'median',q[ret].return_yards.median(),'20+ %.1f'%((q[ret].return_yards>=20).mean()*100),'TD %.2f'%(q[ret].return_touchdown.mean()*100),'one TD every',round(ret.sum()/q[ret].return_touchdown.sum()),'returns','fumble lost %.2f'%(q[ret].fumble_lost.mean()*100))
q['b']=pd.cut(q.yardline_100,[0,40,45,50,55,60,65,70,75,80,85,90,99]); P(q.groupby('b',observed=True).agg(n=('net','size'),gross=('kick_distance','mean'),net=('net','mean'),tb=('touchback','mean'),in20=('punt_inside_twenty','mean'),fc=('punt_fair_catch','mean')).round(2).to_string())
P('penalty on punts %.1f'%(d[d.punt_attempt==1].penalty.mean()*100),'after returns %.1f'%(d[(d.punt_attempt==1)&(d.punt_fair_catch!=1)&(d.touchback!=1)&(d.punt_downed!=1)&(d.punt_out_of_bounds!=1)].penalty.mean()*100)); P(d[(d.punt_attempt==1)&(d.penalty==1)].penalty_type.value_counts().head(8).to_dict())
P(d[(d.kickoff_attempt==1)&(d.penalty==1)&(d.season>=2025)].penalty_type.value_counts().head(8).to_dict())
P('epa: punt blocked %.2f'%d[d.punt_blocked==1].epa.mean(), 'fg blocked %.2f'%d[d.field_goal_result=='blocked'].epa.mean(),'punt ret TD %.2f'%d[(d.punt_attempt==1)&(d.return_touchdown==1)].epa.mean(),'kick ret TD %.2f'%d[(d.kickoff_attempt==1)&(d.return_touchdown==1)].epa.mean(),'muff/fumble lost on punt by returner %.2f'%d[(d.punt_attempt==1)&(d.fumble_lost==1)&(d.fumbled_1_team!=d.posteam)].epa.mean(), 'n',len(d[(d.punt_attempt==1)&(d.fumble_lost==1)&(d.fumbled_1_team!=d.posteam)]))
