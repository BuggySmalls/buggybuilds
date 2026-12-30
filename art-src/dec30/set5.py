from kit import *; import sys
from set2 import asphalt
from set4 import fur
def sat(im,k): g=im.mean(-1,keepdims=True); return np.clip(g+(im-g)*k,0,1)
def sspr(l,name,cx,cy,ht,k=1.4,**kw): t=L(); mk=spr(t,name,cx,cy,ht,**{**kw,'sh':None}); c=sat(t.c/np.maximum(t.a[...,None],1e-3),k); sh=kw.get('sh',(4,6,5,.55)); (l.shadow(mk,*sh) if sh else 0); l.over(c,mk); return mk
def jackpot():
    p=mul(grad([(0,'7A0A12'),(.5,'B3141E'),(1,'6A0810')]),1+noise(1,seed=2)*.02); th=np.arctan2(yy-132,(xx-720)/5.4); p=add(p,np.clip(np.sin(th*20)*4,0,1)*.045,(1,.6,.3)); tr=np.clip(rect(0,0,W,34)+rect(0,H-34,W,34),0,1); p=mix(p,gold(blur(tr,4)*14),tr); p=mul(p,1-.4*blur(tr,5)*(1-tr))
    bul=np.zeros((h,w),'f4'); 
    for i in range(48): 
        for y,o in((17,0),(H-17,0)): x=i*30+15; on=1 if (i%3) else .35; dd=np.hypot(xx-x,yy-y); mk=np.clip((9.5-dd)*1.2,0,1); p=mix(p,mix(flat('C98A3A'),flat('FFF6CC'),np.clip(1.1-dd/11,0,1)*on),mk); bul+=np.exp(-(dd/15)**2)*.30*on
    bg(add(p,bul,(1,.72,.30)),'jackpot',86)
    l=L(); x0=984; fr=rect(x0,0,W-x0,H); ht=blur(fr,3)*10; wn=[(x0+18+i*146,22,134,220) for i in range(3)]; win=np.clip(sum(rect(*q,10) for q in wn),0,1); ht=ht-blur(win,2.2)*13; l.shadow(fr,-6,0,9,.6); l.over(chrome(ht,1,lz=.8)*.92,np.clip(fr-win,0,1))
    cy_=np.clip(1-((yy-132)/124)**2,0,1)**.5
    for q in wn: l.over(mul(grad([(0,'E9E2D0'),(.5,'FFFDF6'),(1,'E9E2D0')]),.22+.80*cy_),rect(*q,10))
    for i,q in enumerate(wn): t=L(); [spr(t,'cherry',q[0]+67,y,ht_,sh=(3,5,4,.35),flip=i==1) for y,ht_ in((132,128),(-10,104),(274,104))]; mk=t.a*rect(*q,10); l.over(mul(np.clip(t.c/np.maximum(t.a[...,None],1e-3),0,1),.30+.78*cy_),mk)
    pay=rect(x0+12,129,W-x0-24,6)*win; l.shadow(pay,0,3,2,.5); l.over('E0141E',pay,.85); ins=np.clip(blur(1-win,7)*1.3,0,1)*win; l.over('000000',ins,.55); gls=np.exp(-((yy-62)/16)**2)*win*.20; l.glow(gls); l.save('jackpot-r',x0-14,W)
def cruiseControl():
    r=np.random.default_rng(4); ht=np.zeros((h,w),'f4')
    for i in range(46): a=r.uniform(0,math.pi); x,y=r.uniform(0,W),r.uniform(0,H); d=(xx-x)*math.cos(a)+(yy-y)*math.sin(a); e=np.exp(-(np.hypot(xx-x,yy-y)/r.uniform(90,260))**2); ht+=np.tanh(d/r.uniform(5,14))*e*r.uniform(1.5,4.2)
    d,s=light(blur(ht,1)+noise(1.2,seed=3)*.10,1,lz=.8); p=mul(mix(flat('B98A56'),flat('C99C68'),np.clip(fbm(200,5)*.4+.5,0,1)),np.clip(.42+.58*d,.45,1.35)); fib=noise(16,1.0,8)*.03; p=mul(p,1+fib+noise(1,seed=9)*.03); zz=10+7*np.abs(((xx/9)%2)-1); cut=np.clip((yy-zz)*1.2,0,1); p=mix(mul(flat('6E4A28'),1+noise(2,seed=4)*.05),p,cut); p=mul(p,1-.35*np.exp(-np.clip(yy-zz,0,99)/5)); st=np.exp(-((np.hypot((xx-1010)/90,(yy-212)/52)+fbm(70,14)*.10)**2)**2); p=mul(p,1-.30*st); bg(p,'cruisecontrol')
    l=L(); l.over('2A1808',np.exp(-(((xx-1276)/160)**2+((yy-236)/14)**2)),.7); sspr(l,'sandwich',1262,126,218,1.35,sh=(6,8,8,.5),bright=1.06); l.save('cruisecontrol-r',1080,W)
