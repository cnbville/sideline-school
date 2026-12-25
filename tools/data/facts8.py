import pandas as pd, numpy as np
L=[]
for y in range(2021,2027):
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d)
d=pd.concat(L,ignore_index=True); d['desc']=d.desc.fillna('')
t=d[(d.two_point_attempt==1)&d.two_point_conv_result.notna()].copy(); t['k']=np.where(t.qb_dropback==1,'dropback','designed run'); print(t.groupby('k').two_point_conv_result.agg(['size',lambda x:(x=='success').mean()]).round(3)); print(t.groupby(['season','k']).two_point_conv_result.agg(['size',lambda x:(x=='success').mean()]).round(2).unstack())
P=pd.concat([pd.read_pickle(f'nfl-data/part_{y}.pkl') for y in (2023,2024,2025)]); P=P.rename(columns={'nflverse_game_id':'game_id'})
q=d[d.season.between(2023,2025)].merge(P,on=['game_id','play_id'],how='inner'); q=q[(q.qb_dropback==1)&(q.qb_spike!=1)]
q['cov']=q.defense_coverage_type.fillna('').str.replace('COVER_','C').str.replace('2_MAN','2M'); q['ru']=q.number_of_pass_rushers
a=q[(q.down==3)&q.ydstogo.between(7,10)]; g=a[a['cov'].isin(['C0','C1','C2','C3','C4','C6','2M'])]
print('3rd & 7-10 by coverage'); print(g.groupby('cov').agg(n=('epa','size'),conv=('third_down_converted','mean'),epa=('epa','mean'),ex=('yards_gained',lambda x:(x>=20).mean()),sack=('sack','mean'),it=('interception','mean')).round(3))
print('3rd & 7-10 by rushers'); print(a[a.ru.between(3,7)].groupby('ru').agg(n=('epa','size'),conv=('third_down_converted','mean'),epa=('epa','mean'),ex=('yards_gained',lambda x:(x>=20).mean()),sack=('sack','mean'),pr=('was_pressure','mean')).round(3))
a=q[(q.down==3)&q.ydstogo.between(3,6)]; g=a[a['cov'].isin(['C0','C1','C2','C3','C4','C6','2M'])]; print('3rd & 3-6 by coverage'); print(g.groupby('cov').agg(n=('epa','size'),conv=('third_down_converted','mean'),epa=('epa','mean'),ex=('yards_gained',lambda x:(x>=20).mean())).round(3)); print(a[a.ru.between(3,7)].groupby('ru').agg(n=('epa','size'),conv=('third_down_converted','mean'),epa=('epa','mean')).round(3))
a=q[(q.down==3)&q.ydstogo.between(11,30)]; print('3rd & 11+ by rushers'); print(a[a.ru.between(3,7)].groupby('ru').agg(n=('epa','size'),conv=('third_down_converted','mean'),epa=('epa','mean')).round(3))
a=q[(q.yardline_100<=10)&(q.down<=3)]; g=a[a['cov'].isin(['C0','C1','C2','C3','C4','C6','2M'])]; print('inside 10 by coverage'); print(g.groupby('cov').agg(n=('epa','size'),td=('touchdown','mean'),epa=('epa','mean'),it=('interception','mean')).round(3)); print(a[a.ru.between(3,7)].groupby('ru').agg(n=('epa','size'),td=('touchdown','mean'),epa=('epa','mean')).round(3))
e=q[(q.down<=2)&q.yardline_100.between(20,80)]; g=e[e['cov'].isin(['C0','C1','C2','C3','C4','C6','2M'])]; print('early downs open field by coverage'); print(g.groupby('cov').agg(n=('epa','size'),succ=('success','mean'),epa=('epa','mean'),ex=('yards_gained',lambda x:(x>=20).mean())).round(3))
# man vs zone by offense formation: bunch/empty
print('man share by down'); q['man']=q.defense_man_zone_type.eq('MAN_COVERAGE'); print(q[q.defense_man_zone_type.notna()].groupby('down').man.mean().round(3).to_dict()); print('empty',q[q.offense_formation=='EMPTY'].agg({'epa':'mean','was_pressure':'mean','sack':'mean','time_to_throw':'mean'}).round(3).to_dict(),'gun',q[q.offense_formation=='SHOTGUN'].agg({'epa':'mean','was_pressure':'mean','sack':'mean','time_to_throw':'mean'}).round(3).to_dict())
# two high vs one high runs
z=d[d.season.between(2023,2025)].merge(P,on=['game_id','play_id'],how='inner'); z=z[(z.play_type=='run')&(z.qb_scramble!=1)&(z.qb_kneel!=1)&(z.down<=2)&z.yardline_100.between(20,80)]; z['cov']=z.defense_coverage_type.fillna(''); z['hi']=np.where(z['cov'].isin(['COVER_1','COVER_3']),'one high',np.where(z['cov'].isin(['COVER_2','COVER_4','COVER_6','2_MAN']),'two high','other')); print(z.groupby('hi').agg(n=('epa','size'),y=('yards_gained','mean'),succ=('success','mean')).round(3)); print('box by shell coverage known pass plays'); 
b=q[q.down<=2].copy(); b['hi']=np.where(b['cov'].isin(['C1','C3']),'one high',np.where(b['cov'].isin(['C2','C4','C6','2M']),'two high','other')); print(b.groupby('hi').defenders_in_box.mean().round(2).to_dict())
