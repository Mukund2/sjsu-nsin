import sys; sys.argv=[sys.argv[0],sys.argv[1]]
exec(open(__file__.replace('grade.py','bake.py')).read())
z=np.load(O+'raw.npz'); T={k:z[f'T{k}'].astype(np.float32) for k in range(4)}; Rs={0:float(z['R0']),1:5,2:28,3:155,4:850,5:5500}
T[4]=np.array(Image.open(O+'x4.webp').convert('RGB')).astype(np.float32); T[5]=np.array(Image.open(O+'raw5.webp').convert('RGB')).astype(np.float32); GL=np.array(Image.open(O+'rawg.webp').convert('RGB')).astype(np.float32)
SEA=np.array([13,31,58],np.float32)
def sea_bm(a): return gaussian_filter(((a[...,2]>a[...,0]+4)&(a.sum(-1)<75)).astype(np.float32),.7)
def paint(a,m): return a*(1-m[...,None])+SEA*m[...,None]
n=2048; X,Y=grid(155,n); la,lo=inv(X,Y); h=dem(9,la,lo)
from scipy.ndimage import binary_closing,binary_opening
m3=((h<-.3)&((X<-6)|(Y<-25)))|(T[3].sum(-1)<18); m3=binary_opening(binary_closing(m3,iterations=2),iterations=1)
X2,Y2=grid(28,n); 
ms={3:gaussian_filter(m3.astype(np.float32),.8),4:sea_bm(T[4]),5:sea_bm(T[5])}; mg=sea_bm(GL)
def stats(a,mask): q=a[mask]; return q.mean(0),q.std(0)
def tone(a,sat):
    l=a@np.array([.3,.59,.11],np.float32); return l[...,None]+(a-l[...,None])*sat
prev=T[0]; aff={}
for k in range(1,6):
    Rk,Rp=Rs[k],Rs[k-1]; nk=T[k].shape[0]; x,y=grid(Rk,nk); d=(np.abs(x)<Rp*.95)&(np.abs(y)<Rp*.95)
    if k in ms: d&=ms[k]<.05
    pm=np.ones(prev.shape[:2],bool)
    if k-1 in ms: pm=ms[k-1]<.05
    mp,sp=stats(prev,pm); mk,sk=stats(T[k],d); g=np.clip(sp/np.maximum(sk,4),.6,{1:1,2:1.12,3:1.05,4:1.25,5:1.25}[k])
    if k==1: g=np.ones(3)
    print(k,mp.round(),mk.round(),g.round(2)); aff[k]=(mk,g,mp); T[k]=np.clip((T[k]-mk)*g+mp,0,255); T[k]=np.where(T[k]<70,70*(np.maximum(T[k],0)/70)**.72,T[k]) if k in(2,3,4,5) else T[k]; prev=T[k]
