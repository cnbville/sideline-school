# How different NFL teams are from each other in the same spot: over a season, and over four games in a row like in a scouting report. For the season of the school (TELLS in game.js, the line under the report)
import pandas as pd, numpy as np, sys
D = sys.argv[1] if len(sys.argv) > 1 else 'nfl-data/'; A = []
use = 'game_id play_id season season_type week posteam defteam qtr down ydstogo yardline_100 half_seconds_remaining game_seconds_remaining score_differential play_type rush pass'.split()
for y in range(2021, 2027):
    d = pd.read_csv(f'{D}pbp_{y}.csv.gz', usecols=use, low_memory=False); d = d[(d.season_type == 'REG') & d.down.notna() & ((d['pass'] == 1) | (d['rush'] == 1)) & (d.play_type != 'no_play')]
    # the same spots as in buckets.py: no two-minute drill, no more than 16 points apart, not the last seven minutes
    d = d[(d.half_seconds_remaining > 120) & (d.score_differential.abs() <= 16) & ~((d.qtr == 4) & (d.game_seconds_remaining < 420)) & (d.qtr <= 4)]
    if y in (2023, 2024, 2025): d = d.merge(pd.read_csv(f'{D}part_{y}.csv', usecols=['nflverse_game_id', 'play_id', 'defense_man_zone_type', 'defense_coverage_type', 'number_of_pass_rushers', 'defenders_in_box'], low_memory=False), left_on=['game_id', 'play_id'], right_on=['nflverse_game_id', 'play_id'], how='left')
    A.append(d)
p = pd.concat(A, ignore_index=True); mz = p.defense_man_zone_type.astype(str); c = p.defense_coverage_type.astype(str); r = pd.to_numeric(p.number_of_pass_rushers, errors='coerce'); b = pd.to_numeric(p.defenders_in_box, errors='coerce'); drop = p['pass'] == 1
yes = lambda ok, v: pd.Series(np.where(ok, v, np.nan), index=p.index).astype(float)
p['passes'] = drop.astype(float); p['man'] = yes(drop & mz.str.contains('MAN|ZONE'), mz.str.contains('MAN')); p['two'] = yes(drop & c.str.contains('COVER|2_MAN'), c.str.contains('COVER_2|COVER_4|COVER_6|2_MAN')); p['five'] = yes(drop & (r > 0), r >= 5); p['eight'] = yes(b > 0, b >= 8)
y1, dn, far = p.ydstogo, p.down, p.yardline_100 > 20
SPOT = {'1st & 10': far & (dn == 1) & (y1 == 10), '2nd & 1 to 3': far & (dn == 2) & (y1 <= 3), '2nd & 4 to 7': far & (dn == 2) & y1.between(4, 7), '2nd & 8 or more': far & (dn == 2) & (y1 >= 8), '3rd & 3 to 6': far & (dn == 3) & y1.between(3, 6), '3rd & 7 or more': far & (dn == 3) & (y1 >= 7), 'red zone, 1st and 2nd down': ~far & (dn <= 2)}
def spread(spot, col, team, season, four):
    q = p[SPOT[spot] & p[col].notna()]; g = q.groupby(['season', team])[col].agg(['mean', 'size']); g = g[g['size'] >= season]['mean']; w = []
    for k, d in q.groupby(['season', team]):
        x = d.groupby('week')[col].agg(['sum', 'size']).sort_index().rolling(4).sum().dropna(); w += list((x['sum'] / x['size'])[x['size'] >= four])
    w = np.array(w); print(f"{spot:27} {col:7} league {q[col].mean():.0%} | {len(g)} team seasons: {g.min():.0%} to {g.max():.0%}, 8 of 10 between {g.quantile(.1):.0%} and {g.quantile(.9):.0%} | {len(w)} times 4 games: {w.min():.0%} to {w.max():.0%}, 98 of 100 between {np.quantile(w, .01):.0%} and {np.quantile(w, .99):.0%}")
print(len(p), 'plays, the last week is', p[p.season == 2026].week.max())
for a in (('1st & 10', 'passes', 100, 60), ('2nd & 1 to 3', 'passes', 25, 12), ('2nd & 8 or more', 'passes', 60, 25), ('3rd & 3 to 6', 'passes', 30, 14), ('red zone, 1st and 2nd down', 'passes', 40, 16)): spread(a[0], a[1], 'posteam', *a[2:])
for a in (('1st & 10', 'eight', 100, 60), ('1st & 10', 'two', 60, 30), ('2nd & 4 to 7', 'five', 25, 12), ('2nd & 8 or more', 'two', 50, 20), ('3rd & 3 to 6', 'man', 30, 14), ('3rd & 7 or more', 'five', 30, 14), ('3rd & 7 or more', 'two', 30, 14), ('red zone, 1st and 2nd down', 'man', 20, 10)): spread(a[0], a[1], 'defteam', *a[2:])
