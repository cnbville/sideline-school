# Two small networks that reproduce nflfastR's expected points and win probability from the state of a game.
import pandas as pd, numpy as np, json, sys, time
from concurrent.futures import ProcessPoolExecutor
D='nfl-data/'
def rows():
    P=pd.concat([pd.read_pickle(f'{D}pbp_{y}.pkl') for y in range(2021,2027)],ignore_index=True)
    k=P[(P.kickoff_attempt==1)&(P.qtr==1)].groupby('game_id').first(); first_kick=k.posteam  # nflfastR: posteam on a kickoff is the receiving team
    P['opened']=P.game_id.map(first_kick)
    P=P[P.down.notna()&P.play_type.isin(['pass','run','punt','field_goal','no_play'])&P.ep.notna()&P.wp.notna()&(P.qtr<=4)&P.ydstogo.notna()].copy()
    P['r2']=((P.qtr<=2)&(P.posteam!=P.opened)).astype(float)
    return P
def ep_x(yl,down,dist,hs):
    yl=np.asarray(yl,float); dist=np.minimum(np.asarray(dist,float),25); hs=np.minimum(np.asarray(hs,float),1800)
    return np.stack([yl/100,np.log(yl)/4.6,(down==1)*1.,(down==2)*1.,(down==3)*1.,(down==4)*1.,dist/15,np.log(dist)/3.2,(dist>=yl)*1.,np.exp(-hs/60),np.exp(-hs/200),hs/1800],1)
def wp_x(diff,gs,hs,yl,down,dist,t1,t2,r2,ep):
    gs=np.asarray(gs,float); hs=np.asarray(hs,float); diff=np.asarray(diff,float); m=gs/60.
    s=np.sqrt(gs/3600+.0008); lead=diff+ep*np.clip(gs/120,.15,1)
    return np.stack([lead/s/20,diff/s/20,diff/14,np.tanh(diff/4)*np.exp(-gs/300),np.tanh((diff+3)/2)*np.exp(-gs/240),np.tanh((diff-3.5)/2)*np.exp(-gs/240),ep/5,np.exp(-gs/90),np.exp(-gs/400),gs/3600,np.exp(-hs/120)*(gs>1800),t1/3*np.exp(-gs/400),t2/3*np.exp(-gs/400),r2,np.asarray(yl,float)/100,(down==4)*1.,np.minimum(dist,20)/20,np.asarray(yl,float)/100*np.exp(-gs/150)],1)
def train(X,Y,sig,H,epochs,seed=1,clip=None):
    rng=np.random.default_rng(seed); n=X.shape[1]; sz=[n,*H,1]
    mu=X.mean(0); sd=X.std(0)+1e-6; X=((X-mu)/sd).astype(np.float32); Y=Y.astype(np.float32)[:,None]
    W=[(rng.normal(0,1/np.sqrt(sz[i]),(sz[i],sz[i+1]))).astype(np.float32) for i in range(len(sz)-1)]; B=[np.zeros((1,sz[i+1]),np.float32) for i in range(len(sz)-1)]
    m=[np.zeros_like(p) for p in W+B]; v=[np.zeros_like(p) for p in W+B]; t=0; N=len(X); bs=2048
    for e in range(epochs):
        idx=rng.permutation(N); lr=.004*(.5*(1+np.cos(np.pi*e/epochs)))+2e-5
        for k in range(0,N-bs,bs):
            j=idx[k:k+bs]; a=[X[j]]
            for i in range(len(W)):
                z=a[-1]@W[i]+B[i]; a.append(np.tanh(z) if i<len(W)-1 else (1/(1+np.exp(-z)) if sig else z))
            d=(a[-1]-Y[j])/bs*(1 if sig else 1); gw=[];gb=[]
            for i in range(len(W)-1,-1,-1):
                gw.insert(0,a[i].T@d); gb.insert(0,d.sum(0,keepdims=True))
                if i: d=(d@W[i].T)*(1-a[i]**2)
            t+=1; P=W+B; G=gw+gb
            for q in range(len(P)):
                m[q]=.9*m[q]+.1*G[q]; v[q]=.999*v[q]+.001*G[q]**2; P[q]-=lr*(m[q]/(1-.9**t))/(np.sqrt(v[q]/(1-.999**t))+1e-8)
    return dict(mu=mu,sd=sd,W=W,B=B,sig=sig)
def run(net,X):
    a=(X-net['mu'])/net['sd']
    for i,(w,b) in enumerate(zip(net['W'],net['B'])): a=a@w+b; a=np.tanh(a) if i<len(net['W'])-1 else (1/(1+np.exp(-a)) if net['sig'] else a)
    return a[:,0]
def out(net): r=lambda x:np.round(np.asarray(x,float),4).tolist(); return dict(mu=r(net['mu']),sd=r(net['sd']),W=[r(w) for w in net['W']],B=[r(b[0]) for b in net['B']],sig=int(net['sig']))
def job(which):
    P=rows(); te=(P.season==2025)|(P.season==2026); t0=time.time()
    if which=='ep':
        X=ep_x(P.yardline_100.values,P.down.values,P.ydstogo.values,P.half_seconds_remaining.values); Y=P.ep.values; net=train(X[~te],Y[~te],False,(24,16),150)
    else:
        X=wp_x(P.score_differential.values,P.game_seconds_remaining.values,P.half_seconds_remaining.values,P.yardline_100.values,P.down.values,P.ydstogo.values,P.posteam_timeouts_remaining.values,P.defteam_timeouts_remaining.values,P.r2.values,P.ep.values); Y=P.wp.values; net=train(X[~te],Y[~te],True,(32,16),260)
    p=run(net,X[te]); y=Y[te]; e=np.abs(p-y)
    late=(P.game_seconds_remaining.values[te]<300)
    return which,out(net),f'{which}: test mean abs error {e.mean():.4f}, 95% {np.quantile(e,.95):.4f}, last five minutes {e[late].mean():.4f}, n {te.sum()}, {time.time()-t0:.0f}s'
if __name__=='__main__':
    with ProcessPoolExecutor(2) as ex: R=list(ex.map(job,['ep','wp']))
    for w,n,s in R: print(s)
    json.dump({w:n for w,n,s in R},open(D+'nets.json','w')); print(len(open(D+'nets.json').read()))
