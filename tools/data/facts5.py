import pandas as pd, numpy as np
pd.set_option('display.width',240); pd.set_option('display.max_columns',40); pd.set_option('display.max_rows',300); pd.set_option('display.float_format',lambda x:f'{x:.3f}')
D='nfl-data/'
P=pd.concat([pd.read_pickle(f'{D}pbp_{y}.pkl') for y in range(2021,2027)],ignore_index=True)
A=P[P.season.between(2023,2025)]
# drives
g=A[A.fixed_drive_result.notna()].groupby(['season','game_id','fixed_drive']); dr=g.agg(res=('fixed_drive_result','first'),pos=('posteam','first')).reset_index()
print('drive results'); print(dr.res.value_counts(normalize=True))
print('drives per team game', len(dr)/A.game_id.nunique()/2)
f=A[(A.play_type.isin(['pass','run','punt','field_goal','no_play','qb_kneel','qb_spike']))&A.down.notna()].groupby(['season','game_id','fixed_drive']).first().reset_index()
f['pts']=f.fixed_drive_result.map({'Touchdown':6.95,'Field goal':3,'Safety':-2,'Opp touchdown':-6.95}).fillna(0)
f['z']=pd.cut(f.yardline_100,[0,20,40,50,60,70,75,80,90,99]); print(f.groupby('z',observed=True).agg(pts=('pts','mean'),n=('pts','size'),td=('fixed_drive_result',lambda x:(x=='Touchdown').mean()),fg=('fixed_drive_result',lambda x:(x=='Field goal').mean())))
print('pts/drive',f.pts.mean())
# red zone
rz=A[(A.yardline_100<=20)&A.down.notna()].groupby(['game_id','fixed_drive']).fixed_drive_result.first(); print('red zone trips TD%',(rz=='Touchdown').mean(),'FG',(rz=='Field goal').mean(),len(rz)/A.game_id.nunique()/2)
gl=A[(A.down==1)&(A.yardline_100<=5)].groupby(['game_id','fixed_drive']).fixed_drive_result.first(); print('1st&goal inside 5 TD%',(gl=='Touchdown').mean())
# kick returns
for y in (2023,2024,2025,2026):
    k=P[(P.season==y)&(P.kickoff_attempt==1)&(P.own_kickoff_recovery!=1)]
    nx=P[(P.season==y)].sort_values(['game_id','play_id']); 
    print(y,'touchback',k.touchback.mean())
P=P.sort_values(['game_id','play_id'])
n=P[P.down.notna()].copy()
# field position after kickoffs 2025-26
q=P[P.season>=2025].copy(); q['nxt']=np.where(True,q.groupby('game_id').yardline_100.shift(-1),0); q['nd']=q.groupby('game_id').down.shift(-1); k=q[(q.kickoff_attempt==1)&(q.nd==1)]; print('avg start after KO 25-26',100-k.nxt.mean(),'returned only',100-k[k.touchback!=1].nxt.mean())
on=P[(P.season>=2021)&(P.kickoff_attempt==1)&P.desc.str.contains('onside',case=False,na=False)]; print('onside',on.groupby('season').own_kickoff_recovery.agg(['sum','size']))
# punts
pu=P[(P.season>=2023)&(P.punt_attempt==1)].copy(); pu['ny']=P.groupby('game_id').yardline_100.shift(-1); pu['np']=P.groupby('game_id').posteam.shift(-1); ok=pu[(pu.np!=pu.posteam)&pu.ny.notna()]; ok=ok.assign(net=ok.yardline_100-(100-ok.ny)); ok=ok[ok.net.between(-30,80)]
ok['z']=pd.cut(ok.yardline_100,[30,40,45,50,55,60,65,70,80,90,99]); print(ok.groupby('z',observed=True).agg(net=('net','mean'),n=('net','size'),opp=('ny',lambda x:100-x.mean()),in10=('ny',lambda x:(x>=90).mean())))
print('punt gross',pu.kick_distance.mean())
# penalties
pe=A[A.penalty==1]; print(pe.penalty_type.value_counts().head(28)/A.game_id.nunique()); print('per game',len(pe)/A.game_id.nunique()); print(pe.groupby('penalty_type').penalty_yards.mean().loc[lambda x:x.index.isin(['Defensive Pass Interference','Offensive Holding','False Start'])])
# pace
s=P[(P.season>=2023)&P.play_type.isin(['pass','run'])&P.down.notna()].copy(); s['nx']=s.groupby(['game_id','fixed_drive']).game_seconds_remaining.shift(-1); s['dt']=s.game_seconds_remaining-s.nx
s['stop']=(s.incomplete_pass==1)|(s.out_of_bounds==1)
ne=s[(s.wp.between(.2,.8))&(s.half_seconds_remaining>300)&s.dt.between(1,60)]
print('sec/play neutral run or complete in bounds',ne[~ne.stop].dt.mean(),'incomplete',ne[ne.incomplete_pass==1].dt.mean(),'oob',ne[ne.out_of_bounds==1].dt.mean(),'nohuddle',ne[(ne.no_huddle==1)&~ne.stop].dt.mean())
hu=s[(s.half_seconds_remaining<=120)&(s.score_differential<=0)&s.dt.between(1,60)&(s.posteam_timeouts_remaining==0)]; print('hurry no TO inbounds',hu[~hu.stop].dt.median(),len(hu),'stopped',hu[hu.stop].dt.median())
sl=s[(s.qtr==4)&(s.half_seconds_remaining.between(121,300))&(s.score_differential.between(1,8))&s.dt.between(1,60)]; print('4-min offence',sl[~sl.stop].dt.mean())
# turnover value, margins
gm=A.groupby('game_id').agg(h=('home_score','first'),a=('away_score','first')); m=(gm.h-gm.a).abs(); print('margins',m.value_counts(normalize=True).head(12).to_dict(),'total',(gm.h+gm.a).mean(),'one score',(m<=8).mean(),'ot',A[A.qtr==5].game_id.nunique()/len(gm))
to=A[(A.interception==1)|(A.fumble_lost==1)].groupby(['game_id','posteam']).size().unstack(fill_value=0) if False else A[(A.interception==1)|(A.fumble_lost==1)].groupby(['game_id','posteam']).size().rename('to').reset_index()
R=[]; 
for gid,x in A.groupby('game_id').agg(ht=('home_team','first'),at=('away_team','first'),h=('home_score','first'),a=('away_score','first')).iterrows():
    R.append((gid,x.ht,x.at,x.h-x.a))
R=pd.DataFrame(R,columns=['game_id','ht','at','mg']); t=to.set_index(['game_id','posteam']).to; R['tm']=[t.get((g,a),0)-t.get((g,h),0) for g,h,a in zip(R.game_id,R.ht,R.at)]
z=R[R.tm!=0]; print('win% of team with fewer turnovers',((np.sign(z.mg)==np.sign(z.tm))).mean(),'by +2',((np.sign(z.mg)==np.sign(z.tm)))[z.tm.abs()>=2].mean(),'home win',(R.mg>0).mean())
