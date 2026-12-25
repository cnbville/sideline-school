import pandas as pd, numpy as np
Y=range(2021,2027); L=[]
for y in Y:
    d=pd.read_pickle(f'nfl-data/pbp_{y}.pkl'); d['season']=y; L.append(d)
d=pd.concat(L,ignore_index=True); d['desc']=d.desc.fillna('')
r=d[d.play_type.isin(['run','pass'])&(d.qb_kneel!=1)&(d.qb_spike!=1)]
# a) team level: rushing efficiency vs play action, 2023-25
F=[]
for y in (2023,2024,2025):
    f=pd.read_pickle(f'nfl-data/ftn_{y}.pkl'); F.append(f[['nflverse_game_id','nflverse_play_id','is_play_action']])
F=pd.concat(F); F.columns=['game_id','play_id','pa']
q=r[r.season.between(2023,2025)].merge(F,on=['game_id','play_id'],how='left')
g=q[(q.season_type=='REG')]
run=g[g.play_type=='run'].groupby(['season','posteam']).epa.mean(); runs=g[(g.play_type=='run')].groupby(['season','posteam']).success.mean(); n=g.groupby(['season','posteam']).rush.mean()
early=g[(g.qb_dropback==1)&(g.down<=2)]
pa=early[early.pa==True].groupby(['season','posteam']).epa.mean(); no=early[early.pa==False].groupby(['season','posteam']).epa.mean()
t=pd.DataFrame({'run':run,'runs':runs,'rate':n,'pa':pa,'no':no}).dropna(); t['gain']=t.pa-t.no
print('team seasons',len(t)); print(t[['run','runs','rate','pa','no','gain']].corr().round(2)[['pa','gain']])
top=t[t.run>=t.run.quantile(.67)]; bot=t[t.run<=t.run.quantile(.33)]; print('PA gain best runners',top.gain.mean().round(3),'worst runners',bot.gain.mean().round(3), 'pa epa',top.pa.mean().round(3),bot.pa.mean().round(3))
# b) stickiness: first half of season to second half
reg=r[(r.season_type=='REG')&(r.season<2026)].copy(); reg['h']=np.where(reg.week<=9,1,2)
def split(f): a=reg.groupby(['season','posteam','h']).apply(f,include_groups=False).unstack(); return a[1].corr(a[2])
print('offense epa stick',round(split(lambda x:x.epa.mean()),2),'pass epa',round(split(lambda x:x[x.qb_dropback==1].epa.mean()),2),'run epa',round(split(lambda x:x[x.play_type=='run'].epa.mean()),2),'success',round(split(lambda x:x.success.mean()),2))
reg['to']=((reg.interception==1)|(reg.fumble_lost==1)).astype(int); give=reg.groupby(['season','posteam','h']).to.sum(); take=reg.groupby(['season','defteam','h']).to.sum(); take.index.names=['season','posteam','h']; m=(take-give).unstack(); print('turnover margin stick',round(m[1].corr(m[2]),2))
de=reg.groupby(['season','defteam','h']).epa.mean().unstack(); print('defense epa stick',round(de[1].corr(de[2]),2))
# c) one score games
gm=d[d.season_type=='REG'].groupby(['season','game_id']).agg(h=('home_team','first'),a=('away_team','first'),r=('result','first')).reset_index(); gm=gm[gm.season<2026]
rows=[]
for _,x in gm.iterrows():
    rows+= [(x.season,x.h,x.r),(x.season,x.a,-x.r)]
w=pd.DataFrame(rows,columns=['s','t','m']); w['one']=w.m.abs()<=8; w['win']=(w.m>0)+.5*(w.m==0)
o=w[w.one].groupby(['s','t']).win.mean().unstack(0); al=w.groupby(['s','t']).win.mean().unstack(0); c=[];ca=[]
for s in range(2021,2025):
    c.append(o[s].corr(o[s+1])); ca.append(al[s].corr(al[s+1]))
print('one-score win% year to year',np.round(c,2),np.mean(c).round(2),'all games',np.round(ca,2),np.mean(ca).round(2))
hi=o.stack(); 
nx=[(o[s][t],o[s+1][t]) for s in range(2021,2025) for t in o.index if o[s][t]>=.75]; print('teams .750+ in one score games next year',len(nx),np.mean([b for a,b in nx]).round(3))
# d) fumbles
fu=reg[reg.desc.str.contains('FUMBLES')]; print('fumbles',len(fu),'lost',fu.fumble_lost.mean().round(3))
