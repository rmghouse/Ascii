"""Build a balanced, single-layer ASCII portrait. Source and motion are untouched."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import cv2
ROOT=Path(__file__).resolve().parents[1]
CW,CH,SCALE=6,8,4
WIDTH,HEIGHT=1295,1484
sourceRGB=Image.open(ROOT/'assets/source-portrait.png').convert('RGB');w,h=sourceRGB.size
source=sourceRGB.convert('L')
source=source.crop((0,int(h*.05),w,int(h*.91))).resize((WIDTH,HEIGHT),Image.Resampling.LANCZOS)
original=np.asarray(source,dtype=np.float32)/255
# Restore broad contour shading, without sharpening skin pores or changing geometry.
soft=cv2.GaussianBlur(original,(0,0),2.2)
broad=cv2.GaussianBlur(original,(0,0),15)
yy,xx=np.mgrid[:HEIGHT,:WIDTH].astype(np.float32);xx/=WIDTH;yy/=HEIGHT
ell=lambda x,y,rx,ry:np.exp(-2*(((xx-x)/rx)**2+((yy-y)/ry)**2))
features=np.maximum.reduce([ell(.57,.423,.08,.075),ell(.56,.505,.115,.038),ell(.48,.335,.08,.045),ell(.665,.33,.08,.045)])
S=np.clip(original+(soft-broad)*features*.65,0,1)
font=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',9*SCALE)
atlas=[]
for char in '0123456789B%#*+=:;./\\|-':
 tile=Image.new('L',(CW*SCALE,CH*SCALE))
 ImageDraw.Draw(tile).text((CW*SCALE/2,CH*SCALE/2),char,font=font,fill=255,anchor='mm')
 atlas.append(np.asarray(tile.resize((CW,CH),Image.Resampling.LANCZOS),dtype=np.float32)/255)
A=np.array(atlas);means=A.mean(axis=(1,2));valid=means>.05;A=A[valid];means=means[valid]
B=np.array([cv2.GaussianBlur(a,(3,3),.65) for a in A]).reshape(len(A),-1);norm=(B*B).sum(axis=1)
positions=[];patches=[]
for y in range(0,HEIGHT-CH+1,CH):
 for x in range(0,WIDTH-CW+1,CW):
  patch=S[y:y+CH,x:x+CW]
  if patch.mean()<.018:continue
  positions.append((x,y));patches.append(patch*.72)
P=np.array(patches);target=np.array([cv2.GaussianBlur(a,(3,3),.65) for a in P]).reshape(len(P),-1)
coeff=np.clip(P.mean(axis=(1,2))[:,None]/means[None,:],0,1)
errors=coeff**2*norm[None,:]-2*coeff*(target@B.T)+(target*target).sum(axis=1)[:,None]
ranked=np.argsort(errors,axis=1);chosen=ranked[:,0].copy()
for i,(x,y) in enumerate(positions):
 if P[i].var()<.0004:
  allowed=ranked[i,:3];allowed=allowed[errors[i,allowed]<=errors[i,allowed[0]]*1.18+.0005]
  hashed=((x*73856093)^(y*19349663))&0xffffffff
  hashed=((hashed^(hashed>>13))*1274126177)&0xffffffff
  chosen[i]=allowed[hashed%len(allowed)]
out=np.zeros((HEIGHT,WIDTH),np.float32)
for i,(x,y) in enumerate(positions):out[y:y+CH,x:x+CW]=A[chosen[i]]*coeff[i,chosen[i]]
# A restrained tonal foundation connects facial shadows without hiding the text.
out=out*.88+(S*.72)*.12
rgb=np.asarray(sourceRGB.crop((0,int(h*.05),w,int(h*.91))).resize((WIDTH,HEIGHT),Image.Resampling.LANCZOS),dtype=np.float32)/255
luminance=rgb[:,:,0]*.2126+rgb[:,:,1]*.7152+rgb[:,:,2]*.0722
# Preserve the approved luminance structure; use restrained source-photo color.
tint=.22+.78*rgb/np.maximum(luminance[:,:,None],.035)
colored=np.clip(out[:,:,None]*tint,0,1)
Image.fromarray(np.round(colored*255).astype('uint8'),'RGB').save(ROOT/'assets/portrait-ascii.png',optimize=True)
print('Balanced artwork:',len(positions),'single glyph cells;',CW,'x',CH,'cell size; source and animation unchanged.')
