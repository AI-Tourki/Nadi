import numpy as np, sys
from PIL import Image, ImageFilter, ImageChops
import os
SRC,OUT=sys.argv[1]+'/',sys.argv[2]+'/'
rng=np.random.default_rng(4)
for n,W in (('many',1040),('one',900),('gap',820),('door',680),('tipped',620),('pencil',640)):
    im=Image.open(SRC+n+'.png').convert('RGBA'); a=im.split()[3]
    bb=a.point(lambda v:255 if v>8 else 0).getbbox(); m=34
    im=im.crop((bb[0]-m,bb[1]-m,bb[2]+m,bb[3]+m)) ; a=im.split()[3]
    f=W/im.width; im=im.resize((W,round(im.height*f)),Image.LANCZOS); a=im.split()[3]
    g=np.asarray(im.convert('RGB').convert('L')).astype(float)/255; al=np.asarray(a).astype(float)/255
    lo,hi=.03,.86; g=((g-lo)/(hi-lo)).clip(0,1)**.8
    # printed photo: coarse grain plus a 45 degree halftone screen in the midtones
    h,w=g.shape; y,x=np.mgrid[0:h,0:w]; c=2*np.pi/6.2
    s=(np.cos((x+y)*c/1.414)+np.cos((x-y)*c/1.414))/4
    mid=1-np.abs(g*2-1)
    g=(g+s*.3*mid+rng.normal(0,.05,g.shape)).clip(0,1)
    ink=np.array([14,11,31.]); pap=np.array([255,253,249.])
    # hand-cut white border
    mask=a.point(lambda v:255 if v>100 else 0)
    r=mask.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(5)).point(lambda v:255 if v>96 else 0).filter(ImageFilter.GaussianBlur(.9))
    rgb=ink+(pap-ink)*g[...,None]; k=al[...,None]; rgb=rgb*k+pap*(1-k)
    o=np.dstack([rgb,np.asarray(r).astype(float)]).round().astype('uint8')
    o=Image.fromarray(o,'RGBA'); o.save(OUT+n+'.webp',quality=50,method=6,alpha_quality=60); print(n,o.size,os.path.getsize(OUT+n+'.webp'))
