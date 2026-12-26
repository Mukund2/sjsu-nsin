# terrain_photos.py <geo dir> <images dir> <out dir>: valley height grid (int16 metres) and small grey photos for the halftone scenes
import sys,os; G,IM,OUT=sys.argv[1:4]; sys.argv=[sys.argv[0],G]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bake.py')).read())
from PIL import ImageOps, ImageFilter
n=280; a=math.radians(318); u,v=np.meshgrid((np.arange(n)/(n-1)-.5)*66,(np.arange(n)/(n-1))*72-14) # across the valley, along the valley
x=u*math.cos(a)+v*math.sin(a); y=-u*math.sin(a)+v*math.cos(a); la,lo=inv(x,y); h=gaussian_filter(np.maximum(dem(9,la,lo),0),.7); h.astype('<i2').tofile(OUT+'/valley.bin'); print(h.shape,h.max())
for src,box,name,cut in(('speaker.jpg',(.12,.0,1,1),'mic',(1,1)),('satellite.jpg',(.15,.22,.89,1),'satellite',(1,1)),('hackathon.jpg',(0,0,1,1),'students',(1,2)),('capitol.jpg',(.06,.0,.94,.94),'capitol',(2,1))):
    im=Image.open(IM+'/'+src).convert('L'); W,H=im.size; im=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H))); im=im.resize((460,round(460*im.size[1]/im.size[0])),Image.LANCZOS)
    im=ImageOps.autocontrast(im,cutoff=cut).filter(ImageFilter.UnsharpMask(3,90,2)); im.save(f'{OUT}/{name}.webp',quality=78,method=6); print(name,im.size,os.path.getsize(f'{OUT}/{name}.webp'))
