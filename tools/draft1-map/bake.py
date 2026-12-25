# Resample every source to azimuthal-equidistant squares centred on campus, colour-match, hillshade.
import numpy as np, math, json, sys, os, glob
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
Image.MAX_IMAGE_PIXELS=None
G=sys.argv[1]; S=G+'/src/'; O=G+'/out/'; os.makedirs(O,exist_ok=True)
LAT,LON=37.3352,-121.8811; RE=6371.0
f0,l0=math.radians(LAT),math.radians(LON)
def inv(x,y):   # km east/north in AE -> lat,lon deg
    r=np.hypot(x,y); c=r/RE; s=np.where(r>1e-9,np.sin(c)/np.maximum(r,1e-9),1/RE)
    lat=np.arcsin(np.clip(np.cos(c)*math.sin(f0)+y*s*math.cos(f0),-1,1))
    lon=l0+np.arctan2(x*s,np.cos(c)*math.cos(f0)-y*s*math.sin(f0))
    return np.degrees(lat),(np.degrees(lon)+180)%360-180
def fwd(lat,lon):
    f,l=np.radians(lat),np.radians(lon); cc=np.clip(math.sin(f0)*np.sin(f)+math.cos(f0)*np.cos(f)*np.cos(l-l0),-1,1)
    c=np.arccos(cc); k=np.where(c>1e-9,c/np.maximum(np.sin(c),1e-12),1)*RE
    return k*np.cos(f)*np.sin(l-l0),k*(math.cos(f0)*np.sin(f)-math.sin(f0)*np.cos(f)*np.cos(l-l0))
def grid(R,n):
    a=(np.arange(n)+.5)/n*2-1; x,y=np.meshgrid(a*R,-a*R); return x,y
def samp(im,u,v):
    im=im.astype(np.float32)
    if im.ndim==2: return map_coordinates(im,[v,u],order=1,mode='nearest')
    return np.stack([map_coordinates(im[...,k],[v,u],order=1,mode='nearest') for k in range(im.shape[2])],-1)
def merc(lat,lon,z):
    n=2**z*256; return (lon+180)/360*n-.5,(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n-.5
def tiles(name,ext,z):
    fs=glob.glob(f'{S}{name}_{z}_*.{ext}'); t=[tuple(map(int,os.path.basename(f)[:-4].split('_')[2:])) for f in fs]
    x0=min(a for a,_ in t); y0=min(b for _,b in t); x1=max(a for a,_ in t); y1=max(b for _,b in t)
    im=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256,3),np.uint8)
    for f,(a,b) in zip(fs,t):
        try: im[(b-y0)*256:(b-y0+1)*256,(a-x0)*256:(a-x0+1)*256]=np.array(Image.open(f).convert('RGB'))
        except Exception as e: print('bad',f)
    return im,x0*256,y0*256
def fromtiles(name,ext,z,la,lo):
    im,ox,oy=tiles(name,ext,z); u,v=merc(la,lo,z); return samp(im,u-ox,v-oy)
def dem(z,la,lo):
    im,ox,oy=tiles('dem','png',z); h=im[...,0]*256.+im[...,1]+im[...,2]/256.-32768; u,v=merc(la,lo,z); return samp(h,u-ox,v-oy)
def llbox(im,w,s,e,n,la,lo):
    H,W=im.shape[:2]; return samp(im,(lo-w)/(e-w)*W-.5,(n-la)/(n-s)*H-.5)
