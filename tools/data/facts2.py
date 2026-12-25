import pandas as pd, numpy as np
pd.set_option('display.width',220); pd.set_option('display.max_columns',30); pd.set_option('display.max_rows',200)
D='nfl-data/'
P=pd.concat([pd.read_pickle(f'{D}pbp_{y}.pkl') for y in (2023,2024,2025)],ignore_index=True)
T=pd.concat([pd.read_pickle(f'{D}part_{y}.pkl') for y in (2023,2024,2025)],ignore_index=True).rename(columns={'nflverse_game_id':'game_id'})
F=pd.concat([pd.read_pickle(f'{D}ftn_{y}.pkl') for y in (2023,2024,2025)],ignore_index=True).rename(columns={'nflverse_game_id':'game_id','nflverse_play_id':'play_id'}).drop(columns=['season','week'])
M=P.merge(T,on=['game_id','play_id'],how='left').merge(F,on=['game_id','play_id'],how='left')
S=M[M.play_type.isin(['pass','run'])&(M.qb_kneel!=1)&(M.qb_spike!=1)&(M.two_point_attempt!=1)&M.down.notna()].copy()
for c in ['is_no_huddle','is_motion','is_play_action','is_screen_pass','is_rpo','is_trick_play','is_qb_sneak','is_qb_out_of_pocket','was_pressure']:
    S[c]=S[c].astype(str).str.upper().eq('TRUE')
S.to_pickle(D+'S.pkl')
print(len(S)); print(S.defense_coverage_type.value_counts(dropna=False).head(20)); print(S.defense_man_zone_type.value_counts(dropna=False))
print(S.route.value_counts(dropna=False).head(30)); print(S.offense_formation.value_counts(dropna=False).head(15)); print(S.n_blitzers.value_counts(dropna=False).head(10)); print(S.number_of_pass_rushers.value_counts(dropna=False).head(10))
def off(p):
    if not isinstance(p,str): return None
    d={}
    for x in p.split(','):
        n,k=x.strip().split(' ')[:2]; d[k]=int(n)
    rb=d.get('RB',0)+d.get('FB',0)+d.get('HB',0); te=d.get('TE',0); return f'{rb}{te}'
def deb(p):
    if not isinstance(p,str): return None
    n=0
    for x in p.split(','):
        a,k=x.strip().split(' ')[:2]
        if k in('CB','DB','FS','SS','S'): n+=int(a)
    return n
S['pers']=S.offense_personnel.map(off); S['ndb']=S.defense_personnel.map(deb); S.to_pickle(D+'S.pkl')
print(S.pers.value_counts(normalize=True).head(12)); print(S.ndb.value_counts(normalize=True).head(8))
