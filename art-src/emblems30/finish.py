# Crop, dark sticker outline on the 3D pieces, 256px PNG. python3 finish.py RENDERDIR OUTDIR
import sys,cv2,numpy as np,os
SRC,OUT=sys.argv[1:3]; FLAT={'turkey','wildTurkey','dutch200','turkeyBuzzard','club250','triplicate','tenWins','improved','bowlOfWeek'}
KEYS='firstStrike turkey hambone fiveBagger wildTurkey cleanGame dutch200 turkeyBuzzard splitHappens club150 club200 club250 perfect series600 threeFifteen series700 hatTrick triplicate cleanSweep giantKiller comeback heater tenWins strikeMachine rivalry firstChamp mostPoints threeChamp improved completeBreakfast bowlOfWeek milkRun soggy gutterBunny heartbreaker fade bridesmaid lubedUp'.split()
for k in KEYS:
    a=cv2.imread(f'{SRC}/{k}.png',-1)
    if a is None: print('missing',k); continue
    f=a.astype('f4')/255; al=f[...,3]; al=np.where(al<.06,0,al); big=al>(.75 if k in FLAT else .3); ys,xs=np.where(big); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; o=0 if k in FLAT else max(5,int(max(y1-y0,x1-x0)*.014)); S=max(y1-y0,x1-x0)+2*o+(26 if k in FLAT else 10); q=np.zeros((S,S,4),'f4'); cy,cx=(y0+y1)//2,(x0+x1)//2
    for (sy,sx) in [(cy-S//2,cx-S//2)]: Y0,X0=max(0,sy),max(0,sx); Y1,X1=min(f.shape[0],sy+S),min(f.shape[1],sx+S); q[Y0-sy:Y1-sy,X0-sx:X1-sx]=np.dstack([f[Y0:Y1,X0:X1,:3],al[Y0:Y1,X0:X1]])
    A=q[...,3:]
    if o: m=cv2.GaussianBlur(cv2.dilate(A[...,0],cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*o+1,)*2)),(0,0),1.1)[...,None]; ou=A+m*(1-A); q=np.dstack([(q[...,:3]*A+np.array([.13,.05,.06])*m*(1-A))/np.maximum(ou,1e-4),ou])
    p=np.dstack([q[...,:3]*q[...,3:],q[...,3:]]); p=cv2.resize(p,(256,256),interpolation=cv2.INTER_AREA).astype('f4'); p[...,:3]/=np.maximum(p[...,3:],1e-4)
    if not o: g=cv2.GaussianBlur(p[...,:3],(0,0),.8); p[...,:3]=p[...,:3]+.5*(p[...,:3]-g)
    cv2.imwrite(f'{OUT}/b-{k.lower()}.png',(np.clip(p,0,1)*255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
