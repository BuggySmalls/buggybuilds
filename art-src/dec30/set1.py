from kit import *; import sys
def _stampify(mask,seed=1,wear=.5): return np.clip(mask*(1.05+noise(5,seed=seed)*.13+noise(1.3,seed=seed+1)*.16)-np.clip(noise(26,seed=seed+2)*.35-.25,0,1)*wear,0,1)
def finger(cx,cy,sx,sy,seed,kind=0):   # ridge print from a warped phase field
    x=(xx-cx)/sx; y=(yy-cy)/sy; wob=noise(46,seed=seed)*.10+noise(18,seed=seed+1)*.028
    if kind==0: d=np.sqrt((x*1.18)**2+((y+.12)*.86)**2)+.10*np.arctan2(y+.12,x)/math.pi*1.0
    elif kind==1: d=np.sqrt((x*1.3)**2+np.where(y>-.1,((y+.1)*.42)**2,((y+.1)*1.0)**2))
    else: d=np.sqrt(((x-.18*y)*1.05)**2+np.where(y>0,(y*.55)**2,(y*1.05)**2))+x*.05
    rd=np.sin((d+wob*.55)*2*math.pi*13.5+noise(9,seed=seed+3)*.45); body=np.clip((1.02-np.sqrt((np.abs(x)**2.2)+(np.abs(y)**2.4))+noise(16,seed=seed+4)*.035)*9,0,1)
    ink=np.clip(rd*2.6+.55+noise(3,seed=seed+5)*.55+noise(24,seed=seed+6)*.6,0,1); return ink*body
def topOfTheBox():
    p=clean=paper('EFE6CF',1); p=mix(p,flat('6F8F86'),m(lambda c:(c.set_line_width(2),[(c.move_to(0,y),c.line_to(W,y),c.stroke()) for y in(26,238)]))*.8)
    p=mix(p,flat('6F8F86'),(T('DEPARTMENT OF LANES & RECREATION     ARREST RECORD     DO NOT FOLD     ',30,19,14,'Courier Prime',True,0,2)+T('DEPARTMENT OF LANES & RECREATION     ARREST RECORD     DO NOT FOLD     ',760,19,14,'Courier Prime',True,0,2)+T('CHARGE:  WINNING          PRIORS:  NONE          BAIL:  ONE ROUND',30,257,14,'Courier Prime',True,0,2))*.95)
    bg(mul(p,edge(.10,.14,.08)),'topofthebox')
    l=L(); x0=880; l.over(clean,rect(x0,0,W-x0,H))
    for i,(n,k,s) in enumerate((('R. THUMB',0,3),('R. MIDDLE',1,14),('R. RING',2,31))):
        x=x0+4+i*184; l.over('5E7C74',m(lambda c:(c.set_line_width(3),c.rectangle(x,-4,184,H+8),c.stroke()))); l.over('5E7C74',T(n,x+10,20,17,'Courier Prime',True,0,1)); l.over('15161C',finger(x+92+(-6,4,2)[i],146+(4,-3,2)[i],72+(8,0,0)[i],106,s,k),.93)
    l.shade(edge(.10,.14,.0)); l.save('topofthebox-r',x0,W)
def cork(seed=4):
    a=noise(3.2,seed=seed); b=noise(7,seed=seed+1); c_=noise(2,seed=seed+2); t=np.clip(.5+a*.22+b*.2,0,1); p=grad([(0,'8A5A30'),(.35,'B07C48'),(.7,'C99A62'),(1,'DDB681')],t); p=mix(p,flat('4A2C14'),np.clip((noise(4.2,3,seed+3)-1.25)*2.5,0,1)); d,_=light(blur(a+b,.6)*.5,1); return mul(p,.6+.4*np.clip(d,.3,1.6))
def yarn(l,pts,col='B3121E',wd=6,seed=2):
    path=lambda c:(c.move_to(*pts[0]),[c.curve_to(*q) for q in pts[1:]],c.stroke()); mk=m(lambda c:(c.set_line_width(wd),path(c))); l.shadow(mk,3,7,3.5,.55)
    tw=.5+.5*np.sin((xx*.9+yy*1.6)*1.15); core=m(lambda c:(c.set_line_width(wd*.45),path(c))); fuzz=np.clip(blur(mk,1.6)*1.2+noise(1,seed=seed)*.25*blur(mk,1.4)-.35,0,1); l.over(C(col)*.8,fuzz,.5); l.over(mul(flat(col),(.55+.6*tw)*(1+.35*blur(core,.8))),mk)