def grandpa():
    def pl(u,c1,wd,sp): t=u%sp; return np.clip(1-np.abs(t-sp/2)/(wd/2),0,1)>0
    base=flat('7A2E14'); P=144; vx=xx%P; vy=yy%132; 
    def band(v,a,b): return ((v>=a)&(v<b)).astype('f4')
    tw=.5+.5*np.sign(np.sin((xx+yy)*2.1)); c=base.copy()
    for a,b,col in((10,58,'C9772A'),(66,74,'F1DDB0'),(86,92,'2E3A1C'),(104,138,'4A1E10')): X=band(vx,a,b); Y=band(vy,a*.92,b*.92); c=mix(c,flat(col),X*(.42+.4*tw)*.8); c=mix(c,flat(col),Y*(.42+.4*(1-tw))*.8)
    c=mul(c,1+noise(1.2,seed=2)*.08+np.sin(xx*2.4)*.04+np.sin(yy*2.4)*.04); p=mul(c,1-.38*np.exp(-((yy-132)/84)**2)); bg(p,'grandpa',86)
    l=L(); 
    st=np.clip((1.0-np.hypot((xx-1090)/86,(yy-196)/52)+fbm(56,31)*.20)*5,0,1); eg=np.clip(st-blur(st,5),0,1); l.over('3E0512',st*.62+eg*.35); dr=np.clip(sum(disc(x,y,q) for x,y,q in((1012,110,6),(1036,82,3.5),(1000,150,4),(1068,120,5),(1150,250,6))),0,1); l.over('3E0512',dr,.75)
    cx,cy=1300,132; dd=np.hypot(xx-cx,yy-cy); pl_=disc(cx,cy,150); ht=np.interp(dd,[0,88,98,104,140,150],[0,0,2,5,12,9]).astype('f4'); d,s=light(blur(ht,1.5)*1.3,1); l.shadow(pl_,8,12,12,.65); l.over(mul(flat('F6F1E6'),np.clip(.35+.65*d,.4,1.12)),pl_); l.over('8E5A1E',np.clip(1-np.abs(dd-138)/2.0,0,1),.8); l.over('8E5A1E',np.clip(1-np.abs(dd-131)/1.0,0,1),.8)
    for a in np.linspace(0,2*math.pi,25)[:-1]: l.over('B5651D',m(lambda c:(c.save(),c.translate(cx+119*math.cos(a),cy+119*math.sin(a)),c.rotate(a+1.1),c.scale(1,.45),c.arc(0,0,8.5,0,7),c.restore(),c.fill())),.75)
    l.glow(s*.30,mask=pl_); cd=m(lambda c:(rot(c,cx-2,cy+4,-6),c.rectangle(-86,-44,172,88),c.fill())); l.shadow(cd,4,8,6,.5); fold=np.clip(((yy-cy-4)*math.cos(math.radians(-6))-(xx-cx)*math.sin(math.radians(-6))+44)/14,0,1); l.over(mul(paper('FBF6EA',6),.82+.18*fold),cd); l.over('4A1E10',m(lambda c:(rot(c,cx-2,cy+4,-6),text(c,'GRANDPA',0,14,34,'Playfair Display SC',True,.5,1)))); l.over('B3121E',m(lambda c:(rot(c,cx-2,cy+4,-6),c.set_line_width(7),c.move_to(-80,8),c.curve_to(-30,-4,30,14,80,-2),c.stroke())),.9)
    fk=m(lambda c:(rot(c,1066,120,-13),[(rr(c,x,-116,5.4,66,2.6),c.fill()) for x in(-19,-9.3,.5,10.3,)],c.move_to(-19,-58),c.line_to(15.7,-58),c.curve_to(16,-30,4,-22,3,-6),c.line_to(6,112),c.curve_to(6,122,-10,122,-10,112),c.line_to(-7,-6),c.curve_to(-8,-22,-19.5,-30,-19,-58),c.fill())); l.shadow(fk,5,8,5,.7); q=blur(fk,2.4)*13; l.over(chrome(q,1),fk); l.glow(light(q,1,pw=40)[1]*.5,mask=fk); l.save('grandpa-r',976,W)
