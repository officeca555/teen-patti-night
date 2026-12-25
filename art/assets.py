import json,os,sys
from PIL import Image
S='/tmp/art/';P='./public/'
def sv(src,dst,q=88,size=None,**k):
    im=Image.open(S+src)
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(P+dst,quality=q,method=6,**k); print(dst,im.size,os.path.getsize(P+dst)//1024,'KB')
for a in [('bl/wide.png','table.webp',84),('bl/tall.png','table-sq.webp',82,(1100,1100)),('bl/hero.png','hero.webp',84,(1920,1080)),('bl/medal.png','medals.webp',88,(2160,240)),('bl/chip.png','chip.webp',88,(120,120)),('deck/deck.png','deck.webp',84,(3120,1344)),('deck/back.png','back.webp',86)]+[('bl/pile%d.png'%i,'pile%d.webp'%i,86) for i in range(4)]: sv(*a)
def solve(A,b):
    n=len(b);M=[r[:]+[x] for r,x in zip(A,b)]
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(M[r][i]));M[i],M[p]=M[p],M[i]
        for r in range(n):
            if r!=i:
                f=M[r][i]/M[i][i];M[r]=[x-f*y for x,y in zip(M[r],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]
cam={}
for k,(ox,sx,oy,sy) in {'wide':(.1,.8,1/6,2/3),'tall':(.1,.8,.1,.8)}.items():
    A=[];b=[]
    for x,y,u,v in json.load(open(S+'bl/%s.json'%k))['pts']:
        X=(u-ox)/sx*100;Y=((1-v)-oy)/sy*100;A+=[[x,y,1,0,0,0,-X*x,-X*y],[0,0,0,x,y,1,-Y*x,-Y*y]];b+=[X,Y]
    cam[k]=[round(q,5) for q in solve(A,b)]
p=P+'ui.js';s=open(p).read()
import re;s=re.sub(r'const CAM=.*?;\n','const CAM='+json.dumps(cam)+';\n',s,count=1);open(p,'w').write(s);print(cam)

im=Image.open(S+'bl/phone.png').resize((900,1800));y=next(y for y in range(1200,1500) if sum(im.getpixel((450,y))[:2])>260)-14
im.crop((0,y,900,1800)).save(P+'rail.webp',quality=82,method=6);im.crop((0,0,900,y-40)).resize((600,int((y-40)*2/3))).save(P+'felt.webp',quality=82,method=6);print('rail from',y)
