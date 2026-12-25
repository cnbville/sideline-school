# drive results late in games, for the small "drive by drive" model behind the two-point advice
import pandas as pd, numpy as np, json
L=[]
for y in range(2021,2027):
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d[['game_id','play_id','season','qtr','posteam','home_team','down','yardline_100','game_seconds_remaining','half_seconds_remaining','score_differential','play_type','fixed_drive','fixed_drive_result','result','home_score','away_score','qb_kneel','touchdown']])
d=pd.concat(L,ignore_index=True); d=d[d.posteam.notna()&d.fixed_drive.notna()&d.qtr.le(4)].sort_values(['game_id','play_id'])
s=d[d.down.notna()].groupby(['game_id','fixed_drive']).agg(t0=('game_seconds_remaining','first'),h0=('half_seconds_remaining','first'),t1=('game_seconds_remaining','last'),yl=('yardline_100','first'),diff=('score_differential','first'),team=('posteam','first'),home=('home_team','first'),res=('fixed_drive_result','first'),r=('result','first'),q=('qtr','first')).reset_index()
n=s.groupby('game_id').t0.shift(-1); s['dur']=(s.t0-n.fillna(0)).clip(lower=1); s['w']=np.where(s.r==0,.5,((s.r>0)==(s.team==s.home)).astype(float)); s['nq']=s.groupby('game_id').q.shift(-1)
s.to_pickle('nfl-data/drives.pkl')
h=s[(s.q>=3)&s.yl.between(55,85)].copy()
h['tb']=pd.cut(h.t0,[0,60,120,180,300,480,900,1800]); h['db']=pd.cut(h['diff'],[-99,-17,-9,-4,-1,0,3,8,16,99]); h['R']=h.res.map({'Touchdown':'TD','Field goal':'FG','End of half':'END'}).fillna('NO')
pd.set_option('display.width',220); print(h.groupby(['tb','db'],observed=True).R.value_counts(normalize=True).unstack().fillna(0).round(2).assign(n=h.groupby(['tb','db'],observed=True).size(),dur=h.groupby(['tb','db'],observed=True).dur.median()).to_string())
print(h[h.t0>480].groupby('R').dur.describe(percentiles=[.1,.3,.5,.7,.9]).round(0))
# real win chance just after a score, by the lead of the team that scored (drive start of the other team)
k=h[(h.t0.between(130,900))&h.yl.between(62,82)].copy(); k['lead']=-k['diff']; k['tt']=pd.cut(k.t0,[129,300,480,900]); print((1-k.groupby(['lead','tt'],observed=True).w.mean()).unstack().loc[-12:12].round(2).assign(n=k.groupby('lead').size()).to_string())
k[['t0','yl','diff','w']].to_csv('nfl-data/late.csv',index=False)
