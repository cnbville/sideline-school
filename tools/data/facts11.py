"""Tables for the number tools: chance of a new set of downs, red-zone drives, drive results by starting spot, 3rd downs by rushers."""
import pandas as pd, numpy as np, json
B = 'nfl-data/'
C = ['game_id', 'play_id', 'season_type', 'posteam', 'qtr', 'down', 'ydstogo', 'yardline_100', 'half_seconds_remaining', 'game_seconds_remaining', 'score_differential',
     'play_type', 'yards_gained', 'series_success', 'series', 'fixed_drive', 'fixed_drive_result', 'qb_dropback', 'qb_kneel', 'qb_spike', 'two_point_attempt', 'first_down', 'goal_to_go', 'touchdown', 'success']
L = []
for y in (2023, 2024, 2025):
    d = pd.read_pickle(f'{B}pbp_{y}.pkl')
    d['season'] = y
    L.append(d[[c for c in C if c in d.columns] + ['season']])
d = pd.concat(L, ignore_index=True)
p = d[d.down.notna() & d.play_type.isin(['run', 'pass', 'punt', 'field_goal', 'qb_kneel', 'qb_spike', 'no_play'])]
q = p[(p.half_seconds_remaining > 120) & p.play_type.isin(['run', 'pass', 'punt', 'field_goal']) & (p.series_success.notna())]
out = {}


def smooth(x, n, k=1.0):
    """kernel average over neighbours, weighted by the number of plays"""
    x = np.asarray(x, float)
    n = np.asarray(n, float)
    i = np.arange(len(x))
    r = []
    for j in i:
        w = np.exp(-.5 * ((i - j) / k) ** 2) * n
        r.append(np.nansum(np.nan_to_num(x) * w) / max(1e-9, w.sum()))
    return np.array(r)


for dn in (1, 2, 3, 4):
    a = q[(q.down == dn) & ((q.goal_to_go != 1) | (dn > 1))]
    a = a[a.ydstogo.between(1, 20)]
    g = a.groupby('ydstogo').series_success.agg(['mean', 'size']).reindex(range(1, 21))
    s = smooth(g['mean'], g['size'].fillna(0), .8 if dn > 1 else 1.2)
    out[f'set{dn}'] = [round(float(v), 3) for v in s]
    print('new set', dn, g['size'].fillna(0).astype(int).tolist(), out[f'set{dn}'])
# what the play itself does on 2nd and 3rd down
for dn in (2, 3):
    for db, nm in ((1, 'pass'), (0, 'run')):
        a = q[(q.down == dn) & q.play_type.isin(['run', 'pass']) & (q.qb_dropback == db) & (q.qb_kneel != 1) & q.ydstogo.between(1, 15)]
        g = a.groupby('ydstogo').agg(f=('first_down', 'mean'), n=('first_down', 'size')).reindex(range(1, 16))
        out[f'first{dn}{nm}'] = [round(float(v), 3) for v in smooth(g.f, g.n.fillna(0), 1)]
        print(dn, nm, g.n.fillna(0).astype(int).tolist(), out[f'first{dn}{nm}'])
# red zone: first downs from the 1 to the 25, result of the drive
f = d[(d.down == 1) & d.play_type.isin(['run', 'pass']) & (d.half_seconds_remaining > 30) & d.yardline_100.between(1, 25)]
g = f.groupby('yardline_100').fixed_drive_result.agg(td=lambda x: (x == 'Touchdown').mean(), fg=lambda x: (x == 'Field goal').mean(), n='size')
out['rzTD'] = [round(float(v), 3) for v in smooth(g.td, g.n, 1.2)]
out['rzFG'] = [round(float(v), 3) for v in smooth(g.fg, g.n, 1.2)]
print('red', g.n.tolist(), out['rzTD'], out['rzFG'])
# drives by starting spot, normal time
dr = d[d.fixed_drive.notna() & d.posteam.notna() & d.play_type.isin(['run', 'pass'])].sort_values(['game_id', 'play_id']).groupby(['game_id', 'fixed_drive']).first().reset_index()
dr = dr[(dr.half_seconds_remaining > 180) & dr.yardline_100.notna()]
dr['own'] = 100 - dr.yardline_100
R = dr.fixed_drive_result
print(R.value_counts().to_dict())
kind = np.select([R == 'Touchdown', R == 'Field goal', R == 'Punt'], [0, 1, 2], 3)
g = pd.DataFrame({'own': dr.own.astype(int), **{f'k{i}': (kind == i).astype(float) for i in range(4)}}).groupby('own').agg({**{f'k{i}': 'mean' for i in range(4)}, 'own': 'size'})
g = g.rename(columns={'own': 'n'}).reindex(range(1, 100))
for i, nm in enumerate(('td', 'fg', 'punt', 'other')):
    s = smooth(g[f'k{i}'], g.n.fillna(0), 5)
    out['dr_' + nm] = [round(float(s[x - 1]), 3) for x in range(5, 96, 5)]
    print(nm, out['dr_' + nm])
out['dr_n'] = int(len(dr))
print(len(dr))
json.dump(out, open('nfl-data/tools.json', 'w'))
