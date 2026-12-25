# Money and work by position: contracts, tackles, targets, sacks, penalties (nflverse files in data/pos and the plays of 2023 to 2026)
import pandas as pd, numpy as np
D='nfl-data/pos/'
c=pd.read_csv(D+'contracts.csv.gz',low_memory=False)
a=c[c.is_active==True].copy() if c.is_active.dtype==bool else c[c.is_active.astype(str).str.upper().isin(['TRUE','1'])].copy()
a=a.sort_values('apy_cap_pct',ascending=False)
print('active',len(a),a.year_signed.value_counts().head(5).to_dict(),a.position.value_counts().to_dict())
for p,g in a.groupby('position'):
    t=g.head(10); print(f"money {p:5} top 10 average {t.apy.mean():5.1f} m, {100*t.apy_cap_pct.mean():4.1f}% of the cap; best {g.apy.max():.1f}; number 32 {g.apy.iloc[31] if len(g)>31 else 0:.1f}")
# what a team spends: sum of cap share by position for the 32 teams is not in the file (no cap hits), so the top 10 have to do

R=pd.concat([pd.read_csv(D+f'roster_{y}.csv',low_memory=False).assign(y=y) for y in (2023,2024,2025,2026)])
print('roster columns',[x for x in R.columns if 'pos' in x])
key=R.drop_duplicates(['y','gsis_id']).set_index(['y','gsis_id'])[['position','depth_chart_position']]
use='penalty_player_id penalty_type season posteam defteam penalty_team play_type season_type game_id solo_tackle_1_player_id solo_tackle_2_player_id assist_tackle_1_player_id assist_tackle_2_player_id tackle_with_assist_1_player_id sack_player_id half_sack_1_player_id half_sack_2_player_id interception_player_id pass_defense_1_player_id pass_defense_2_player_id receiver_player_id rusher_player_id tackle_for_loss_1_player_id qb_hit_1_player_id complete_pass yards_gained air_yards yards_after_catch pass touchdown epa pass_attempt down ydstogo yardline_100 success first_down qb_dropback two_point_attempt interception forced_fumble_player_1_player_id'.split()
P=pd.concat([pd.read_csv(f'nfl-data/pbp_{y}.csv.gz',usecols=lambda c:c in use,low_memory=False) for y in (2023,2024,2025,2026)]); P=P[P.season_type=='REG']
games=P.game_id.nunique(); print('games',games)
def pos(col,dc=True):
    q=P[P[col].notna()]; k=pd.MultiIndex.from_arrays([q.season,q[col]]); m=key.reindex(k); return (m.depth_chart_position if dc else m.position).values,q
for col,n in (('sack_player_id','full sacks'),('interception_player_id','interceptions'),('pass_defense_1_player_id','passes broken up'),('solo_tackle_1_player_id','solo tackles'),('tackle_for_loss_1_player_id','tackles for loss'),('qb_hit_1_player_id','hits on the quarterback'),('receiver_player_id','targets'),('rusher_player_id','carries'),('forced_fumble_player_1_player_id','forced fumbles')):
    p,q=pos(col); s=pd.Series(p).value_counts(normalize=True)*100; print(n,len(q),{k:round(v,1) for k,v in s.head(14).items()})
p,q=pos('penalty_player_id'); q=q.assign(p=p)
for t in ('False Start','Offensive Holding','Defensive Pass Interference','Defensive Holding','Neutral Zone Infraction','Defensive Offside','Roughing the Passer','Offensive Pass Interference','Unnecessary Roughness','Illegal Block Above the Waist','Ineligible Downfield Pass','Illegal Formation'):
    x=q[q.penalty_type==t]; s=x.p.value_counts(normalize=True)*100; print('flag',t,len(x),round(len(x)/games,2),'a game',{k:round(v) for k,v in s.head(8).items()})
# catching by position
p,q=pos('receiver_player_id'); q=q.assign(p=p); q=q[(q.two_point_attempt!=1)]
q['g']=q.p.map({'WR':'WR','TE':'TE','RB':'RB','FB':'RB','HB':'RB'})
g=q.groupby('g').agg(n=('epa','size'),catch=('complete_pass','mean'),air=('air_yards','mean'),yds=('yards_gained','mean'),yac=('yards_after_catch','mean'),epa=('epa','mean'),first=('first_down','mean'),td=('touchdown','mean'),int_=('interception','mean'))
print('receivers\n',g.round(3).to_string())
z=q[q.yardline_100<=20]; print('red zone share of targets',(z.g.value_counts(normalize=True)*100).round(1).to_dict(),'touchdowns inside the 10',(q[(q.yardline_100<=10)&(q.touchdown==1)&(q.complete_pass==1)].g.value_counts(normalize=True)*100).round(1).to_dict())
print('third down share of targets',(q[q.down==3].g.value_counts(normalize=True)*100).round(1).to_dict())
