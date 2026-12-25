import pandas as pd, json
A = [pd.read_pickle(f'nfl-data/pbp_{y}.pkl') for y in (2024, 2025, 2026)]
d = pd.concat(A)
r = d[(d.down == 4) & d.play_type.isin(['pass', 'run', 'punt', 'field_goal'])].copy()
r['go'] = r.play_type.isin(['pass', 'run']).astype(int); r['fg'] = (r.play_type == 'field_goal').astype(int)
s = r.sample(1500, random_state=5)
json.dump([dict(yl=int(a.yardline_100), dist=int(a.ydstogo), diff=int(a.score_differential), gs=int(a.game_seconds_remaining), hs=int(a.half_seconds_remaining), go=int(a.go), fg=int(a.fg)) for a in s.itertuples()], open('nfl-data/fourth.json', 'w'))
print(len(r), 'go share', round(r.go.mean(), 3), 'field goals', round(r.fg.mean(), 3))
