# Numbers by position, third part: what the charting says about throws, catches and sacks (FTN Data via nflverse, NFL plays 2023 to 2026)
import pandas as pd, numpy as np
D='nfl-data/'; pd.set_option('display.width',200)
use=['game_id','play_id','season','season_type','posteam','qb_dropback','pass_attempt','sack','qb_scramble','complete_pass','interception','epa','success','yards_gained','air_yards','yards_after_catch','down','ydstogo','qb_hit','qb_spike','two_point_attempt','fumble','rush','qb_kneel','run_location','run_gap','shotgun','first_down']
P=pd.concat([pd.read_csv(f'{D}pbp_{y}.csv.gz',usecols=use,low_memory=False) for y in (2023,2024,2025,2026)])
F=pd.concat([pd.read_csv(f'{D}ftn_{y}.csv',low_memory=False) for y in (2023,2024,2025,2026)])
m=P.merge(F,left_on=['game_id','play_id'],right_on=['nflverse_game_id','nflverse_play_id'],how='inner',suffixes=('','_f'))
q=m[(m.qb_dropback==1)&(m.two_point_attempt!=1)&(m.qb_spike!=1)]; t=q[(q.pass_attempt==1)&(q.sack!=1)]
print('dropbacks',len(q),'throws',len(t))
def tab(d,k,name): g=d.groupby(k).agg(n=('epa','size'),comp=('complete_pass','mean'),yds=('yards_gained','mean'),epa=('epa','mean'),int_=('interception','mean'),succ=('success','mean')); g['share']=g.n/g.n.sum(); print(name,'\n',g.round(3).to_string())
tab(t,'read_thrown','which read')
tab(t,'is_qb_out_of_pocket','out of the pocket')
print('thrown away',round(100*t.is_throw_away.mean(),1),'% ; interception worthy',round(100*t.is_interception_worthy.mean(),1),'% ; real interceptions',round(100*t.interception.mean(),1),'; worthy ones intercepted',round(100*t[t.is_interception_worthy==1].interception.mean(),0),'; interceptions that were not worthy',round(100*(t[t.interception==1].is_interception_worthy==0).mean(),0))
x=t[t.is_throw_away!=1]; print('catchable',round(100*x.is_catchable_ball.mean(),1));
x=x.assign(z=pd.cut(x.air_yards,[-99,0,5,10,15,20,30,99],labels=['behind','1-5','6-10','11-15','16-20','21-30','31+']))
print(x.groupby('z',observed=True).agg(n=('epa','size'),catchable=('is_catchable_ball','mean'),caught=('complete_pass','mean'),contested=('is_contested_ball','mean'),epa=('epa','mean'),int_=('interception','mean')).round(3).to_string())
c=x[x.is_contested_ball==1]; print('contested',round(100*x.is_contested_ball.mean(),1),'% caught',round(100*c.complete_pass.mean(),1),'open balls caught',round(100*x[(x.is_contested_ball!=1)&(x.is_catchable_ball==1)].complete_pass.mean(),1),'drops of catchable',round(100*x[x.is_catchable_ball==1].is_drop.mean(),1),'created',round(100*x.is_created_reception.mean(),1))
s=q[q.sack==1]; print('sacks',len(s),'blamed on the quarterback',round(100*s.is_qb_fault_sack.mean(),1),'%; out of the pocket',round(100*s.is_qb_out_of_pocket.mean(),1))
# time to throw from the participation files 2023 to 2025
A=pd.concat([pd.read_csv(f'{D}part_{y}.csv',usecols=['nflverse_game_id','play_id','time_to_throw','was_pressure','number_of_pass_rushers'],low_memory=False) for y in (2023,2024,2025)])
z=q.merge(A,left_on=['game_id','play_id'],right_on=['nflverse_game_id','play_id'],suffixes=('','_a')); z=z[z.time_to_throw.notna()&(z.is_screen_pass!=1)]
z['w']=pd.cut(z.time_to_throw,[0,2,2.5,3,3.5,4,5,20],labels=['under 2','2-2.5','2.5-3','3-3.5','3.5-4','4-5','5+'])
print(z.groupby('w',observed=True).agg(n=('epa','size'),epa=('epa','mean'),comp=('complete_pass','mean'),sack=('sack','mean'),pressure=('was_pressure','mean'),int_=('interception','mean'),yds=('yards_gained','mean')).round(3).to_string())
print('fumbles by the quarterback per 100 dropbacks',round(100*q.fumble.mean(),2),'on sacks',round(100*s.fumble.mean(),1))
r=q[q.qb_scramble==1]; print('scrambles',len(r),'yards',round(r.yards_gained.mean(),1),'success',round(r.success.mean(),3),'epa',round(r.epa.mean(),2),'on third down first down',round(r[r.down==3].first_down.mean(),2))
# team level: what goes together with a good passing game
k=q.assign(oop=q.is_qb_out_of_pocket).groupby(['season','posteam']).agg(epa=('epa','mean'),sack=('sack','mean'),fault=('is_qb_fault_sack','mean'),oop=('oop','mean'),first=('read_thrown',lambda v:(v.astype(str)=='1').mean()))
print('team seasons',len(k),'link with EPA a dropback',k.corr().epa.round(2).to_dict())
