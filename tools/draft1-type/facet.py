# Cut a serif the way a stealth jet is cut: every curve becomes a few flat facets.
import sys, math, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def facet(src,out,loc,name,big=150,turn=62):
    f=TTFont(src); f=instantiateVariableFont(f,loc) if loc else f; gs=f.getGlyphSet(); new={}
    for g in f.getGlyphOrder():
        pen=DecomposingRecordingPen(gs); gs[g].draw(pen); tp=TTGlyphPen(None); cur=None; start=None; pts=[]
        def flush():
            if len(pts)<3: return
            # split runs of curve points into facets by total turning
            P=[pts[0]]
            for p in pts[1:]:
                if math.dist(p[0],P[-1][0])>1: P.append(p)
            if math.dist(P[0][0],P[-1][0])<=1: P.pop()
            n=len(P); keep=[i for i in range(n) if P[i][1]]
            loop=not keep
            if not keep: # all smooth (o, dots): start at the topmost point
                keep=[max(range(n),key=lambda i:P[i][0][1])]
            res=[]
            for a,b in zip(keep,keep[1:]+[keep[0]+n]):
                run=[P[i%n][0] for i in range(a,b+1)]; res.append(run[0])
                if len(run)<3: continue
                ang=[math.atan2(q[1]-p[1],q[0]-p[0]) for p,q in zip(run,run[1:])]; tot=[0]
                for u,v in zip(ang,ang[1:]): tot.append(tot[-1]+abs((v-u+math.pi)%(2*math.pi)-math.pi))
                # cut where the direction passes 22.5, 67.5 ... degrees, so tops and sides stay flat and corners become chamfers
                sec=[math.floor((math.degrees(x)-22.5)/45)%8 for x in ang]; T=math.degrees(tot[-1]); L=sum(math.dist(p,q) for p,q in zip(run,run[1:]))
                cut=[i for i in range(1,len(sec)) if sec[i]!=sec[i-1]]
                if T<50 or not cut: cut=[] if T<28 or L<big*.6 else [next(i for i,x in enumerate(tot) if x>=tot[-1]/2)]
                last=run[0]
                for i in cut:
                    if math.dist(run[i],last)>min(L*.035,14) and math.dist(run[i],run[-1])>min(L*.035,14): res.append(run[i]); last=run[i]
            if loop and len(res)>4: res=res[1:]
            if len(res)<3: return
            tp.moveTo(tuple(map(round,res[0]))); [tp.lineTo(tuple(map(round,q))) for q in res[1:]]; tp.closePath()
        for op,a in pen.value:
            if op=='moveTo': line=False; pts=[(a[0],True)]; cur=a[0]
            elif op=='lineTo': line=True; pts[-1]=(pts[-1][0],True); pts.append((a[0],True)); cur=a[0]
            elif op=='qCurveTo':
                off=list(a[:-1]); end=a[-1]
                if end is None: # closed quadratic with no on-curve point
                    m=lerp(off[-1],off[0],.5); pts=[(m,False)]; cur=m; end=m
                qs=[]; 
                for i,c in enumerate(off): qs.append((c, end if i==len(off)-1 else lerp(c,off[i+1],.5)))
                p0=cur
                # is the join smooth? compare tangents
                if len(pts)>1:
                    q=pts[-2][0]; u=math.atan2(p0[1]-q[1],p0[0]-q[0]); v=math.atan2(off[0][1]-p0[1],off[0][0]-p0[0]); d=abs((v-u+math.pi)%(2*math.pi)-math.pi)
                    pts[-1]=(pts[-1][0],d>.35 or line)
                for c,e in qs:
                    for s in range(1,9):
                        t=s/8; pts.append((lerp(lerp(p0,c,t),lerp(c,e,t),t),False))
                    p0=e
                cur=end; line=False
            elif op in('closePath','endPath'): flush(); pts=[]
        new[g]=tp.glyph()
    for g,gl in new.items(): f['glyf'][g]=gl
    for t in('fpgm','prep','cvt ','gasp','hdmx','DSIG','STAT','MVAR','HVAR','avar','fvar','gvar'): 
        if t in f: del f[t]
    for r in f['name'].names:
        if r.nameID in(1,16): r.string=name
        elif r.nameID==4: r.string=name
        elif r.nameID==6: r.string=name.replace(' ','')
        elif r.nameID==3: r.string=name+' 1.0'
        elif r.nameID in(2,17): r.string='Regular'
    # lining figures by default, so numbers stand as tall as capitals
    for l in f['GSUB'].table.FeatureList.FeatureRecord:
        if l.FeatureTag=='lnum':
            m={}
            for i in l.Feature.LookupListIndex:
                for st in f['GSUB'].table.LookupList.Lookup[i].SubTable: m.update(getattr(getattr(st,'ExtSubTable',st),'mapping',{}))
            for t in f['cmap'].tables:
                for c in range(48,58): t.cmap[c]=m.get(t.cmap.get(c),t.cmap.get(c)) if c in t.cmap else None
                for c in [c for c in range(48,58) if t.cmap.get(c) is None]: t.cmap.pop(c,None)
            break
    f.save(out)
if __name__=='__main__': # facet.py Playfair.ttf Playfair-Italic.ttf <out dir>
    r,i,o=sys.argv[1:4]
    facet(r,o+'/display.ttf',{'opsz':90,'wght':400,'wdth':87.5},'NSIN Facet')
    facet(i,o+'/italic.ttf',{'opsz':90,'wght':400,'wdth':87.5},'NSIN Facet Italic')
    facet(r,o+'/text.ttf',{'opsz':10,'wght':380,'wdth':95},'NSIN Facet Text')
