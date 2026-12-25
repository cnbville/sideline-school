import pandas as pd, numpy as np
L=[]
C='game_id play_id season season_type week posteam defteam home_team away_team qtr down ydstogo yardline_100 half_seconds_remaining game_seconds_remaining posteam_timeouts_remaining defteam_timeouts_remaining score_differential play_type yards_gained air_yards complete_pass incomplete_pass interception fumble_lost sack qb_scramble qb_kneel qb_spike qb_dropback pass rush touchdown epa success fixed_drive fixed_drive_result home_score away_score result two_point_attempt punt_attempt punt_blocked field_goal_attempt field_goal_result kickoff_attempt shotgun timeout timeout_team extra_point_attempt extra_point_result drive'.split()
for y in range(2021,2027):
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d[[c for c in C if c in d.columns]])
d=pd.concat(L,ignore_index=True)
# lead at the start of Q4
q=d[(d.qtr==4)&d.posteam.notna()&d.score_differential.notna()].sort_values(['game_id','play_id']).groupby('game_id').first(); 
q['lead']=np.where(q.posteam==q.home_team,q.score_differential,-q.score_differential); q['w']=np.where(q.lead>0,q.result>0,q.result<0).astype(float); q.loc[q.result==0,'w']=.5; z=q[q.lead!=0].copy(); z['a']=z.lead.abs(); z['b']=pd.cut(z.a,[0,3,7,10,14,21,99]); print('lead at start of Q4 -> win'); print(z.groupby('b',observed=True).w.agg(['size','mean']).round(3))
p=d[(d.down.notna())&((d.qb_dropback==1)|((d['play_type']=='run')))&(d.qb_kneel!=1)&(d.qb_spike!=1)&(d.two_point_attempt!=1)].copy(); p['db']=p.qb_dropback==1
# team season correlations
g=d.groupby('game_id').agg(season=('season','first'),h=('home_team','first'),a=('away_team','first'),r=('result','first'),st=('season_type','first')); g=g[(g.st=='REG')&g.r.notna()]
W=pd.concat([pd.DataFrame({'season':g.season,'t':g.h,'w':np.where(g.r>0,1,np.where(g.r==0,.5,0))}),pd.DataFrame({'season':g.season,'t':g.a,'w':np.where(g.r<0,1,np.where(g.r==0,.5,0))})]).groupby(['season','t']).w.mean()
reg=p[p.season_type=='REG']
T=pd.DataFrame({'w':W}); 
for n,m in (('pass_off',reg[reg.db]),('run_off',reg[~reg.db])): T[n]=m.groupby(['season','posteam']).epa.mean()
for n,m in (('pass_def',reg[reg.db]),('run_def',reg[~reg.db])): T[n]=m.groupby(['season','defteam']).epa.mean()
T['runshare_1h']=reg[reg.qtr<=2].groupby(['season','posteam']).db.mean().rsub(1); T['runs']=reg[~reg.db].groupby(['season','posteam']).size(); print('team seasons',len(T)); print(T.corr().w.round(2).to_dict())
print('Q4 run share leading 8+ / trailing 8+',1-p[(p.qtr==4)&(p.score_differential>=8)].db.mean(),1-p[(p.qtr==4)&(p.score_differential<=-8)].db.mean())
# per game comparisons
def cmp(name,fn):
    x=fn; x=x.reset_index(); x.columns=['game_id','t','v']; m=g.reset_index()[['game_id','h','a','r']]; m=m.merge(x.rename(columns={'t':'h','v':'vh'}),on=['game_id','h']).merge(x.rename(columns={'t':'a','v':'va'}),on=['game_id','a']); m=m[(m.vh!=m.va)&(m.r!=0)]; win=((m.vh>m.va)==(m.r>0)).mean(); print(f'{name}: more/better wins {win:.3f} (n={len(m)})')
