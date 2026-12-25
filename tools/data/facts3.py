import pandas as pd, numpy as np
pd.set_option('display.width',240); pd.set_option('display.max_columns',40); pd.set_option('display.max_rows',300); pd.set_option('display.float_format',lambda x:f'{x:.3f}')
S=pd.read_pickle('nfl-data/S.pkl')
S['cov']=S.defense_coverage_type.replace({'COVER_1':'C1','COVER_2':'C2','COVER_3':'C3','COVER_4':'C4','COVER_6':'C6','COVER_9':'C9','COVER_0':'C0','2_MAN':'2M'})
S['db']=S.qb_dropback==1
d=S[S.db&S['cov'].notna()].copy()
d['att']=(d.sack!=1)&(d.qb_scramble!=1); d['blz']=d.number_of_pass_rushers>=5
print('== coverage by down/dist')
def dd(r):
    return None
def buck(x):
    dn,y=x.down,x.ydstogo
    return np.select([dn==1,(dn==2)&(y<=3),(dn==2)&(y<=7),(dn==2),(dn>=3)&(y<=2),(dn>=3)&(y<=6),(dn>=3)&(y<=10),(dn>=3)],['1st','2&1-3','2&4-7','2&8+','3&1-2','3&3-6','3&7-10','3&11+'],'x')
d['b']=buck(d); S['b']=buck(S)
print(pd.crosstab(d.b,d['cov'],normalize='index')[['C0','C1','2M','C2','C3','C4','C6','C9','COMBO']])
rz=np.select([d.yardline_100<=5,d.yardline_100<=10,d.yardline_100<=20],['0-5','6-10','11-20'],'field')
print(pd.crosstab(rz,d['cov'],normalize='index')[['C0','C1','2M','C2','C3','C4','C6','C9','COMBO']])
print('blitz(5+ rush) rate by b'); print(d.groupby('b').blz.mean())
print('== outcomes by coverage')
g=d.groupby('cov'); a=d[d.att].groupby('cov')
print(pd.DataFrame({'n':g.size(),'epa':g.epa.mean(),'comp':a.complete_pass.mean(),'ypa':a.yards_gained.mean(),'int':a.interception.mean(),'sack':g.sack.mean(),'scr':g.qb_scramble.mean(),'air':a.air_yards.mean(),'press':g.was_pressure.mean(),'ttt':g.time_to_throw.mean(),'x20':a.yards_gained.apply(lambda x:(x>=20).mean())}))
print('== rushers'); d['nr']=d.number_of_pass_rushers.clip(3,7); g=d.groupby('nr'); a=d[d.att].groupby('nr')
print(pd.DataFrame({'n':g.size(),'epa':g.epa.mean(),'comp':a.complete_pass.mean(),'ypa':a.yards_gained.mean(),'int':a.interception.mean(),'sack':g.sack.mean(),'press':g.was_pressure.mean(),'ttt':g.time_to_throw.mean(),'air':a.air_yards.mean()}))
print('== pa / screen / rpo / motion')
for c in ['is_play_action','is_screen_pass','is_rpo','is_motion','is_no_huddle']:
    print(c, S[S.db].groupby(c).agg(n=('epa','size'),epa=('epa','mean'),ypp=('yards_gained','mean'),sack=('sack','mean')).to_string())
print('PA by down<=2 only', S[S.db&(S.down<=2)].groupby('is_play_action').agg(n=('epa','size'),epa=('epa','mean'),ypp=('yards_gained','mean'),sack=('sack','mean'),succ=('epa',lambda x:(x>0).mean())).to_string())
print('motion runs', S[~S.db].groupby('is_motion').agg(n=('epa','size'),epa=('epa','mean'),ypp=('yards_gained','mean')).to_string())
print('== routes overall (targets)')
t=d[d.att&d.route.notna()]
print(t.groupby('route').agg(n=('epa','size'),epa=('epa','mean'),comp=('complete_pass','mean'),ypa=('yards_gained','mean'),air=('air_yards','mean'),yac=('yards_after_catch','mean'),intr=('interception','mean'),succ=('epa',lambda x:(x>0).mean()),ttt=('time_to_throw','mean')).sort_values('n',ascending=False))
print('== route x coverage EPA'); print(t.pivot_table(index='route',columns='cov',values='epa',aggfunc='mean')[['C0','C1','2M','C2','C3','C4','C6']]); print(t.pivot_table(index='route',columns='cov',values='epa',aggfunc='size')[['C0','C1','2M','C2','C3','C4','C6']])
print('== route x coverage target share'); print(pd.crosstab(t.route,t['cov'],normalize='columns')[['C0','C1','2M','C2','C3','C4','C6']])
