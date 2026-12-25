import pandas as pd, numpy as np
D='nfl-data/'
P=pd.concat([pd.read_pickle(f'{D}pbp_{y}.pkl') for y in range(2021,2027)],ignore_index=True)
P['reg']=P.season_type=='REG'
A=P[P.season.between(2023,2025)]
sc=A[(A['pass']==1)|(A['rush']==1)]
sc=sc[sc.play_type.isin(['pass','run'])&(sc.qb_kneel!=1)&(sc.qb_spike!=1)]
print('scrimmage plays',len(sc),'games',A.game_id.nunique(),'per game',len(sc)/A.game_id.nunique())
print('ypp',sc.yards_gained.mean(),'pass rate(dropback)',(sc.qb_dropback==1).mean())
db=sc[sc.qb_dropback==1]; att=db[(db.sack!=1)&(db.qb_scramble!=1)]
print('comp%',att.complete_pass.mean(),'ypa',att.yards_gained.mean(),'int%',att.interception.mean(),'sack%',db.sack.mean(),'scr%',db.qb_scramble.mean(),'air',att.air_yards.mean())
ru=sc[(sc.qb_dropback!=1)]
print('ypc',ru.yards_gained.mean(),'median',ru.yards_gained.median(),'fum lost%',ru.fumble_lost.mean(),'explosive10+',(ru.yards_gained>=10).mean(),'neg',(ru.yards_gained<=0).mean())
print('epa pass',db.epa.mean(),'epa rush',ru.epa.mean(),'succ pass',(db.epa>0).mean(),'succ rush',(ru.epa>0).mean())
print('explosive pass 20+',(att.yards_gained>=20).mean())
th=sc[sc.down==3]; 
for a,b in [(1,1),(2,2),(3,3),(4,4),(5,5),(6,6),(7,7),(8,8),(9,9),(10,10),(11,15),(16,40)]:
    q=th[th.ydstogo.between(a,b)]; print('3rd&',a,b,len(q),'conv',round((q.first_down==1).mean(),3),'passrate',round((q.qb_dropback==1).mean(),3))
print('3rd all',(th.first_down==1).mean())
fo=sc[sc.down==4]
for a,b in [(1,1),(2,2),(3,3),(4,4),(5,5),(6,7),(8,10),(11,40)]:
    q=fo[fo.ydstogo.between(a,b)]; print('4th&',a,b,len(q),'conv',round(((q.first_down==1)|(q.touchdown==1)).mean(),3))
for y in range(2021,2027):
    q=P[(P.season==y)&(P.two_point_attempt==1)]; x=P[(P.season==y)&(P.extra_point_attempt==1)]; f=P[(P.season==y)&(P.field_goal_attempt==1)]; k=P[(P.season==y)&(P.kickoff_attempt==1)]; f4=P[(P.season==y)&(P.down==4)&P.play_type.isin(['pass','run'])&(P.qb_kneel!=1)]
    print(y,'2pt',len(q),round((q.two_point_conv_result=='success').mean(),3),'XP',round((x.extra_point_result=='good').mean(),4),'FG',round((f.field_goal_result=='made').mean(),3),'KO',len(k),'tb',round(k.touchback.mean(),3),'4th go',len(f4),round(((f4.first_down==1)).mean(),3),'games',P[P.season==y].game_id.nunique())
f=A[(A.field_goal_attempt==1)]
for a,b in [(18,29),(30,34),(35,39),(40,44),(45,49),(50,54),(55,59),(60,70)]:
    q=f[f.kick_distance.between(a,b)]; print('FG',a,b,len(q),round((q.field_goal_result=='made').mean(),3))
