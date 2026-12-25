# blocked kicks and what comes of them, 2021 to 2026 (reads the file that facts17.py makes)
import pandas as pd
d=pd.read_pickle('nfl-data/st.pkl')
print(d.shape,[c for c in d.columns if 'block' in c or 'punt' in c or 'return' in c or 'td' in c or 'two' in c or 'defensive' in c][:60])
p=d[d.play_type=='punt'] if 'play_type' in d else d
for name,q in [('punt',d[(d.punt_attempt==1)]),('fg',d[d.field_goal_attempt==1]),('xp',d[d.extra_point_attempt==1])]:
    b=q[(q.punt_blocked==1)] if name=='punt' else q[(q.field_goal_result=='blocked')] if name=='fg' else q[(q.extra_point_result=='blocked')]
    g=q.groupby('season').size(); h=b.groupby('season').size()
    print(name,'blocked by season',h.to_dict(),'share',(h/g*100).round(2).to_dict())
    if name!='xp': print('  returned for a touchdown',int(b.return_touchdown.fillna(0).sum()),'of',len(b))
    if 'defensive_two_point_conv' in b: print('  two points for the defense',int(b.defensive_two_point_conv.fillna(0).sum()))
    if name!='xp': print('  ep swing',round(b.epa.mean(),2))
b=d[(d.punt_attempt==1)&(d.punt_blocked==1)]
print('blocked punts: distance to the goal line',b.yardline_100.describe().round(1).to_dict())
# muffs and lost balls on punts by catch spot, returned or not
q=d[(d.punt_attempt==1)&(d.season>=2021)]
g=d[d.season>=2025].groupby('game_id').size().shape[0]
print('games 2025-26',g)
# how much field a good unit is worth: spread between teams, net punting and start after kickoffs
t=q.assign(net=q.kick_distance-q.return_yards.fillna(0)-20*q.touchback.fillna(0)).groupby(['season','posteam']).net.mean()
print('net punting by team-season: 10%, median, 90%',t.quantile([.1,.5,.9]).round(1).to_dict())
for name,b in (('punt',d[(d.punt_attempt==1)&(d.punt_blocked==1)]),('fg',d[(d.field_goal_attempt==1)&(d.field_goal_result=='blocked')])):
    t=b.desc.str.contains('TOUCHDOWN',na=False)&~b.desc.str.contains('NULLIFIED',na=False)
    print(name,'touchdown right on the play',int(t.sum()),'of',len(b),'safety',int(b.safety.fillna(0).sum()))
    # points for the blocking team on the play or on the very next drive
o=d[(d.kickoff_attempt==1)&d.season.isin([2025,2026])]
print('kickoffs 2025-26',len(o),'team-season start after own return: spread')
r=o[(o.return_yards.notna())&(o.touchback!=1)]