def pushpin(l,x,y,col='E8E4DA',r=11):
    l.shadow(m(lambda c:(c.arc(x+3,y+5,r,0,7),c.fill())),4,8,4,.6)
    for q,s in((1,.72),(.66,1.0)): d=np.sqrt((xx-x+(.66-q)*0)**2+(yy-y)**2)/(r*q); mk=np.clip((1-d)*r*q*1.2,0,1); l.over(mul(flat(col),s*(1.05-.45*np.clip(((xx-x)+(yy-y))/(r*2)+.35,0,1))),mk)
    l.over('FFFFFF',np.clip(1-np.hypot(xx-x+3.2,yy-y+3.6)/3,0,1),.9)
def polaroid(l,cx,cy,deg,seed,night=False):
    g=lambda c:(rot(c,cx,cy,deg)); fr=m(lambda c:(g(c),rr(c,-82,-98,164,196,3),c.fill())); im=m(lambda c:(g(c),c.rectangle(-69,-84,138,138),c.fill())); l.shadow(fr,5,8,7,.6); l.over(paper('F1EDE2',seed),fr)
    a=math.radians(deg); X=(xx-cx)*math.cos(a)+(yy-cy)*math.sin(a); Y=-(xx-cx)*math.sin(a)+(yy-cy)*math.cos(a); v=np.exp(-(X**2+(Y+10)**2)/5200)
    sc=grad([(0,'140F12'),(.5,'5A3E28'),(1,'D9B27A')],np.clip(v*.85*(Y>8)+v*.28*(Y<=8)+noise(1,seed=seed)*.03,0,1)); l.over(sc,im)
    spr(l,'pin_down' if seed%2 else 'pin_down',cx+(6 if seed%2 else -4),cy+16,46 if seed%2 else 50,deg+(8 if seed%2 else -14),flip=seed%2==0,sh=(2,5,3,.8),bright=.95); l.over('F2C230',m(lambda c:(g(c),c.move_to(34,46),c.line_to(56,46),c.line_to(50,18),c.line_to(40,18),c.close_path(),c.fill()))); l.over('111111',m(lambda c:(g(c),text(c,'1' if seed%2 else '2',45,42,22,'Anton',False,.5))))
def secondHelping():
    p=mul(cork(),edge(.4,.35,.2)); bg(p,'secondhelping'); l=L(); yarn(l,[(940,40),(1040,95,1090,120,1128,52)]); polaroid(l,1168,146,-7,3); polaroid(l,1336,136,6,8); yarn(l,[(1150,46),(1200,90,1290,84,1352,44)]); pushpin(l,1150,44,'F2C230'); pushpin(l,1352,42,'F2C230'); l.save('secondhelping-r',1040,W)
    l=L(); yarn(l,[(-10,210),(20,190,40,120,52,60)]); yarn(l,[(52,60),(80,40,110,20,150,-12)]); pushpin(l,52,58,'E8E4DA',13); l.save('secondhelping-l',0,120)
def gilt(mask,seed=1): 
    d,s=light(blur(mask,.8)*2.2,1,pw=10); t=np.clip(.55+(d-1)*.6+noise(30,seed=seed)*.12+noise(1.2,seed=seed+1)*.10,0,1); return grad([(0,'5A3A0C'),(.45,'C08A2A'),(.75,'EBC469'),(1,'FFF2C4')],t),np.clip(mask*(1.1+noise(2,seed=seed+3)*.18-np.clip(noise(14,seed=seed+4)-1.5,0,1)),0,1)