def splitFan():
    T_=66; p=mul(flat('CFE0D6'),1+fbm(240,3,3)*.03); gx=np.minimum(xx%T_,T_-xx%T_); gy=np.minimum((yy+0)%T_,T_-(yy)%T_); g=np.minimum(gx,gy); idx=np.floor(xx/T_)*7+np.floor(yy/T_)*13; p=mul(p,1+np.sin(idx*5.3)*.03); d,s=light(-np.exp(-(g/3.2)**2)*4,1); p=mul(p,np.clip(.35+.65*d,.4,1.2)); p=mix(p,flat('9AA89E'),np.clip(1.6-g,0,1)*.8); p=add(p,np.clip(1-np.hypot((xx%T_-18)/18,(yy%T_-16)/9),0,1)*.09); bg(mul(p,edge(.1,.18,.05)),'splitfan',86)
    l=L(); r=np.random.default_rng(9); fx,fy=1330,112; a=np.arctan2(yy-fy,xx-fx); rad=np.hypot(xx-fx,yy-fy); sp=np.zeros((h,w),'f4')
    def blob(c,x,y,q,ang,el): c.save(); c.translate(x,y); c.rotate(ang); c.scale(el,1); c.arc(0,0,q,0,7); c.restore(); c.fill()
    def fling(c):
        for i in range(150): an=r.normal(math.pi,.62); R_=96+r.exponential(120); x,y=fx+R_*math.cos(an),fy+R_*math.sin(an); q=r.exponential(4.2)+1.6; q=min(q,19)*(1.25-min(R_,520)/640); blob(c,x,y,max(q,1.2),an,1+r.uniform(.2,2.4))
        for i in range(26): an=math.pi+(i-13)*.082+r.normal(0,.02); R0=90; R1=R0+r.uniform(40,250); w0=r.uniform(3,10); c.move_to(fx+R0*math.cos(an-.05),fy+R0*math.sin(an-.05)); c.line_to(fx+R1*math.cos(an),fy+R1*math.sin(an)); c.line_to(fx+R0*math.cos(an+.05),fy+R0*math.sin(an+.05)); c.close_path(); c.fill(); blob(c,fx+R1*math.cos(an),fy+R1*math.sin(an),w0*.8,an,1.7)
    sp=m(fling); sp=np.clip((blur(sp,1.6)-.42)*5,0,1); hh=blur(sp,1.6)*6+blur(sp,4)*7; d,s=light(hh,1,pw=26); l.shadow(sp,2,4,2.5,.45); l.over(mul(mix(flat('3A1E0C'),flat('6A3A18'),np.clip(fbm(40,8)*.5+.5,0,1)),np.clip(.35+.65*d,.2,1.8)),sp); l.glow(s*.85,(1,.95,.85),sp); sspr(l,'fan',fx,134,262,1.25,sh=(-10,8,9,.45),bright=1.1)
    ov=m(lambda c:[blob(c,fx+r.normal(-20,48),fy+r.normal(0,46),r.uniform(2,7),r.uniform(0,3),1.4) for _ in range(16)]); hh=blur(ov,1.4)*6; d,s=light(hh,1); l.over(mul(flat('4E2A10'),np.clip(.35+.65*d,.2,1.8)),ov); l.glow(s*.8,mask=ov); l.save('splitfan-r',960,W)
