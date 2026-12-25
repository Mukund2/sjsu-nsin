import sys; sys.argv=[sys.argv[0],sys.argv[1]]
exec(open(__file__.replace('tex.py','bake.py')).read())
def shade(h,R,n,ex):
    gy,gx=np.gradient(gaussian_filter(h,.8)*ex/1000,2*R/n); nz=1/np.sqrt(1+gx**2+gy**2)
    # light from the south-west, low, same side as the 3D sun
    L=np.array([-.62,-.40,.68]); d=(-gx*L[0]+gy*L[1]+L[2])*nz/L[2]; return np.clip(d,.35,1.6)
def low(a,s): return np.stack([gaussian_filter(a[...,k],s) for k in range(3)],-1)
def save(a,name,q=80): Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(O+name+'.webp',quality=q,method=6); print(name,os.path.getsize(O+name+'.webp')//1024,'KB')
bm=np.concatenate([np.concatenate([np.array(Image.open(f'{S}bm{i}{j}.jpg')) for i in range(4)],1) for j in range(2)],0)
W=bm.shape[1]
def bmll(la,lo): return samp(bm,(lo+180)/360*W-.5,(90-la)/180*bm.shape[0]-.5)
save(np.array(Image.fromarray(bm).resize((4096,2048),Image.LANCZOS)),'rawg',90)
n=3072; R=5500; la,lo=inv(*grid(R,n)); T5=bmll(la,lo); save(T5,'raw5',90)
cl=np.concatenate([np.array(Image.open(f'{S}cl{i}0.jpg').convert('L')) for i in range(2)],1)
ok=(lo<0)&(la>0); c=np.where(ok,samp(cl,(lo+180)/180*cl.shape[1]-.5,(90-la)/90*cl.shape[0]-.5),0)
Image.fromarray(np.clip((c-14)*1.25,0,255).astype(np.uint8)).save(O+'night.webp',quality=72,method=6)
n=2048; R=850; la,lo=inv(*grid(R,n)); wb=np.array(Image.open(S+'bmW.jpg')); inn=(la>28.05)&(la<46.95)&(lo>-133.9)&(lo<-110.1)
T4=np.where(inn[...,None],llbox(wb,-134,28,-110,47,la,lo),bmll(la,lo)); h=dem(7,la,lo)
T4*=(1+(shade(np.maximum(h,0),R,n,3)-1)*.55)[...,None]; save(T4,'t4')
def match(a,ref,s):  # pull the low-frequency colour of a to ref
    return a*(np.clip((low(ref,s)+6)/(low(a,s)+6),.4,2.2))
la,lo=inv(*grid(155,n)); T3=fromtiles('us','jpg',9,la,lo); h=dem(9,la,lo); T3*=(1+(shade(np.maximum(h,0),155,n,2.2)-1)*.6)[...,None]
save(T3,'t3_raw'); save(T4,'x4',90)
la,lo=inv(*grid(28,n)); T2=fromtiles('us','jpg',12,la,lo); h=dem(11,la,lo); T2*=(1+(shade(np.maximum(h,0),28,n,1.6)-1)*.6)[...,None]; save(T2,'t2_raw')
la,lo=inv(*grid(5,n)); T1=fromtiles('us','jpg',15,la,lo); save(T1,'t1_raw')
na=np.array(Image.open(G+'/'+('naip2.jpg' if os.path.getsize(G+'/naip2.jpg')>1e6 else 'naip.jpg'))); print(na.shape)
big=na.shape[1]>2000; bb=(-121.8935,37.3255,-121.8687,37.3450) if big else (-121.8895,37.3285,-121.8735,37.3415)
R0=1.05 if big else .68; n0=3072 if big else 2048
la,lo=inv(*grid(R0,n0)); m=lambda a:np.arcsinh(np.tan(np.radians(a)))
H_,W_=na.shape[:2]; T0=samp(na,(lo-bb[0])/(bb[2]-bb[0])*W_-.5,(m(bb[3])-m(la))/(m(bb[3])-m(bb[1]))*H_-.5); save(T0,'t0_raw')
for k in 'T0 T1 T2 T3 T4 T5'.split(): print(k,globals()[k].reshape(-1,3).mean(0).round(),globals()[k].reshape(-1,3).std(0).round())
np.savez(O+'raw.npz',T0=T0.astype(np.float16),T1=T1.astype(np.float16),T2=T2.astype(np.float16),T3=T3.astype(np.float16),R0=R0)