def photoFinish():
    a,sp,_=leather('A3232A',3,.8,5); a=add(a,sp*.10); rules=m(lambda c:(c.set_line_width(5),c.move_to(0,30),c.line_to(W,30),c.move_to(0,234),c.line_to(W,234),c.stroke(),c.set_line_width(2),c.move_to(0,42),c.line_to(W,42),c.move_to(0,222),c.line_to(W,222),c.stroke())); g,gm=gilt(rules); a=mix(a,g,gm); cyl=.42+.62*np.sin(np.clip(yy/H,0,1)*math.pi)**.6+.10*np.exp(-((yy-74)/26)**2); bg(mul(a,cyl),'photofinish')
    calf,sp2,_=leather('B98A55',9,.6,4); calf=mul(add(calf,sp2*.08),1+fbm(60,5,4)*.10)
    def band(x,wd=42): t=np.clip(1-((xx-x)/(wd/2))**2,0,1); return np.sqrt(t)*wd*.34
    for name,x0,x1,bands in(('photofinish-l',0,96,(62,)),('photofinish-r',1080,W,(1122,1398))):
        l=L(); l.over(calf,rect(x0,0,x1-x0,H)); ht=sum(band(b) for b in bands); d,s=light(blur(ht,1),1,lx=-.8,ly=-.2); l.shade(np.clip(.35+.65*d,.2,1.7)); l.glow(s*.12)
        for b in bands:
            for o in(-30,30): g,gm=gilt(rect(b+o-2,0,4,H),b); l.over(g,gm,.9)
        if x1==W:
            k,ks,_=leather('201A1C',12,.7,5); lb=rect(1160,0,200,H); l.over(add(k,ks*.12),lb); g,gm=gilt(np.clip(T('VOL.',1260,92,50,'Playfair Display',True,.5,4)+T('300',1260,176,84,'Playfair Display',True,.5,2)+m(lambda c:(c.set_line_width(4),[(c.move_to(1172,y),c.line_to(1348,y),c.stroke()) for y in(32,232)],c.set_line_width(2),[(c.move_to(1172,y),c.line_to(1348,y),c.stroke()) for y in(42,222)])),0,1),7); l.over(g,gm)
        l.shade(cyl); l.save(name,x0,x1)
def sealedDna():
    r=np.random.default_rng(8); t=np.zeros((h,w),'f4'); nl=22
    for i in range(nl):
        cx=(i+.5)*W/nl
        for y,s in [(y,r.uniform(.35,1)) for y in list(r.uniform(6,84,7))+list(r.uniform(180,258,7))]+[(r.uniform(96,170),.10) for _ in range(2)]:
            t+=s*np.exp(-(np.abs((xx-cx)/(W/nl*.36))**6))*np.exp(-((yy-y-((xx-cx)/30)**2*.9)/r.uniform(1.7,4.6))**2)
    t=np.clip(blur(t,.7),0,1.15); p=grad([(0,'B9CBD6'),(.5,'DCE8EC'),(1,'B4C8D4')]); p=mul(p,1+noise(1,seed=4)*.02+fbm(120,6,3)*.03); p=mix(p,flat('12202E'),np.clip(t,0,1)*.92); bg(mul(p,edge(.35,.35,.2,16)),'sealeddna')
    l=L(); x0=1150; band=rect(x0+16,-6,230,H+12); cr=blur(noise(28,60,3)*.9+noise(9,30,5)*.35,1.5); d,s=light(cr*1.6,1,lx=-.8,ly=-.3,pw=30); l.shadow(band,-2,3,7,.6); l.over(mul(flat('C9141C'),np.clip(.55+.45*d,.3,1.4)),band); l.glow(s*.5)
    tx=np.clip(m(lambda c:(rot(c,x0+131,H/2,-90),text(c,'SEALED',0,-8,92,'Anton',False,.5,3),text(c,'EVIDENCE · DO NOT OPEN',0,54,25,'Anton',False,.5,3),text(c,'EVIDENCE · DO NOT OPEN',0,-94,25,'Anton',False,.5,3))),0,1); l.over(mul(flat('F7F1E6'),np.clip(.6+.4*d,.4,1.2)),tx); l.shade(edge(.2,.2,0,16)); l.save('sealeddna-r',x0,W)
def taxExempt():
    p=grad([(0,'F9F4E2'),(.5,'FFFDF4'),(1,'EDE3C6')]); p=mul(p,1+fbm(200,3,3)*.03); tr=m(lambda c:(c.set_line_width(3),[(c.move_to(0,y),c.line_to(W,y),c.stroke()) for y in(20,96,168,244)])); p=mix(p,flat('8A8268'),tr*.35); p=mix(p,flat('FFFFFF'),np.roll(tr,3*S,0)*.7)
    fr=np.clip(rect(0,0,W,12)+rect(0,H-12,W,12),0,1); d,_=light(blur(fr,2)*6,1); p=mix(p,mul(flat('3A3128'),np.clip(d,.5,1.8)),fr); p=mul(p,1-.35*blur(fr,7)*(1-fr)); bg(p,'taxexempt')
    l=L(); x0=1110; X=x0+168; pan=rect(x0+8,0,W-x0-8,H); l.shadow(pan,-4,0,8,.55); l.over(mul(mul(flat('141A3A'),1+.25*np.sin(yy/264*math.pi)),1+noise(1,seed=3)*.05),pan)
    def tube(fn,col,wd=6): q=m(lambda c:(c.set_line_width(wd),fn(c))); l.shadow(q,5,8,2,.6); l.glow(blur(q,16)*1.5+blur(q,5)*.55,col,pan); l.over(C(col),q); l.over('FFFFFF',blur(m(lambda c:(c.set_line_width(wd*.42),fn(c))),.6),.92)
    tube(lambda c:(c.move_to(X-62,194),c.line_to(X-62,124),c.line_to(X,62),c.line_to(X+62,124),c.line_to(X+62,194),c.close_path(),c.stroke()),(1,.80,.42)); tube(lambda c:(c.move_to(X-16,194),c.line_to(X-16,164),c.arc(X,164,16,math.pi,0),c.line_to(X+16,194),c.stroke()),(1,.80,.42)); tube(lambda c:(c.move_to(X,12),c.line_to(X,54),c.move_to(X-14,26),c.line_to(X+14,26),c.stroke()),(1,.35,.32)); tube(lambda c:(text(c,'CASH ONLY',X,240,37,'Barlow Condensed',False,.5,6)),(.45,.92,1.),1)
    fr2=np.clip(fr+rect(x0+4,0,10,H),0,1)*np.clip(pan+rect(x0+4,0,10,H),0,1); l.over(mul(flat('3A3128'),np.clip(light(blur(fr2,2)*6,1)[0],.5,1.8)),fr2); l.save('taxexempt-r',x0,W)