R=reg; k=['game_id','posteam']
cmp('run plays',R[~R.db].groupby(k).size()); cmp('run plays first half',R[(~R.db)&(R.qtr<=2)].groupby(k).size()); cmp('rush yards',R[~R.db].groupby(k).yards_gained.sum()); cmp('pass yards',R[R.db].groupby(k).yards_gained.sum()); cmp('yards per dropback',R[R.db].groupby(k).yards_gained.mean()); cmp('yards per run',R[~R.db].groupby(k).yards_gained.mean()); cmp('success rate',R.groupby(k).success.mean()); cmp('total yards',R.groupby(k).yards_gained.sum())
ex=((R.db&(R.yards_gained>=16))|(~R.db&(R.yards_gained>=12))).astype(int); cmp('explosive plays',ex.groupby([R.game_id,R.posteam]).sum()); cmp('first downs/3rd down pct',R[R.down==3].groupby(k).success.mean()); cmp('sacks taken fewer',-R[R.db].groupby(k).sack.sum())
n=R[~R.db].groupby(k).size().reset_index(name='n').merge(g.reset_index()[['game_id','h','r']],on='game_id'); n['w']=np.where(n.posteam==n.h,n.r>0,n.r<0); print('30+ runs win',n[n.n>=30].w.mean().round(3),len(n[n.n>=30]),'under 20',n[n.n<20].w.mean().round(3))
# tendencies: 2nd & 10 after incompletion vs after run for 0
s=p.sort_values(['game_id','play_id']).copy(); s['pd']=s.groupby(['game_id','fixed_drive']).db.shift(1); s['pi']=s.groupby(['game_id','fixed_drive']).incomplete_pass.shift(1); s['py']=s.groupby(['game_id','fixed_drive']).yards_gained.shift(1); s['pdn']=s.groupby(['game_id','fixed_drive']).down.shift(1)
x=s[(s.down==2)&(s.pdn==1)&s.ydstogo.between(9,11)&(s.score_differential.abs()<=10)&(s.half_seconds_remaining>120)]; print('2nd&9-11 run share after incompletion',1-x[x.pi==1].db.mean(),len(x[x.pi==1]),'after run for -1..1',1-x[(x.pd==False)&x.py.between(-1,1)].db.mean(),len(x[(x.pd==False)&x.py.between(-1,1)]))
for yy in range(2021,2027):
    xx=x[x.season==yy]; print(yy,round(1-xx[xx.pi==1].db.mean(),3),round(1-xx[(xx.pd==False)&xx.py.between(-1,1)].db.mean(),3),end=' | ')
print()
# first play after takeaway: deep share
f=s.copy(); f['first']=f.groupby(['game_id','fixed_drive']).cumcount()==0; dr=d.groupby(['game_id','fixed_drive']).agg(res=('fixed_drive_result','first')).reset_index(); dr['prev']=dr.groupby('game_id').res.shift(1); f=f.merge(dr[['game_id','fixed_drive','prev']],on=['game_id','fixed_drive']); f1=f[(f['first'])&(f.down==1)&(f.yardline_100.between(20,75))]; to=f1[f1.prev=='Turnover']; ot=f1[f1.prev!='Turnover']; print('first play after takeaway: pass share',to.db.mean().round(3),'deep share (20+ air)',(to.air_yards>=20).mean().round(3),len(to),'| other drives',ot.db.mean().round(3),(ot.air_yards>=20).mean().round(3))
# points by quarter
last=d[d.home_score.notna()]
# timeouts left at end of first half
h=d[(d.qtr==2)&d.posteam_timeouts_remaining.notna()&d.posteam.notna()].sort_values(['game_id','play_id']).groupby('game_id').last(); a=pd.concat([h.posteam_timeouts_remaining,h.defteam_timeouts_remaining]); print('timeouts left at half',a.value_counts(normalize=True).round(3).to_dict())
print('punts blocked',d[d.punt_attempt==1].punt_blocked.mean().round(4),'FG blocked',(d[d.field_goal_attempt==1].field_goal_result=='blocked').mean().round(4),'XP blocked',(d[d.extra_point_attempt==1].extra_point_result=='blocked').mean().round(4))
# red zone run share
# shotgun tendencies on downs
u=p[(p.score_differential.abs()<=10)&(p.half_seconds_remaining>120)]; print(u.assign(db=u.db.astype(float)).groupby(['down','shotgun']).db.agg(['size','mean']).round(3).unstack())
