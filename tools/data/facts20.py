# Numbers by position: bodies, money, draft, snaps. Files from nflverse in data/pos (combine, draft_picks, contracts, snap_counts, rosters)
import pandas as pd, numpy as np
D='nfl-data/pos/'
pd.set_option('display.width',200); pd.set_option('display.max_columns',40); pd.set_option('display.max_rows',80)

# 1. bodies: men who were drafted 2021 to 2026, from the combine
c=pd.read_csv(D+'combine.csv'); c=c[c.season.between(2021,2026)&c.draft_ovr.notna()].copy()
c['inch']=c.ht.str.split('-').map(lambda x:int(x[0])*12+int(x[1]) if isinstance(x,list) and len(x)==2 else np.nan)
print('combine positions',c.pos.value_counts().to_dict())
G={'QB':'QB','RB':'RB','FB':'FB','WR':'WR','TE':'TE','OT':'T','OG':'G','C':'C','OL':'OL','DT':'DT','DE':'EDGE','EDGE':'EDGE','DL':'DL','OLB':'OLB','ILB':'LB','LB':'LB','CB':'CB','S':'S','DB':'DB','K':'K','P':'P','LS':'LS'}
c['g']=c.pos.map(G)
t=c.groupby('g').agg(n=('inch','size'),inch=('inch','median'),wt=('wt','median'),forty=('forty','median'),nf=('forty','count'),vert=('vertical','median'),bench=('bench','median'),cone=('cone','median'),shuttle=('shuttle','median'))
t['ht']=t.inch.map(lambda x:f"{int(x//12)}-{x%12:g}" if x==x else ''); t['cm']=(t.inch*2.54).round(0); t['kg']=(t.wt*.4536).round(0)
print('\n1 bodies of drafted men 2021-26 (median)\n',t[['n','ht','cm','wt','kg','forty','nf','vert','bench','cone','shuttle']].to_string())

# 2. draft: where positions go
d=pd.read_csv(D+'draft.csv'); d=d[d.season.between(2021,2026)]
print('\ndraft positions',d.position.value_counts().head(30).to_dict())
P={'QB':'QB','RB':'RB','FB':'RB','WR':'WR','TE':'TE','T':'T','OT':'T','G':'G','OG':'G','C':'C','OL':'OL','DE':'EDGE','EDGE':'EDGE','OLB':'EDGE/OLB','DT':'DT','NT':'DT','DL':'DL','LB':'LB','ILB':'LB','CB':'CB','S':'S','SAF':'S','DB':'DB'}
d['g']=d.position.map(P).fillna(d.position)
r=d[d['round']==1].groupby('g').size(); a=d.groupby('g').size(); top=d[d['pick']<=10].groupby('g').size()
print('2 first round picks 2021-26 by position',r.sort_values(ascending=False).to_dict(),'\n  top ten',top.sort_values(ascending=False).to_dict(),'\n  all rounds',a.sort_values(ascending=False).to_dict())
for g in ['QB','RB','WR','TE','T','G','C','EDGE','DT','LB','CB','S']:
    m=d[d.g==g]
    if len(m): print(f"   {g:5} n {len(m):4} median pick {m['pick'].median():.0f}  round 1 {100*(m['round']==1).mean():.0f}%  rounds 6-7 {100*(m['round']>=6).mean():.0f}%")

# 3. snaps: who never leaves the field (starters: the men with most snaps at each position on a team and game)
s=pd.concat([pd.read_csv(D+f'snaps_{y}.csv').assign(y=y) for y in (2025,2026)]); s=s[s.game_type=='REG']
print('\nsnap positions',s.position.value_counts().head(30).to_dict())
N={'QB':1,'RB':1,'WR':3,'TE':1,'T':2,'G':2,'C':1,'DE':2,'DT':2,'NT':1,'LB':2,'CB':2,'SS':1,'FS':1,'S':2,'DB':1,'OL':5}
for p,n in N.items():
    side='offense_pct' if p in('QB','RB','WR','TE','T','G','C','OL') else 'defense_pct'
    q=s[(s.position==p)&(s[side]>0)].sort_values(side,ascending=False)
    q['k']=q.groupby(['game_id','team']).cumcount()+1
    print(f"3 {p:3}",{int(k):round(float(100*v),0) for k,v in q[q.k<=max(n+1,3)].groupby('k')[side].mean().items()},'men used a game',round(q.groupby(['game_id','team']).size().mean(),1))