a=aff[5]; T4aff=aff[4]
GL=np.clip((np.clip((GL-T4aff[0])*T4aff[1]+T4aff[2],0,255)-a[0])*a[1]+a[2],0,255) if False else np.clip((GL-a[0])*a[1]+a[2],0,255); GL=np.where(GL<70,70*(GL/70)**.72,GL)
m2=((dem(11,*inv(X2,Y2))<-.3)&(X2<-6)); T[2]=paint(T[2],.8*gaussian_filter(m2.astype(np.float32),2))
for k in ms: T[k]=paint(T[k],ms[k])
GL=paint(GL,mg)
def out(a,name,q,sat):
    a=tone(a,sat); a=np.clip((a-118)*1.12+124,0,255); Image.fromarray(a.astype(np.uint8)).save(O+name+'.webp',quality=q,method=6); print(name,os.path.getsize(O+name+'.webp')//1024)
for k,q in zip(range(6),(72,70,76,78,80,80)): out(T[k],f't{k}',q,.72)
out(GL,'globe',76,.72)
# heights on the log-polar grid
NA,NR=512,320; r0=.03; r1=math.pi*RE*.999; r=r0*(r1/r0)**(np.arange(NR)/(NR-1)); th=np.arange(NA)/NA*2*np.pi
RR,TT=np.meshgrid(r,th,indexing='ij'); la,lo=inv(RR*np.sin(TT),RR*np.cos(TT))
H=np.zeros_like(RR)
for z_,lim in((7,850),(9,150),(11,27)):
    hh=dem(z_,la,lo); s=np.clip((lim-RR)/(lim*.25),0,1); hh=gaussian_filter(hh,.6,mode=('nearest','wrap')); H=np.where(RR<lim,H*(1-s)+hh*s,H)
H=np.maximum(H,0); print('campus h',H[:60].mean(),H.max()); (H*1).astype('<i2').tofile(O+'height.bin')
# buildings
def hgt(x,y):
    q=np.hypot(x,y); i=np.clip(math.log(max(q,r0)/r0)/math.log(r1/r0)*(NR-1),0,NR-2); j=(math.atan2(x,y)%(2*math.pi))/(2*math.pi)*NA; return float(H[int(i),int(j)%NA])
els=json.load(open(G+'/osm.json'))['elements']; B=[]
def simp(p,e):
    if len(p)<3: return p
    a,b=np.array(p[0]),np.array(p[-1]); d=b-a; L=np.hypot(*d); q=np.array(p)-a
    dist=np.abs(q[:,0]*d[1]-q[:,1]*d[0])/L if L>1e-9 else np.hypot(q[:,0],q[:,1]); i=int(dist.argmax())
    return simp(p[:i+1],e)[:-1]+simp(p[i:],e) if dist[i]>e else [p[0],p[-1]]
def num(s):
    try: return float(str(s).split()[0].replace('m',''))
    except: return None
rings=[]
for e in els:
    t=e.get('tags',{})
    if t.get('building') in('roof','no'): continue
    hh=num(t.get('height')) or (num(t.get('building:levels')) or 0)*3.6
    gs=[e['geometry']] if e['type']=='way' else [m['geometry'] for m in e.get('members',[]) if m.get('role')=='outer' and 'geometry' in m]
    for g in gs:
        if len(g)<4: continue
        x,y=fwd(np.array([p['lat'] for p in g]),np.array([p['lon'] for p in g])); P=list(zip(x.tolist(),y.tolist()))
        if P[0]!=P[-1]: continue
        P=simp(P[:len(P)//2+1],.0009)[:-1]+simp(P[len(P)//2:],.0009)[:-1]
        if len(P)<3: continue
        A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)))/2
        if A<0: P=P[::-1]
        A=abs(A)*1e6; cx=sum(p[0] for p in P)/len(P); cy=sum(p[1] for p in P)/len(P); d=math.hypot(cx,cy)
        if A<45 or d>2.1 or(d>1.3 and A<160 and hh<9): continue
        if not hh: hh=13 if A>900 else 5
        rings.append((P,min(hh,95),hgt(cx,cy)))
import struct
buf=bytearray(struct.pack('<I',len(rings)))
for P,hh,g in rings:
    buf+=struct.pack('<HHh',len(P),int(hh*10),int(round(g)))
    for p in P: buf+=struct.pack('<hh',int(round(p[0]*1e4)),int(round(p[1]*1e4)))   # 0.1 m
open(O+'buildings.bin','wb').write(buf); print('buildings',len(rings),len(buf)//1024,'KB')
# trees: green pixels in the campus image, thinned
im=np.array(Image.open(O+'t0.webp').convert('RGB')).astype(np.float32); raw=z['T0'].astype(np.float32); ex=gaussian_filter(raw[...,1]*2-raw[...,0]-raw[...,2],2.2); dk=gaussian_filter(raw.mean(-1),2.2)
from PIL import ImageDraw
R0=Rs[0]; n0=raw.shape[0]; mk=Image.new('L',(n0,n0)); dr=ImageDraw.Draw(mk)
for P,_,_ in rings: dr.polygon([((p[0]/R0+1)/2*n0,(1-p[1]/R0)/2*n0) for p in P],fill=1)
bl=np.array(mk)>0; ok=(ex>np.percentile(ex,72))&(dk<105)&~bl
rng=np.random.default_rng(4); ys,xs=np.nonzero(ok); o=rng.permutation(len(ys)); occ=np.zeros((n0//9+2,n0//9+2),bool); tr=[]
for i in o:
    a,b=ys[i]//9,xs[i]//9
    if occ[a,b]: continue
    occ[a,b]=True; x=((xs[i]+.5)/n0*2-1)*R0; y=(1-(ys[i]+.5)/n0*2)*R0
    if math.hypot(x,y)>1.0: continue
    tr.append((x,y,rng.uniform(3.2,5.6)))
tr=tr[:9000]; open(O+'trees.bin','wb').write(b''.join(struct.pack('<hhh',int(a*1e4),int(b*1e4),int(c*100)) for a,b,c in tr)); print('trees',len(tr))
for nm,a,b in(('Stanford Encina Hall',37.4275,-122.1650),('Moffett',37.4150,-122.0480),('Washington',38.8895,-77.0353),('IS',37.33672,-121.88045),('SF',37.7793,-122.4193)):
    x,y=fwd(a,b); print(nm,round(float(x),4),round(float(y),4))