def birthdayCard():
    p=paper('DDE8D4',5); guil=np.sin(yy*.9+6*np.sin(xx*.045))*np.sin(yy*.5-5*np.sin(xx*.06+1)); p=mix(p,flat('A9C4A2'),np.clip(guil*2-1.0,0,1)*.55); ln=m(lambda c:(c.set_line_width(3),[(c.move_to(0,y),c.line_to(W,y),c.stroke()) for y in(34,228)],c.set_line_width(1.4),[(c.move_to(x,0),c.line_to(x,34),c.move_to(x,228),c.line_to(x,H),c.stroke()) for x in range(90,W,150)])); lab=sum(T(t,96+i*150,14,11.5,'Liberation Sans Narrow') for i,t in enumerate(('1  Candles, taxable','2  Cake (see Pub. 9)','3  Gifts over $5','4  Age claimed','5  Wishes withheld','6  Balloons, net','7  Party, joint filers','8  Cards received'))); val=sum(T(t,232+i*150,30,15,'Courier Prime',True,1) for i,t in enumerate(('0.00','1 slice','NONE','29 again','ALL','-4','no','1'))); p=mix(p,flat('23402E'),np.clip(ln+lab+val,0,1)*.85); p=mix(p,flat('23402E'),T('UNDER PENALTY OF PERJURY, BLOW OUT THE CANDLES        KEEP A COPY FOR YOUR RECORDS        PAGE 1 OF 40',104,251,15,'Liberation Sans Narrow',True,0,1)*.85)
    r=np.random.default_rng(5); l=L(); cols=('E63946','F4C430','2A9DF4','F27AB0','3DBE6C','F28C28')
    def conf(l,x,y,seed):
        q=np.random.default_rng(seed); a,b=q.uniform(12,22),q.uniform(6,10); an=q.uniform(0,180); mk=m(lambda c:(rot(c,x,y,an),c.move_to(-a,-b),c.curve_to(-a/3,-b-6,a/3,-b+6,a,-b),c.line_to(a,b),c.curve_to(a/3,b+6,-a/3,b-6,-a,b),c.close_path(),c.fill())); l.shadow(mk,3,5,2.5,.45); l.over(mul(flat(cols[seed%6]),1+.25*np.sin((xx-x)*.25+seed)),mk)
    b=L(); [conf(b,r.uniform(100,1000),(r.uniform(4,30) if i%2 else r.uniform(234,262)),i) for i in range(14)]; bg(mul(b.on(p),edge(.06,.1,.05)),'birthdaycard')
    x0=1060; st=m(lambda c:(rot(c,1262,134,-9),c.set_line_width(7),rr(c,-168,-84,336,168,16),c.stroke(),c.set_line_width(2.5),rr(c,-156,-72,312,144,10),c.stroke(),text(c,'MANY HAPPY',0,-9,43,'Bevan',False,.5,0),text(c,'RETURNS',0,49,53,'Bevan',False,.5,4))); l.over('C3172B',stampify(st,4),.9); [conf(l,*q) for q in((1090,40,21),(1118,214,22),(1420,60,25),(1406,228,24),(1240,18,26),(1290,250,27))]; l.save('birthdaycard-r',x0,W)
