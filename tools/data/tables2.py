import pandas as pd, numpy as np, json, sys
sys.path.insert(0,'tools/data')
from nets import train,run,out
D='nfl-data/'; T=json.load(open(D+'tables.json')); NN=json.load(open(D+'nets.json'))
S=pd.read_pickle(D+'S.pkl'); S['db']=S.qb_dropback==1
P=pd.concat([pd.read_pickle(f'{D}pbp_{y}.pkl') for y in range(2021,2027)],ignore_index=True).sort_values(['game_id','play_id'])
CV={'COVER_1':'C1','COVER_2':'C2','COVER_3':'C3','COVER_4':'C4','COVER_6':'C6','COVER_9':'C6','COVER_0':'C0','2_MAN':'2M'}
S['cv']=S.defense_coverage_type.map(CV); S['rk']=S.number_of_pass_rushers.clip(3,6)
def buck(x):
    dn,y,z,h=x.down,x.ydstogo,x.yardline_100,x.half_seconds_remaining
    return np.select([z<=3,z<=10,(z<=20)&(dn<=2),dn==1,(dn==2)&(y<=3),(dn==2)&(y<=7),(dn==2),(y<=2),(y<=6),(y<=10)],['gl','rz','hz','1','2s','2m','2l','3s','3m','3l'],'3x')
S['b']=buck(S); d=S[S.db&S.cv.notna()&S.rk.notna()]
mix={}
for b,g in d.groupby('b'):
    c=pd.crosstab(g.cv,g.rk,normalize='all'); mix[b]={f'{v}{int(k)}':round(float(c.loc[v,k]),3) for v in c.index for k in c.columns if c.loc[v,k]>=.004}
print({b:dict(sorted(m.items(),key=lambda x:-x[1])[:6]) for b,m in mix.items()})
# box counts by situation and personnel group on runs and passes, neutral
bx=S.assign(box=S.defenders_in_box).groupby('b').box.agg(['mean',lambda x:(x>=8).mean(),lambda x:(x<=6).mean()]); print(bx)
# dropback tendency
A=P[P.season.between(2022,2026)&P.play_type.isin(['pass','run'])&(P.qb_kneel!=1)&(P.qb_spike!=1)&P.down.notna()&(P.down<=4)&(P.two_point_attempt!=1)&(P.qtr<=4)]
def xp_x(dn,y,z,df,gs,hs):
    dn,y,z,df,gs,hs=[np.asarray(v,float) for v in(dn,y,z,df,gs,hs)]
    return np.stack([(dn==1)*1.,(dn==2)*1.,(dn==3)*1.,np.log(np.minimum(y,25)),np.minimum(y,20)/20*(dn==2),np.minimum(y,20)/20*(dn>=3),(y<=2)*1.,z/100,(z<=5)*1.,np.tanh(df/10),np.tanh(df/10)*np.exp(-gs/900),np.exp(-gs/300)*(df<0),np.exp(-gs/300)*(df>0),np.exp(-hs/100),np.exp(-hs/100)*(gs>1800),gs/3600],1)
X=xp_x(A.down,A.ydstogo,A.yardline_100,A.score_differential,A.game_seconds_remaining,A.half_seconds_remaining); Y=(A.qb_dropback==1).astype(float).values
n=train(X,Y,True,(12,),40); p=run(n,X); print('pass model: mean',p.mean(),Y.mean(),'accuracy',((p>.5)==(Y>.5)).mean(),'always pass',Y.mean()); NN['xp']=out(n)
for q in [(1,10,75,0,2000),(2,7,60,0,2000),(2,1,60,0,2000),(3,2,60,0,2000),(3,8,60,0,2000),(1,10,60,-10,400),(1,10,60,10,400),(1,1,1,0,2000)]: print(q,round(float(run(n,xp_x(*[np.array([v]) for v in q],np.array([q[4]%1800 or 1800])))[0]),2))
# field goals
f=P[(P.field_goal_attempt==1)&(P.season>=2022)]; from sklearn.linear_model import LogisticRegression
Xf=np.stack([f.kick_distance,np.maximum(0,f.kick_distance-50)],1); yf=(f.field_goal_result=='made').values; m=LogisticRegression(C=1e6,max_iter=500).fit(Xf,yf); FG=[round(float(m.intercept_[0]),4)]+[round(float(v),4) for v in m.coef_[0]]; print('FG',FG,{k:round(1/(1+np.exp(-(FG[0]+FG[1]*k+FG[2]*max(0,k-50)))),3) for k in(20,30,35,40,45,50,53,55,58,60,63,66)})
# conversion by distance on 3rd and 4th down (go for it)
g=S[S.down.isin([3,4])&(S.yardline_100>5)&(S.half_seconds_remaining>30)].copy(); g['c']=((g.first_down==1)|(g.touchdown==1)).astype(float); 
GO=[None]+[round(float(np.average(g[g.ydstogo.between(max(1,k-(k>3)),k+(k>3))].c)),3) for k in range(1,21)]; print('GO',GO)
g4=S[(S.down==4)&(S.yardline_100>5)]; print('4th only', {k:(round(((g4[g4.ydstogo==k].first_down==1)|(g4[g4.ydstogo==k].touchdown==1)).mean(),3)) for k in range(1,11)})
gg=S[S.down.isin([3,4])&(S.yardline_100<=5)&(S.goal_to_go==1)]; GL=[None]+[round(float((gg[gg.ydstogo==k].touchdown==1).mean()),3) for k in range(1,6)]; print('goal line 3rd/4th',GL)
# punts: where the other team starts (their yards from own goal), by line of scrimmage
P['ny']=P.groupby('game_id').yardline_100.shift(-1); P['np']=P.groupby('game_id').posteam.shift(-1); P['nd']=P.groupby('game_id').down.shift(-1)
pu=P[(P.punt_attempt==1)&(P.season>=2022)&P.nd.notna()]; pu=pu[(pu.np!=pu.posteam)]; PU={}
for z in range(35,100,5):
    h=pu[pu.yardline_100.between(z-3,z+3)]; PU[z]=[int(x) for x in np.round(100-np.quantile(h.ny,np.linspace(1,0,11)))]
print('punt',PU[40],PU[60],PU[80],len(pu)); print('punt td/block etc', P[(P.punt_attempt==1)].punt_blocked.mean(), (P[(P.punt_attempt==1)].return_touchdown==1).mean())
k=P[(P.season>=2025)&(P.kickoff_attempt==1)&(P.nd==1)&~P.desc.str.contains('onside',case=False,na=False)]; KO=[int(x) for x in np.round(100-np.quantile(k.ny,np.linspace(1,0,21)))]; print('KO start',KO,'mean',100-k.ny.mean(),'td',(P[(P.season>=2025)&(P.kickoff_attempt==1)].return_touchdown==1).mean())
# next possession start after a turnover on downs etc is known. Average drive points after kickoff for reference
i=S[S.interception==1]; print('int return', i.return_yards.fillna(0).mean(), 'pick six', (i.return_touchdown==1).mean())
json.dump(dict(routes=T['routes'],runs=T['runs'],sack=T['sack'],scr=T['scr'],mix=mix,fg=FG,go=GO,goal=GL,punt=PU,ko=KO,nets=NN),open(D+'engine.json','w'),separators=(',',':')); print(len(open(D+'engine.json').read()))
