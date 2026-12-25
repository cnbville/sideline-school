import sys, pandas as pd, numpy as np
from concurrent.futures import ProcessPoolExecutor
D='nfl-data/'
cols='game_id play_id season season_type week posteam defteam home_team away_team posteam_type qtr down ydstogo yardline_100 goal_to_go half_seconds_remaining game_seconds_remaining quarter_seconds_remaining posteam_timeouts_remaining defteam_timeouts_remaining score_differential play_type yards_gained air_yards yards_after_catch pass_length pass_location run_location run_gap complete_pass incomplete_pass interception fumble_lost sack qb_scramble qb_hit qb_kneel qb_spike shotgun no_huddle qb_dropback pass rush touchdown pass_touchdown rush_touchdown return_touchdown safety penalty penalty_type penalty_yards penalty_team first_down first_down_penalty epa ep wp wpa vegas_wp success field_goal_attempt field_goal_result kick_distance punt_attempt punt_blocked kickoff_attempt own_kickoff_recovery extra_point_attempt extra_point_result two_point_attempt two_point_conv_result fourth_down_converted fourth_down_failed third_down_converted third_down_failed return_yards touchback punt_inside_twenty drive fixed_drive fixed_drive_result series_success home_score away_score result out_of_bounds timeout timeout_team desc xpass cp cpoe replay_or_challenge replay_or_challenge_result roof wind temp penalty_player_name kicker_player_name aborted_play end_yard_line play_clock'.split()
def one(y):
    d=pd.read_csv(f'{D}pbp_{y}.csv.gz',usecols=lambda c:c in cols,low_memory=False)
    for c in d.columns:
        if d[c].dtype=='float64': d[c]=d[c].astype('float32')
    d.to_pickle(f'{D}pbp_{y}.pkl'); return y,len(d)
def part(y):
    p=pd.read_csv(f'{D}part_{y}.csv',usecols=['nflverse_game_id','play_id','offense_formation','offense_personnel','defenders_in_box','defense_personnel','number_of_pass_rushers','ngs_air_yards','time_to_throw','was_pressure','route','defense_man_zone_type','defense_coverage_type'],low_memory=False); p.to_pickle(f'{D}part_{y}.pkl')
    f=pd.read_csv(f'{D}ftn_{y}.csv',low_memory=False); f.to_pickle(f'{D}ftn_{y}.pkl'); return y,len(p)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:
        a=[ex.submit(one,y) for y in range(2021,2027)]+[ex.submit(part,y) for y in (2023,2024,2025)]
        for x in a: print(x.result())
