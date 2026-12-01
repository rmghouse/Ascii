"""Generate one visible ASCII glyph per cell from the approved portrait.
Only artwork is rebuilt; photo and animation are never modified.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import cv2
ROOT=Path(__file__).resolve().parents[1]
CW,CH,SCALE=8,11,4
WIDTH,HEIGHT=1295,1484
source=Image.open(ROOT/'assets/source-portrait.png').convert('L')
w,h=source.size
source=source.crop((0,int(h*.05),w,int(h*.91))).resize((WIDTH,HEIGHT),Image.Resampling.LANCZOS)
S=np.asarray(source,dtype=np.float32)/255
font=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',10*SCALE)
atlas=[]
for char in '.,:;irsxXA253hMHGS#9B&@/\\|()[]{}+=-':
 tile=Image.new('L',(CW*SCALE,CH*SCALE))
 ImageDraw.Draw(tile).text((CW*SCALE/2,CH*SCALE/2),char,font=font,fill=255,anchor='mm')
 # Downsample the glyph, never blend it with a second character or photograph.
 atlas.append(np.asarray(tile.resize((CW,CH),Image.Resampling.LANCZOS),dtype=np.float32)/255)
A=np.array(atlas);means=A.mean(axis=(1,2));valid=means>.05;A=A[valid];means=means[valid]
B=np.array([cv2.GaussianBlur(a,(3,3),.65) for a in A]).reshape(len(A),-1)
norm=(B*B).sum(axis=1)
positions=[];patches=[]
for y in range(0,HEIGHT-CH+1,CH):
 for x in range(0,WIDTH-CW+1,CW):
  patch=S[y:y+CH,x:x+CW]
  if patch.mean()<.018:continue
  positions.append((x,y));patches.append(patch*.63)
P=np.array(patches);target=np.array([cv2.GaussianBlur(a,(3,3),.65) for a in P]).reshape(len(P),-1)
coeff=np.clip(P.mean(axis=(1,2))[:,None]/means[None,:],0,1)
errors=coeff**2*norm[None,:]-2*coeff*(target@B.T)+(target*target).sum(axis=1)[:,None]
ranked=np.argsort(errors,axis=1)
chosen=ranked[:,0].copy()
# Keep edges source-matched; vary similarly fitting glyphs on flat skin/hair.
for i,(x,y) in enumerate(positions):
 if P[i].var()<.0005:
  candidates=ranked[i,:4]
  allowed=candidates[errors[i,candidates]<=errors[i,candidates[0]]*1.40+.002]
  chosen[i]=allowed[((x//CW)*17+(y//CH)*29)%len(allowed)]
out=np.zeros((HEIGHT,WIDTH),np.float32)
for i,(x,y) in enumerate(positions):out[y:y+CH,x:x+CW]=A[chosen[i]]*coeff[i,chosen[i]]
Image.fromarray(np.round(np.clip(out,0,1)*255).astype('uint8')).save(ROOT/'assets/portrait-ascii.png',optimize=True)
print('One unblended glyph per cell:',len(positions),'glyphs; cells:',CW,'x',CH)