def duckMoney():
    p=paper('DCE3C6',4,.014,.03); ln=np.zeros((h,w),'f4'); ln+=sum(rect(0,y,W,1.6) for y in range(24,H,30)); p=mix(p,flat('6E9A86'),np.clip(ln,0,1)*.75); 
    for x in(70,76,520,526,820,826): p=mix(p,flat('B8434A'),rect(x,0,1.8,H)*.8)
    r=np.random.default_rng(3); rows=m(lambda c:[(text(c,t,92,y,18,'Courier Prime',True),text(c,v,508,y,18,'Courier Prime',True,1)) for t,v,y in(('PRINCIPAL','40.00',20),('BREAD, 1 LOAF','3.50',50),('VIG (WEEKLY)','20.00',230),('BREAD, AGAIN','3.50',258))]+[(text(c,t,840,y,18,'Courier Prime',True)) for t,y in(('PAST DUE',20),('PAST DUE',50),('HE KNOWS WHERE YOU BOWL',258))]); p=mix(p,flat('26304A'),rows*.72)
    def foot(c,x,y,a,k): c.save(); c.translate(x,y); c.rotate(math.radians(a)); c.scale(k,k); c.move_to(-3,18); c.line_to(-24,-14); c.curve_to(-26,-20,-20,-23,-17,-18); c.curve_to(-12,-13,-8,-14,-3.5,-25); c.curve_to(-2,-32,2,-32,3.5,-25); c.curve_to(8,-14,12,-13,17,-18); c.curve_to(20,-23,26,-20,24,-14); c.line_to(3,18); c.curve_to(2,23,-2,23,-3,18); c.close_path(); c.fill(); c.restore()
    tr=m(lambda c:[foot(c,40+i*58,212+(15 if i%2 else -13)+6*math.sin(i*.6),90+(9 if i%2 else -9),.86) for i in range(20)]); tr=np.clip(tr*(1.02+noise(2,seed=8)*.22)-np.clip(noise(12,seed=9)-1.0,0,1)*.5,0,1); p=mix(p,flat('4A2C16'),tr*.62); lamp=np.exp(-(((xx-1240)/560)**2+((yy-60)/240)**2)); bg(mul(p,.50+.62*lamp),'duckmoney',86)
    l=L(); x0=1010
    for i,(bx,by,a) in enumerate(((1296,236,1),(1284,218,-2),(1300,200,1.5))): q=m(lambda c:(rot(c,bx,by,a),c.rectangle(-124,-11,248,22),c.fill())); l.shadow(q,7,8,6,.6); ed=1+np.sin(yy*2.6+noise(200,3,i)*1.2)*.16; l.over(mul(mul(flat('9DB78E'),ed),.62+.5*np.exp(-((xx-1210)/120)**2)),q); st=m(lambda c:(rot(c,bx,by,a),c.rectangle(-24,-12,48,24),c.fill())); l.over('D9C88A',st,.95)
    sspr(l,'duck',1290,102,186,2.1,sh=(20,10,12,.55),bright=1.08); l.save('duckmoney-r',1100,W)
def scene(src,name,x0,fe=70,k=1.0,gam=1.0,sa=1.1,dark=None,grade=None):
    a=cv2.imread(SPR+src+'.png')[...,:3][...,::-1].astype('f4')/255; a=cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC); a=sat(np.clip(a*k,0,1)**gam,sa); a=mul(a,dark if dark is not None else 1); a=a*grade if grade is not None else a; bg(cv2.resize(a[:,:int((x0-30)*S)],(w,h),interpolation=cv2.INTER_CUBIC),name,86); l=L(); l.over(a,np.clip((xx-x0)/fe,0,1)); l.save(name+'-r',x0,W); return a
def theClimb(): scene('s_stairs','theclimb',980,60,1.25,.95,1.1)
def threeHoles(): scene('s_holes','threeholes',770,60,1.0,1.0,1.05)
def pinCollector(): scene('s_cemetery','pincollector',800,90,1.12,1.42,1.45,None,grad([(0,'5E7396'),(.28,'C9A08C'),(.42,'FFD2A0'),(.6,'DDE0C8'),(1,'A9BBA0')])*1.18)
if __name__=='__main__':
    for k in sys.argv[1:]: globals()[k](); print(k)