def fourStates():
    face=grad([(0,'F7F3E8'),(.55,'FBE7C0'),(1,'F2A65A')]); sun=np.exp(-((yy-264)/60)**2); face=mix(face,flat('E8663A'),sun*.5); rim=rect(14,14,W-28,H-28,26); inner=rect(30,30,W-60,H-60,18); ht=blur(rim-inner,3)*9; d,s=light(ht,1,pw=40); sc=np.clip(noise(120,1.2,7)-2.1,0,1)*.5; p=mul(face,np.clip(.5+.5*d,.3,1.5)); p=mul(p,1+noise(1,seed=2)*.015); p=mix(p,flat('9B9486'),sc); p=add(p,s*.25-.02); p=mix(p,flat('16335F'),(rim-inner)*.72); bg(p,'fourstates')
    def bolt(l,x,y): 
        mk=m(lambda c:(c.arc(x,y,15,0,7),c.fill())); l.shadow(mk,2,4,3,.6); dd=np.hypot(xx-x,yy-y); a,b=light(np.sqrt(np.clip(225-dd**2,0,None))*.5-m(lambda c:(rot(c,x,y,35),c.rectangle(-13,-2,26,4),c.fill()))*2,1); l.over(mul(flat('A9ABAE'),np.clip(a*.8,.15,1.8)),mk); l.glow(b*.5,mask=mk)
    l=L(); [bolt(l,44,y) for y in(56,208)]; l.save('fourstates-l',0,90)
    l=L(); x0=1096; [bolt(l,1396,y) for y in(56,208)]
    for i,(st,c1,c2,n) in enumerate((('NEVADA','C9CED6','1C3A73','NV'),('DELAWARE','14284F','E9B93A','DE'),('FLORIDA','F6EFE0','D9532C','FL'),('OHIO','E9F0F6','B3121E','OH'))):
        x=x0+8+(i%2)*138; y=26+(i//2)*110; mk=rect(x,y,128,98,8); l.shadow(mk,1,2,2,.4); l.over(c1,mk); l.over(c2,np.clip(T(n,x+64,y+68,58,'Barlow Condensed',True,.5,2)+T(st,x+64,y+18,15,'Barlow Condensed',True,.5,2)+T('CH. 7 · FILED',x+64,y+90,14,'Barlow Condensed',True,.5,1),0,1)); v=m(lambda c:(rot(c,x+64,y+52,-20),c.set_line_width(4),rr(c,-56,-19,112,38,4),c.stroke(),text(c,'VOID',0,14,38,'Anton',False,.5,5))); l.over('D3141C',stampify(v,20+i,.3),.88)
    l.save('fourstates-r',x0,W)
def paidMyDues():
    p=paper('F3B9C4',6,.014,.03); ln=m(lambda c:(c.set_line_width(2),[(c.move_to(0,y),c.line_to(W,y),c.stroke()) for y in(44,220)])); p=mix(p,flat('8E3A55'),ln*.7); p=mix(p,flat('8E3A55'),np.clip(T('LEAGUE DUES RECEIPT',96,30,22,'Oswald',True,0,3)+T('CUSTOMER COPY   ·   NOT TRANSFERABLE   ·   NOT YOUR HOUSE EITHER',96,250,17,'Oswald',False,0,2),0,1)*.9); p=mix(p,flat('2B2F6E'),np.clip(T('REC’D FROM:  TODD',560,31,24,'Courier Prime',True,0,1)+T('FOR:  HIM, AGAIN',880,31,24,'Courier Prime',True,0,1),0,1)*.72*(1+noise(2,seed=5)*.12)); bg(mul(p,edge(.06,.1,.05)),'paidmydues')
    l=L(); hl=m(lambda c:[(c.arc(26,y,8,0,7),c.fill()) for y in range(22,H,44)]); l.over('5A1F33',hl); l.shadow(hl,1.5,2,1.5,.3); l.over('8E3A55',m(lambda c:(c.set_dash([9,7]),c.set_line_width(2),c.move_to(58,0),c.line_to(58,H),c.stroke())),.7); l.save('paidmydues-l',0,70)
    l=L(); x0=1070; l.over('B3121E',T('No. 000417',1424,33,27,'Courier Prime',True,1,1)); st=m(lambda c:(rot(c,1262,142,-10),c.set_line_width(9),rr(c,-152,-72,304,144,12),c.stroke(),text(c,'PAID',0,52,146,'Anton',False,.5,10))); l.over('2B3FA8',stampify(st,3,.7),.88); l.save('paidmydues-r',x0,W)
if __name__=='__main__':
    for k in sys.argv[1:]: globals()[k](); print(k)
