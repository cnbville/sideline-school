# Numbers for the course on special teams (nflverse play-by-play 2021 to 2026). python3 facts17.py
import pandas as pd, numpy as np, sys
from concurrent.futures import ProcessPoolExecutor
D='nfl-data/'
C='game_id play_id season season_type week qtr down ydstogo yardline_100 posteam defteam home_team score_differential half_seconds_remaining game_seconds_remaining play_type special_teams_play st_play_type yards_gained epa ep wp penalty penalty_type penalty_team penalty_yards first_down touchdown return_touchdown safety desc field_goal_attempt field_goal_result kick_distance extra_point_attempt extra_point_result punt_attempt punt_blocked punt_inside_twenty punt_in_endzone punt_out_of_bounds punt_downed punt_fair_catch kickoff_attempt kickoff_inside_twenty kickoff_in_endzone kickoff_out_of_bounds kickoff_downed kickoff_fair_catch own_kickoff_recovery own_kickoff_recovery_td return_yards return_team touchback fumble_lost fumbled_1_team fumble roof wind temp surface fourth_down_converted fourth_down_failed play_deleted two_point_attempt aborted_play drive fixed_drive drive_start_yard_line kicker_player_name punter_player_name'.split()
def one(y):
    d=pd.read_csv(f'{D}pbp_{y}.csv.gz',usecols=lambda c:c in C,low_memory=False); return d
if __name__=='__main__':
    with ProcessPoolExecutor(3) as ex: d=pd.concat(list(ex.map(one,range(2021,2027))),ignore_index=True)
    d.to_pickle('nfl-data/st.pkl'); print(d.shape, d.season.value_counts().to_dict())
