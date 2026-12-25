# Numbers by position, second part: quarterbacks, runners, receivers, cover men (Next Gen Stats and Pro Football Reference files via nflverse, NFL plays 2023 to 2026)
import pandas as pd, numpy as np
D='nfl-data/pos/'; pd.set_option('display.width',200); pd.set_option('display.max_columns',40)
S=(2023,2024,2025,2026)
n=pd.read_csv(D+'ngs_pass.csv.gz'); n=n[(n.week==0)&(n.season_type=='REG')&n.season.isin(S)&(n.attempts>=200)]
print('ngs pass',len(n),[c for c in n.columns][:30])
print('time to throw: fastest, middle, slowest',n.avg_time_to_throw.quantile([0,.1,.5,.9,1]).round(2).to_dict())
print('  intended air yards',n.avg_intended_air_yards.quantile([.1,.5,.9]).round(1).to_dict(),'tight windows %',n.aggressiveness.quantile([.1,.5,.9]).round(1).to_dict())
print('  link time to throw with rating',round(n.avg_time_to_throw.corr(n.passer_rating),2),'air yards with rating',round(n.avg_intended_air_yards.corr(n.passer_rating),2))
r=pd.read_csv(D+'ngs_rec.csv.gz'); r=r[(r.week==0)&(r.season_type=='REG')&r.season.isin(S)&(r.targets>=40)]
for p,g in r.groupby('player_position'): print('ngs rec',p,len(g),'separation',g.avg_separation.quantile([.1,.5,.9]).round(1).to_dict(),'cushion',round(g.avg_cushion.mean(),1),'yac over expected',round(g.avg_yac_above_expectation.mean(),2))
w=r[r.player_position=='WR'].copy(); w['deep']=pd.qcut(w.avg_intended_air_yards,3,labels=['short','middle','deep']); print(w.groupby('deep',observed=True).agg(air=('avg_intended_air_yards','mean'),sep=('avg_separation','mean'),catch=('catch_percentage','mean'),yds=('yards','mean')).round(1).to_string())
u=pd.read_csv(D+'ngs_rush.csv.gz'); u=u[(u.week==0)&(u.season_type=='REG')&u.season.isin(S)&(u.rush_attempts>=100)]
print('ngs rush',len(u),'time behind the line',u.avg_time_to_los.quantile([.1,.5,.9]).round(2).to_dict(),'eight men in the box %',u.percent_attempts_gte_eight_defenders.quantile([.1,.5,.9]).round(0).to_dict(),'over expected per carry',u.rush_yards_over_expected_per_att.quantile([.1,.5,.9]).round(2).to_dict(),'efficiency',u.efficiency.quantile([.1,.5,.9]).round(1).to_dict())
a=pd.read_csv(D+'adv_rush.csv'); a=a[a.season.isin(S)]; print('adv rush',[c for c in a.columns]); m=a[(a.pos.isin(['RB','HB','FB']))&(a.att>=100)]
print('  before contact',round((m.ybc.sum()/m.att.sum()),2),'after contact',round(m.yac.sum()/m.att.sum(),2),'by man: before',m.ybc_att.quantile([.1,.5,.9]).round(1).to_dict(),'after',m.yac_att.quantile([.1,.5,.9]).round(1).to_dict(),'broken tackle every',round(m.att.sum()/m.brk_tkl.sum(),1),'carries')
b=pd.read_csv(D+'adv_rec.csv'); b=b[b.season.isin(S)]; print('adv rec',[c for c in b.columns]); b=b[b.tgt>=30]
for p in ('WR','TE','RB'):
    g=b[b.pos==p]; print('  drops',p,round(100*g['drop'].sum()/g.tgt.sum(),1),'% of targets; broken tackles per catch',round(g.brk_tkl.sum()/g.rec.sum(),2))
e=pd.read_csv(D+'adv_def.csv'); e=e[e.season.isin(S)]; print('adv def',[c for c in e.columns])
e['p']=e.pos.astype(str).str.replace('L','',regex=False).str.replace('R','',regex=False)
G={'CB':'CB','CB':'CB','S':'S','SS':'S','FS':'S','LB':'LB','ILB':'LB','MLB':'LB','OLB':'EDGE','DE':'EDGE','DT':'DT','NT':'DT','DB':'DB'}
print(e.pos.value_counts().head(25).to_dict())
for lab,ps in (('CB',['CB','LCB','RCB','DB']),('S',['S','SS','FS']),('LB',['LB','ILB','MLB','RILB','LILB']),('EDGE',['DE','OLB','LDE','RDE','LOLB','ROLB','EDGE']),('DT',['DT','NT','LDT','RDT'])):
    g=e[e.pos.isin(ps)&(e.gs>=8)]
    print(lab,'men',len(g),'targets a game',round(g.tgt.sum()/g.g.sum(),1),'caught %',round(100*g.cmp.sum()/max(1,g.tgt.sum()),0),'yards per target',round(g.yds.sum()/max(1,g.tgt.sum()),1),'missed tackles %',round(100*g.m_tkl.sum()/(g.m_tkl.sum()+g.comb.sum()),1),'tackles a game',round(g.comb.sum()/g.g.sum(),1),'pressures a game',round(g.prss.sum()/g.g.sum(),1),'sacks a season',round(g.sk.mean(),1))
f=pd.concat([pd.read_csv(f'nfl-data/ftn_{y}.csv',low_memory=False).assign(y=y) for y in S]); print('ftn',[c for c in f.columns])
