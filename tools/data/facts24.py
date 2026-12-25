# Numbers by position, fourth part: how far down the field each one tackles, tired rushers, interceptions in man and zone, where tight ends catch
import pandas as pd, numpy as np
D='nfl-data/'; Y=(2023,2024,2025,2026)
use='game_id play_id season season_type posteam fixed_drive play_type rush pass qb_dropback qb_scramble yards_gained solo_tackle_1_player_id assist_tackle_1_player_id tackle_with_assist_1_player_id receiver_player_id pass_location complete_pass interception sack epa success two_point_attempt air_yards qb_kneel'.split()
P=pd.concat([pd.read_csv(f'{D}pbp_{y}.csv.gz',usecols=use,low_memory=False) for y in Y]); P=P[(P.season_type=='REG')&(P.two_point_attempt!=1)]
R=pd.concat([pd.read_csv(D+f'pos/roster_{y}.csv',low_memory=False).assign(y=y) for y in Y]).drop_duplicates(['y','gsis_id']).set_index(['y','gsis_id']).depth_chart_position
G={'DT':'inside line','NT':'inside line','DE':'edge','OLB':'edge','ILB':'linebacker','MLB':'linebacker','CB':'corner','FS':'safety','SS':'safety'}
def pos(q,c): return R.reindex(pd.MultiIndex.from_arrays([q.season,q[c]])).map(G).values
r=P[(P.rush==1)&(P.qb_kneel!=1)&P.solo_tackle_1_player_id.notna()]; r=r.assign(g=pos(r,'solo_tackle_1_player_id'))
print('runs: yards when this man makes the tackle alone\n',r.groupby('g').yards_gained.agg(['size','mean','median']).round(2).to_string()); print('share',(r.g.value_counts(normalize=True)*100).round(1).to_dict())
c=P[(P.complete_pass==1)&P.solo_tackle_1_player_id.notna()]; c=c.assign(g=pos(c,'solo_tackle_1_player_id')); print('catches: share of tackles',(c.g.value_counts(normalize=True)*100).round(1).to_dict(),'yards',c.groupby('g').yards_gained.mean().round(1).to_dict())
A=pd.concat([pd.read_csv(f'{D}part_{y}.csv',usecols=['nflverse_game_id','play_id','was_pressure','number_of_pass_rushers','defense_man_zone_type'],low_memory=False) for y in (2023,2024,2025)])
P=P.reset_index(drop=True); P['n']=P.sort_values(['game_id','play_id']).groupby(['game_id','fixed_drive']).cumcount()+1
z=P[P.qb_dropback==1].merge(A,left_on=['game_id','play_id'],right_on=['nflverse_game_id','play_id'],suffixes=('','_a')); f=z[z.number_of_pass_rushers==4].copy(); f['p']=f.was_pressure.astype(str).str.upper().isin(['TRUE','1','1.0']); f['k']=pd.cut(f.n,[0,3,6,9,12,40],labels=['1-3','4-6','7-9','10-12','13+'])
print('four rushers: pressure and sacks by play number of the drive\n',f.groupby('k',observed=True).agg(n=('p','size'),pressure=('p','mean'),sack=('sack','mean'),epa=('epa','mean')).round(3).to_string())
t=z[(z['pass']==1)&(z.sack!=1)&(z.qb_scramble!=1)]; print('interceptions man and zone',t.groupby('defense_man_zone_type').interception.agg(['size','mean']).round(4).to_dict('index'),'complete',t.groupby('defense_man_zone_type').complete_pass.mean().round(3).to_dict())
W={'WR':'WR','TE':'TE','RB':'RB','FB':'RB'}; q=P[P.receiver_player_id.notna()]; q=q.assign(g=R.reindex(pd.MultiIndex.from_arrays([q.season,q.receiver_player_id])).map(W).values); print('where they are thrown to',(q.groupby('g').pass_location.value_counts(normalize=True)*100).round(0).unstack().to_dict('index'))
q['z']=pd.cut(q.air_yards,[-99,0,9,19,99],labels=['behind the line','1-9','10-19','20+']); print((q.groupby('g').z.value_counts(normalize=True)*100).round(0).unstack().to_dict('index'))
