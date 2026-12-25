import numpy as np, subprocess, os, math, sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
G=sys.argv[1]; S=G+'/src/'; LAT,LON=37.3352,-121.8811
def get(url,out):
    if os.path.exists(out) and os.path.getsize(out)>1500: return
    for i in range(4):
        r=subprocess.run(['curl','-sSL','-m','180','-A','map-build/1.0','-o',out,'-w','%{http_code}',url],capture_output=True,text=True)
        if r.stdout=='200' and os.path.getsize(out)>300: return
    print('FAIL',r.stdout,url[:140])
def box(R):
    dlat=R/111.2*1.03; dlon=dlat/math.cos(math.radians(LAT))*1.02
    return LON-dlon,LAT-dlat,LON+dlon,LAT+dlat
jobs=[]
b=box(1.0); N=3
for i in range(N):
  for j in range(N):
    w=b[0]+(b[2]-b[0])*i/N; e=b[0]+(b[2]-b[0])*(i+1)/N; so=b[1]+(b[3]-b[1])*j/N; no=b[1]+(b[3]-b[1])*(j+1)/N
    jobs.append((f"https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?bbox={w},{so},{e},{no}&bboxSR=4326&imageSR=4326&size=1200,1200&format=jpg&f=image",S+f'L0_{i}_{j}.jpg'))
wms="https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&FORMAT=image/jpeg&LAYERS=%s&BBOX=%s&WIDTH=%d&HEIGHT=%d"
jobs.append((wms%('BlueMarble_NextGeneration','28,-134,47,-110',4096,3243),S+'bmW.jpg'))
for i,(a,b) in enumerate(((-180,-90),(-90,0),(0,90),(90,180))):
  for j,(c,d) in enumerate(((0,90),(-90,0))):
    jobs.append((wms%('BlueMarble_NextGeneration',f'{c},{a},{d},{b}',4096,4096),S+f'bm{i}{j}.jpg'))
    if i<2 and j==0: jobs.append((wms%('VIIRS_CityLights_2012',f'{c},{a},{d},{b}',4096,4096),S+f'cl{i}{j}.jpg'))
jobs.append(("https://eoimages.gsfc.nasa.gov/images/imagerecords/57000/57747/cloud_combined_2048.jpg",S+'cloud.jpg'))
def deg2t(lat,lon,z):
    n=2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def mosaic(name,url,ext,R,z):
    w,s,e,n=box(R); x0,y0=map(int,deg2t(n,w,z)); x1,y1=map(int,deg2t(s,e,z))
    for x in range(x0,x1+1):
        for y in range(y0,y1+1): jobs.append((url.format(z=z,x=x,y=y),S+f'{name}_{z}_{x}_{y}.{ext}'))
    return x0,y0,x1,y1
T='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
U='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'
mosaic('dem',T,'png',28,11); mosaic('dem',T,'png',900,7); mosaic('dem',T,'png',160,9)
mosaic('us',U,'jpg',160,9); mosaic('us',U,'jpg',28,12); mosaic('us',U,'jpg',5,15)
print(len(jobs))
with ThreadPoolExecutor(5) as p: list(p.map(lambda j:get(*j),jobs))
