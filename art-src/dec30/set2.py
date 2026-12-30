from kit import *; import sys
def gutterMayor():
    q=lambda x,y,a:m(lambda c:None)
    dia=m(lambda c:[(c.save(),rot(c,i*46+(23 if r%2 else 0),y,45 if (i+r)%2 else -45),rr(c,-17,-5,34,10,5),c.fill(),c.restore()) for r,y in enumerate((22,50,214,242)) for i in range(-1,33)]); rib=np.clip(rect(0,70,W,7)+rect(0,187,W,7),0,1)
    ht=blur(dia,1.4)*4.2+blur(rib,1.6)*5+noise(2.2,seed=2)*.13+noise(9,seed=3)*.16; d,s=light(ht,1,pw=16); base=mix(flat('33383D'),flat('5A4032'),np.clip(fbm(70,8)*.35+.1,0,.55)); wet=np.clip(fbm(130,4,4)*.6+.4,0,1); p=mul(base,np.clip(.25+.75*d,.1,2.0)); p=add(p,s*(.25+.55*wet),(.75,.88,1)); bg(mul(p,edge(.25,.3,.15)),'guttermayor')
    l=L(); x0=1080; fr=rect(x0,0,W-x0,H); l.over('050607',fr); cx,cy=x0+186,150; r=112; dd=np.hypot(xx-cx,yy-cy); nz=dome(dd,r)/r; ball=np.clip((r-dd)*1.2,0,1); nx,ny=(xx-cx)/r,(yy-cy)/r; df=np.clip(-nx*.45-ny*.6+nz*.66,0,1); mar=np.clip(fbm(60,21)*.5+.5,0,1); col=mix(flat('4A1272'),flat('B03AC8'),mar); l.over(mul(col,.30+1.15*df),ball); l.glow(np.exp(-(((nx+.36)/.15)**2+((ny+.46)/.11)**2))*.95,mask=ball)
    for hx,hy in((-12,-34),(26,-30),(10,8)): l.over('0A0310',disc(cx+hx+8,cy+hy-6,12))
    slots=m(lambda c:[(rr(c,x0+34+i*66,18,40,228,20),c.fill()) for i in range(5)]); iron=np.clip(fr-slots,0,1); l.shadow(iron,5,8,6,.75); hi=blur(iron,2.6)*9+noise(2.2,seed=5)*.13+noise(9,seed=6)*.16; d,s=light(hi,1,pw=16); c2=mul(mix(flat('343A40'),flat('5A4032'),np.clip(fbm(60,12)*.35+.1,0,.5)),np.clip(.25+.75*d,.1,2.2)); c2=add(c2,s*.55,(.75,.88,1)); l.over(c2,iron); l.shade(edge(.2,.25,0)); l.save('guttermayor-r',x0,W)
def asphalt(seed=1): 
    n=noise(1.5,seed=seed)*.5+noise(3,seed=seed+1)*.6; d,s=light(n*.55,1); return mul(add(flat('2B2D33'),np.clip(noise(2.1,seed=seed+3)-1.5,0,1)*.22),np.clip(.35+.65*d,.1,1.9))
def drownedInMilk():
    a=asphalt(); y0,y1=46,218; tape=rect(0,y0,W,y1-y0); fold=noise(210,900,4)*1.0+noise(60,700,5)*.35; ht=blur(fold,2)*5; d,s=light(ht,1,lx=-.8,ly=-.2,pw=20)
    def tp(l,mk): l.shadow(mk,3,9,7,.7); l.over(mul(flat('F7C815'),np.clip(.6+.4*d,.4,1.35)),mk); l.glow(s*.22,mask=mk); l.over('17150F',np.clip(rect(0,y0+9,W,5)+rect(0,y1-14,W,5),0,1)*mk,.9)
    l=L(); tp(l,tape); bg(mul(l.on(a),edge(.3,.3,.2)),'drownedinmilk')
    l=L(); x0=1070; slab=np.clip((xx-x0)/46,0,1); jag=np.clip((x0+66+noise(14,9,8)*7-(yy-46)*.12-xx)*1.2,0,1)*tape; l.over(asphalt(9),slab); r=L(); tp(r,jag); al=r.a; l.over(r.c/np.maximum(al[...,None],1e-3),al)
    ln=m(lambda c:(c.set_line_width(10),pinpath(c,1290,132,236,64),c.stroke())); ch=np.clip(ln*(1.15+noise(1.6,seed=4)*.55+noise(6,seed=6)*.3)-.12,0,1); dust=blur(ln,5)*np.clip(noise(1.2,seed=7)*.5+.2,0,1)*.6; l.over('F4F4EE',np.clip(ch+dust,0,1),.95)
    tent=m(lambda c:(c.move_to(1156,58),c.line_to(1196,58),c.line_to(1210,128),c.line_to(1142,128),c.close_path(),c.fill())); l.shadow(tent,8,8,6,.8); l.over(grad([(0,'FFE259'),(.5,'F2B90F')]),tent); l.over('17150F',T('10',1176,114,48,'Anton',False,.5)); l.shade(edge(.3,.3,0)); l.save('drownedinmilk-r',x0,W)
def godSaw():
    cx,cy=W-150,132; th=np.arctan2(yy-cy,xx-cx); rad=np.hypot(xx-cx,yy-cy); base=mul(grad([(0,'0A1420'),(.5,'122438'),(1,'0A1420')]),1+noise(1,seed=2)*.05)
    long=np.clip((np.cos(th*48)-.15)*6,0,1); fine=np.clip((np.sin(th*760)-.0)*1.6*np.clip(rad/190,.25,1),0,1); con=np.clip((np.sin(rad*.95+noise(60,seed=4)*.4))*1.4+.3,0,1); ray=np.clip(long*fine+(1-long)*con*.10,0,1)*np.exp(-np.clip(rad-120,0,None)/1500); g=grad([(0,'8A611C'),(.5,'E2B653'),(1,'FFF0BE')],np.clip(1-rad/1100,0,1)); p=mix(base,g,ray*.62); bg(mul(p,edge(.2,.2,.1)),'godsaw')
    l=L(); x0=1130; l.over(p,np.clip((xx-x0)/30,0,1)); tri=lambda c,k:(c.move_to(cx,cy-138*k-0),c.line_to(cx+146*k,cy+110*k),c.line_to(cx-146*k,cy+110*k),c.close_path())
    out=m(lambda c:(tri(c,1),c.fill())); l.over('08111C',out); l.over(g,np.clip(out-m(lambda c:(tri(c,.94),c.fill())),0,1)); hatch=np.clip(np.sin(yy*1.55+noise(50,seed=9)*.5)*1.5-.35,0,1)*m(lambda c:(tri(c,.90),c.fill())); l.over(g,hatch,.40)
    ey=cy+24; lid=m(lambda c:(c.move_to(cx-82,ey+4),c.curve_to(cx-40,ey-48,cx+40,ey-48,cx+82,ey+4),c.curve_to(cx+40,ey+38,cx-40,ey+38,cx-82,ey+4),c.fill())); l.over('08111C',np.clip(blur(lid,5)*2.2,0,1)); l.over('FFF3CF',lid); l.over('8A611C',lid*np.clip(np.sin(np.hypot(xx-cx,(yy-ey)*1.6)*1.0)*1.5-.6,0,1)*np.clip(np.abs(xx-cx)/50-.55,0,1),.8)
    ed=np.hypot(xx-cx,yy-ey+4); ir=np.clip((33-ed)*1.2,0,1)*lid; it=np.arctan2(yy-ey+4,xx-cx); l.over('0F2C45',ir); l.over('6FB4D8',ir*np.clip(np.sin(it*44)*1.6-.1,0,1)*np.clip((ed-10)/12,0,1)); l.over('05080C',np.clip((13-ed)*1.2,0,1)); l.over('05080C',ir*np.clip((ed-28)/3,0,1)); l.over('FFFFFF',disc(cx-9,ey-14,5))
    l.over(g,m(lambda c:(c.set_line_width(5),c.move_to(cx-84,ey+3),c.curve_to(cx-40,ey-50,cx+40,ey-50,cx+84,ey+3),c.stroke(),c.set_line_width(3),c.move_to(cx-70,ey-26),c.curve_to(cx-36,ey-66,cx+36,ey-66,cx+70,ey-26),c.stroke(),c.move_to(cx-60,ey+30),c.curve_to(cx-30,ey+50,cx+30,ey+50,cx+60,ey+30),c.stroke()))); l.shade(edge(.2,.2,0)); l.save('godsaw-r',x0,W)
def lattice(l,x0,x1,seed,shape=None,P=30,bw=8):
    fr=rect(x0,0,x1-x0,H); lt=np.exp(-(((xx-(x0+x1)/2)/((x1-x0)*.55))**2+((yy-120)/150)**2)); l.over(mul(mul(flat('FFB648'),.35+.85*lt),1+noise(40,seed=seed)*.05),fr)
    if shape is not None: l.over('1A0A05',blur(shape,3),.93)
    u=(xx+yy)%P; v=(xx-yy)%P; A=np.clip((bw/2-np.abs(u-P/2))*1.3,0,1); B=np.clip((bw/2-np.abs(v-P/2))*1.3,0,1); over=(np.floor((xx+yy)/P)+np.floor((xx-yy)/P))%2; ha=np.sqrt(np.clip(1-((u-P/2)/(bw/2))**2,0,1))*4; hb=np.sqrt(np.clip(1-((v-P/2)/(bw/2))**2,0,1))*4; ht=np.maximum(ha*(1+.0*over),hb); g=np.clip(A+B,0,1)*fr; wd=wood('3A1D0E','7A4520',seed,.6,20); d,s=light(blur(ht,.6),1.2); l.shadow(g,3,5,3,.7); l.over(mul(wd,np.clip(.15+.85*d,.1,1.9)),g); l.glow(s*.18,mask=g)
    b=16; ring=np.clip(fr-rect(x0+b,b,x1-x0-2*b,H-2*b),0,1); hr=blur(ring,2.5)*10; d,s=light(hr,1); l.shadow(ring*1,3,4,5,.8); l.over(mul(wood('4A2612','8A5228',seed+3,.5,24),np.clip(.2+.8*d,.1,1.9)),ring); l.glow(s*.2,mask=ring)
def priest():
    wd=wood('3E1F0F','7C4622',5,.9,34); mo=np.clip(rect(0,20,W,10)+rect(0,H-30,W,10),0,1); d,s=light(blur(mo,2.4)*9+noise(60,1.2,6)*.10,1); p=mul(wd,np.clip(.25+.75*d,.1,1.8)); p=add(p,s*.10); bg(mul(p,edge(.35,.35,.1)),'priest')
    l=L(); lattice(l,0,120,3); l.save('priest-l',0,120)
    X=1268; sh=m(lambda c:(c.save(),c.translate(X,0),c.move_to(-150,270),c.curve_to(-140,214,-86,196,-30,186),c.curve_to(-22,176,-24,164,-30,156),c.curve_to(-52,158,-64,150,-62,134),c.line_to(-74,122),c.curve_to(-76,116,-66,108,-62,98),c.curve_to(-62,50,-26,26,18,30),c.curve_to(66,36,78,82,62,122),c.curve_to(56,142,48,154,50,176),c.curve_to(80,190,124,206,136,270),c.close_path(),c.fill(),c.restore()))
    hand=m(lambda c:(c.save(),c.translate(X,0),c.set_line_width(40),c.move_to(-132,270),c.line_to(-104,178),c.stroke(),c.set_line_width(30),c.move_to(-104,178),c.line_to(-70,104),c.stroke(),c.set_line_width(13),[(c.move_to(-78,112),c.line_to(a,b),c.stroke()) for a,b in((-52,52),(-36,56),(-24,66),(-18,80))],c.restore()))
    l=L(); shp=np.clip(sh+hand,0,1); lattice(l,1108,W,8,shp,26,5.5); col=m(lambda c:(c.save(),c.translate(X-22,186),c.rotate(-.2),c.rectangle(-22,-9,30,17),c.restore(),c.fill())); q=l.a; lat=np.zeros((h,w)); l.over('F4E3C0',blur(col,1.2)*.85); l.save('priest-r',1108,W)
def stud(l,x,y,r): dd=np.hypot(xx-x,yy-y); mk=np.clip((r-dd)*1.2,0,1); l.shadow(mk,2,4,3,.8); l.over(chrome(dome(dd,r)*.8,1),mk); l.over('FFFFFF',np.exp(-(((xx-x+r*.35)/(r*.22))**2+((yy-y+r*.42)/(r*.16))**2)),.95)
def safeWord():
    a,sp,_=leather('17151A',4,1.0,6,pw=10); a=add(mul(a,1.1),sp*.20*(1+fbm(120,5,3)*.4)); st=m(lambda c:(c.set_line_width(5),c.set_dash([16,8]),[(c.move_to(0,y),c.line_to(W,y),c.stroke()) for y in(20,244)])); d,_=light(blur(st,1)*5,1); a=mul(a,1-.6*blur(np.roll(st,3*S,0),2)); a=mix(a,mul(flat('D3132B'),np.clip(d,.5,1.6)),st); gl=np.exp(-((yy-88)/34)**2)*.07; bg(add(a,gl)*edge(.3,.4,.2)[...,None],'safeword')
    def strap(l,x0,wd,n): s_=rect(x0,-8,wd,H+16,0); l.shadow(s_,0,0,9,.9); b,sp,_=leather('0E0D10',9,.7,5,pw=9); cy=np.clip(1-((xx-x0-wd/2)/(wd/2))**4,0,1); l.over(add(mul(b,.5+.8*cy),sp*.16),s_); [stud(l,x0+wd/2,y,19) for y in n]
    l=L(); strap(l,20,64,(40,132,224)); l.save('safeword-l',0,104)
    l=L(); strap(l,1190,190,()); [stud(l,x,y,15) for x in(1218,1352) for y in(24,240)]; ho=[(1285,y) for y in(20,132,244)]
    bk=np.clip(m(lambda c:(rr(c,1160,52,250,160,30),c.fill()))-m(lambda c:(rr(c,1192,84,186,96,14),c.fill())),0,1); l.shadow(bk,4,9,7,.85); q=blur(bk,4.5)*20; l.over(chrome(q,1),bk); l.glow(light(q,1,pw=40)[1]*.6,mask=bk); pr=rect(1272,60,26,150,12); l.shadow(pr,4,5,4,.8); q=blur(pr,4)*14; l.over(chrome(q,1,lx=-.8,ly=-.3),pr); l.save('safeword-r',1140,W)
def velvet(seed=3,base='8E0B1A',k=1,warp=0):
    X=xx+warp; f=np.sin(X/13.5*k+noise(120,500,seed)*2.2)*.6+np.sin(X/29*k+noise(200,600,seed+1)*2)*.8+noise(16,240,seed+2)*.16; ht=f*7; d,_=light(blur(ht,1.5),1,lx=-.85,ly=-.15,lz=.5); sheen=np.clip(1-np.clip(d,0,2)/1.1,0,1)**2; p=mul(flat(base),np.clip(.12+.85*d,.05,1.9)); return add(p,sheen*.05+np.clip(d-1.2,0,1)*.12,(1,.35,.35))*(1+noise(1,seed=seed+5)*.03)[...,None]
def fringe(l,y0,mk):
    st=.5+.5*np.sin(xx*1.5+noise(10,seed=3)*.8); b=np.clip((yy-y0)*1.2,0,1)*mk; l.shadow(b,0,-3,4,.6); l.over(mul(grad([(0,'8A5A12'),(.5,'E3B24A'),(1,'FFE9A6')],np.clip(st*.8+noise(3,seed=6)*.1,0,1)),np.clip(1.1-(yy-y0-8)/70,.45,1.2)),b); cord=np.clip(1-np.abs(yy-y0-5)/6,0,1)*mk; l.over(gold(blur(cord,1)*5+np.sin((xx+yy)*.8)*1.2,k=1),np.clip(cord*3,0,1))
def fakedIt():
    c_=velvet(); foot=np.exp(-(H-yy)/120)*.75; l=L(); l.over(add(c_*(.55+.75*foot)[...,None],foot*.06,(1,.6,.3)),np.ones((h,w),'f4')); fringe(l,232,np.ones((h,w),'f4')); bg(mul(l.c,edge(.45,.05,.1)),'fakedit')
    l=L(); x0=1050; ed=1110+70*np.sin(np.clip((yy)/190,0,1)*math.pi*.5)**2*0+np.interp(yy[:,0],[0,60,150,190,264],[1236,1216,1150,1122,1142])[:,None]*1-1110; edge_x=np.interp(yy[:,0],[0,60,150,190,264],[1236,1216,1150,1122,1142])[:,None]; opening=np.clip((xx-edge_x)*1.2,0,1); cone=np.clip(1-np.abs(xx-(1318-(yy-264)*-.02))/(18+yy*.46),0,1)**.6; st=grad([(0,'08060C'),(.7,'120C14'),(.72,'3A2414'),(1,'6A4222')]); st=add(st,cone*np.clip(yy/300,.1,1)*.42,(1,.93,.75)); st=add(st,np.exp(-(((xx-1318)/92)**2+((yy-238)/16)**2))*.5,(1,.9,.7)); l.over(st,np.clip((xx-x0)*1,0,1)); spr(l,'pin_tilt',1322,140,206,6,sh=(18,4,5,.6))
    for x,y,a in((1238,240,20),(1398,246,-30),(1270,252,-12)): l.over('2F6B2C',m(lambda c:(c.set_line_width(3),rot(c,x,y,a),c.move_to(0,0),c.line_to(34,4),c.stroke()))); l.over('D3132B',disc(x,y,8)); l.over('FF6A70',disc(x-2,y-3,3))
    dr=(1-opening)*np.clip((xx-x0)*1,0,1); l.shadow(dr,8,4,9,.8); wp=np.interp(yy[:,0],[0,100,190,264],[0,-18,-62,-46])[:,None]*np.clip((xx-x0)/120,0,1); v=velvet(3,'8E0B1A',1,-wp); l.over(add(v*(.55+.6*foot)[...,None],foot*.05,(1,.6,.3)),dr); rope=m(lambda c:(c.set_line_width(13),c.move_to(x0,176),c.curve_to(x0+30,190,1100,200,1132,186),c.stroke())); l.shadow(rope,2,4,3,.7); l.over(gold(blur(rope,2)*7+np.sin((xx*1.0+yy*.8)*.75)*1.8),rope); ts=m(lambda c:(c.move_to(1122,188),c.line_to(1140,188),c.line_to(1150,250),c.line_to(1112,250),c.close_path(),c.fill())); l.shadow(ts,3,4,3,.6); l.over(gold(np.sin(xx*1.7)*1.6),ts); l.shade(edge(.35,0,0)); l.shade(1-0*xx); l.a*=1; l.save('fakedit-r',x0,W)
def window(seed=3):
    r=np.random.default_rng(seed); b=grad([(0,'060A16'),(.6,'0E1A30'),(1,'1A1420')])
    for i in range(46): x,y,rad=r.uniform(0,W),r.uniform(30,250),r.uniform(12,34); col=C(('FF7A2A','FFC65A','E8213A','5AA8FF','FFE9C0','2AD08A')[int(r.integers(0,6))]); b+=(disc(x,y,rad,.35)*r.uniform(.18,.55))[...,None]*col
    return b
def twoMinutes():
    b=window(); fog=np.clip(.86+fbm(120,5,4)*.10+.10*np.exp(-yy/90),0,.92); drops=np.clip(noise(2.2,seed=6)-1.35,0,1); clear=mix(blur(b[...,0],1)[...,None]*0+b,flat('9FB0BC'),.06); fg=mix(np.dstack([blur(b[...,i],14) for i in range(3)]),flat('B7C6CF'),fog*.86); fg=add(fg,drops*.10); r=np.random.default_rng(4); run=np.zeros((h,w),'f4')
    for i in range(9): x=r.uniform(20,W); y1=r.uniform(90,H); run=np.maximum(run,m(lambda c:(c.set_line_width(r.uniform(2,4)),c.move_to(x,0),c.curve_to(x+4,y1*.3,x-4,y1*.6,x+1,y1),c.stroke()))*.8)
    p=mix(fg,clear*1.0,run*.75); p=add(p,np.clip(light(run*3,1)[1]-.55,0,1)*run*.5); bg(mul(p,edge(.25,.35,.2)),'twominutes')
    l=L(); x0=1060; l.over(fg,np.clip((xx-x0)/50,0,1)); cx,cy=1262,138
    hd=m(lambda c:(rot(c,cx,cy,-14),c.scale(1.16,1.16),c.save(),c.translate(0,34),c.scale(1,1.04),c.arc(0,0,48,0,7),c.restore(),c.fill(),[(c.save(),c.translate(a,b_),c.rotate(math.radians(t)),rr(c,-wd/2,-ln,wd,ln,wd/2),c.fill(),c.restore()) for a,b_,t,wd,ln in((-34,10,-20,23,84),(-11,-2,-6,24,104),(14,0,6,24,98),(36,12,20,21,78),(40,58,64,25,78))]))
    joint=m(lambda c:(rot(c,cx,cy,-14),c.set_line_width(4),[(c.save(),c.translate(a,b_),c.rotate(math.radians(t)),c.move_to(-12,-ln*k),c.line_to(12,-ln*k+2),c.stroke(),c.restore()) for a,b_,t,ln in((-34,10,-20,84),(-11,-2,-6,104),(14,0,6,98),(36,12,20,78)) for k in(.36,.68)]))
    sm=hd.copy(); acc=hd.copy()
    for i in range(1,60): acc=np.maximum(acc,np.roll(hd,i*2*S,0)*(1-i/60)**.9*np.clip(.62+noise(9,300,8)*.35,0,1)*(np.arange(h)[:,None]>i*2*S))
    pr=np.clip(acc-joint*.0*hd-np.clip(noise(7,seed=9)*.25-.1,0,1)*.5,0,1); win=mix(np.dstack([blur(window(12)[...,i],7) for i in range(3)]),flat('0B1424'),.74); l.over(win,pr*np.clip((xx-x0)/50,0,1),.9); d,s=light(blur(pr,1.2)*3,1,pw=12); l.glow(np.clip(d-1,0,1)*.55+drops*.05,(.85,.95,1)); l.shade(edge(.25,.35,0)); l.save('twominutes-r',x0,W)
def linen(p): return p*(1+np.sin(xx*2.4)*.035+np.sin(yy*2.4)*.035+noise(2,.6,3)*.02+noise(.6,2,4)*.02)[...,None]
def sea(seed=5):
    sky=grad([(0,'1E6F8E'),(.22,'5FB0AE'),(.42,'F6CE8E'),(.58,'F28A5C'),(.62,'E5604A')]); cl=np.clip(fbm(230,seed,5,26)*.9-.25,0,1)*np.clip(1-np.abs(yy-80)/80,0,1); sky=mix(sky,flat('FFE6C4'),cl*.75); wv=np.sin(yy*1.1+noise(70,7,seed)*2.4)*np.clip((yy-160)/70,.25,1); wt=mix(grad([(.6,'E9835C'),(.75,'3C8C94'),(1,'0F4A66')]),flat('FFD9A0'),np.clip(wv-.55,0,1)*.8); return np.where((yy<162)[...,None],sky,wt)
def worstToFirst():
    p=sea(); bg(mul(linen(p),edge(.12,.15,.1)),'worsttofirst')
    l=L(); x0=1010; sc=sea(); sx=1170; sun=disc(sx,150,58)*(yy<162); q=mix(sc,flat('FFF1B8'),sun); q=add(q,np.exp(-(np.hypot(xx-sx,yy-150)/90)**2)*.25*(yy<162),(1,.8,.45)); gl=np.exp(-((xx-sx)/(26+(yy-162)*.55))**2)*(yy>=162)*np.clip(np.sin(yy*1.1+noise(70,7,9)*2.4)+.35,0,1); q=mix(q,flat('FFF1B8'),gl*.9); l.over(q,np.clip((xx-x0)/70,0,1))
    bx,by=sx+8,182; hull=m(lambda c:(c.move_to(bx-64,by-10),c.curve_to(bx-40,by-2,bx+40,by-2,bx+66,by-14),c.curve_to(bx+58,by+16,bx+40,by+24,bx+10,by+24),c.line_to(bx-20,by+24),c.curve_to(bx-48,by+22,bx-58,by+8,bx-64,by-10),c.fill())); spr(l,'pin_up',bx+2,by-32,88,4,sh=None,tint=(1,.86,.72)); l.over(grad([(.62,'F6E7C8'),(.7,'C23A32'),(.8,'5A1A1E')]),hull); l.over('5A2A18',m(lambda c:(c.set_line_width(4),c.move_to(bx-18,by-16),c.line_to(bx-84,by+22),c.move_to(bx+22,by-16),c.line_to(bx+88,by+20),c.stroke()))); l.over('123F52',blur(rect(bx-60,by+20,120,8,4),2),.6)
    be=m(lambda c:(c.move_to(1250,264),c.curve_to(1300,222,1370,206,1440,200),c.line_to(1440,264),c.fill())); l.over(mul(flat('F0CE96'),1+noise(1.4,seed=3)*.07),be)
    def palm(x,y,tx,ty,k,col): l.over(col,m(lambda c:(c.set_line_width(13*k),c.move_to(x,y),c.curve_to(x+10*k,y-70*k,tx+20*k,ty+60*k,tx,ty),c.stroke()))); [l.over(col,m(lambda c:(c.save(),c.translate(tx,ty),c.rotate(math.radians(a)),c.move_to(0,0),c.curve_to(40*k,-30*k,90*k,-22*k,120*k,26*k),c.curve_to(84*k,2*k,44*k,2*k,0,0),c.fill(),[(c.set_line_width(4.5*k),c.move_to(u*120*k,(-42*u*(1-u)*1.6+26*u*u)*k),c.line_to(u*120*k-7*k,(-42*u*(1-u)*1.6+26*u*u+24)*k),c.stroke()) for u in np.linspace(.2,.96,12)],c.restore()))) for a in(-168,-138,-104,-66,-30,6,38,154)]
    palm(1404,250,1366,84,.82,'12303A'); l.c=np.where(l.a[...,None]>0,l.c*(linen(np.ones((h,w,3),'f4'))),l.c); l.shade(edge(.12,.15,0)); l.save('worsttofirst-r',x0,W)
def partyCrasher():
    r=np.random.default_rng(12); base=flat('0E5A6B'); img=base.copy(); pos=[]
    for t in range(4000):
        x,y=r.uniform(0,W),r.uniform(-10,H+10); s=r.uniform(50,74)
        if all(min(abs(x-a),W-abs(x-a))**2+(y-b)**2>((s+q)*.80)**2 for a,b,q in pos): pos.append((x,y,s))
    def each(fn): return np.clip(sum(m(lambda c:(c.translate(dx,0),fn(c))) for dx in(-W,0,W)),0,1)
    def leaf(c,s): 
        c.move_to(0,-s*1.25)
        for sg in(1,-1):
            pts=[]; 
            for i in range(7): u=i/6; wd=s*.78*math.sin(math.pi*min(.98,u*.86+.12)); y=-s*1.25+u*s*2.05; pts+=[(sg*wd,y+s*.05),(sg*wd*.94,y+s*.18),(sg*wd*.34,y+s*.10)]
            [c.line_to(*q) for q in(pts if sg==1 else pts[::-1])]
            if sg==1: c.line_to(0,s*.8)
        c.close_path()
    for i,(x,y,s) in enumerate(pos):
        a=r.uniform(0,360); 
        for da in(0,130,235): 
            g=lambda c,k=1:(c.save(),c.translate(x,y),c.rotate(math.radians(a+da)),c.translate(0,-s*.62)); mk=each(lambda c:(g(c),leaf(c,s*.72),c.fill(),c.restore())); img=mix(img,flat(('1E8A78','2FA98A','167062')[(i+da)%3]),mk); img=mix(img,flat('9ED8B0'),each(lambda c:(g(c),c.set_line_width(2.2),c.move_to(0,-s*.85),c.line_to(0,s*.5),c.stroke(),c.restore()))*.8)
    for i,(x,y,s) in enumerate(pos):
        a=r.uniform(0,360); c1,c2=(('FF6B57','C22B3A'),('FFC34D','E8743A'),('FFF1DE','E88A9A'))[i%3]
        for j in range(5):
            g=lambda c:(c.save(),c.translate(x,y),c.rotate(math.radians(a+j*72))); mk=each(lambda c:(g(c),c.move_to(0,0),c.curve_to(-s*.5,-s*.22,-s*.52,-s*.72,-s*.30,-s*.84),c.curve_to(-s*.2,-s*.98,-s*.05,-s*.84,0,-s*.92),c.curve_to(s*.12,-s*.99,s*.26,-s*.88,s*.32,-s*.78),c.curve_to(s*.54,-s*.62,s*.42,-s*.2,0,0),c.fill(),c.restore())); img=mix(img,flat('0A3F4C'),np.clip(blur(mk,2)-mk,0,1)*.6); img=mix(img,flat(c1),mk); img=mix(img,flat(c2),each(lambda c:(g(c),c.move_to(0,0),c.curve_to(-s*.2,-s*.2,-s*.1,-s*.45,0,-s*.55),c.curve_to(s*.1,-s*.45,s*.2,-s*.2,0,0),c.fill(),c.set_line_width(1.8),[(c.move_to(0,-s*.1),c.line_to(q*s,-s*.72),c.stroke()) for q in(-.22,-.08,.08,.22)],c.restore()))*.8)
        img=mix(img,flat('FFE27A'),each(lambda c:(c.save(),c.translate(x,y),c.rotate(math.radians(a+36)),c.set_line_width(5),c.move_to(0,0),c.curve_to(6,-s*.3,0,-s*.5,6,-s*.66),c.stroke(),[(c.arc(6+3*(k%2*2-1),-s*(.45+k*.06),3.4,0,7),c.fill()) for k in range(4)],c.restore())))
    wv=np.sin(xx*2.2)*np.sin(yy*2.2)*.05+noise(1,seed=2)*.035; d,_=light(np.sin(xx/W*2*math.pi*5+np.sin(yy/60))*3.2,1,lx=-.8,ly=-.2); img=img*(1+wv)[...,None]*np.clip(.55+.45*d,.5,1.3)[...,None]; bg(mix(img,flat('07333E'),.10)*edge(.12,.2,0)[...,None],'partycrasher')
    l=L(); cx,cy=1296,132; flap=m(lambda c:(c.move_to(cx-104,-10),c.line_to(cx+104,-10),c.line_to(cx+104,150),c.curve_to(cx+100,236,cx+40,250,cx,258),c.curve_to(cx-40,250,cx-100,236,cx-104,150),c.close_path(),c.fill())); a,sp,_=leather('2A1710',7,.7,5); l.shadow(flap,6,9,9,.75); d,_=light(blur(flap,3)*8,1); l.over(mul(add(a,sp*.12),np.clip(d,.5,1.5)),flap); l.over('B98A4A',m(lambda c:(c.set_line_width(3),c.set_dash([9,6]),c.move_to(cx-92,-4),c.line_to(cx-92,148),c.curve_to(cx-88,224,cx-36,238,cx,246),c.curve_to(cx+36,238,cx+88,224,cx+92,148),c.line_to(cx+92,-4),c.stroke())),.8)
    R_=88; ring=np.clip(disc(cx,cy-6,R_)-disc(cx,cy-6,R_-20),0,1); star=m(lambda c:([ (c.line_to if i else c.move_to)(cx+(R_-14 if i%2==0 else 33)*math.sin(i*math.pi/5),cy-6-(R_-14 if i%2==0 else 33)*math.cos(i*math.pi/5)) for i in range(10)],c.close_path(),c.fill())); bd=np.clip(ring+star,0,1); an=np.arctan2(xx-cx,-(yy-cy+6)); fac=np.abs(((an/(2*math.pi/5)+.0)%1)-.5)*2; hs=star*(np.clip(1-np.hypot(xx-cx,yy-cy+6)/95,0,1)*14+fac*0)+star*9*(1-np.abs(fac-.0))*0; ht=blur(ring,2.5)*10+blur(star,1.5)*6+hs*.9; l.shadow(bd,4,7,5,.8); l.over(gold(ht,'6A440E','D9A53A','FFF3C8'),bd); l.glow(light(ht,1,pw=40)[1]*.5,mask=bd); core=disc(cx,cy-6,24); l.over(gold(blur(core,3)*8,'6A440E','E7BB55','FFF6D6'),core); l.over('4A2E08',np.clip(T('U',cx,cy+6,30,'Playfair Display',True,.5),0,1)*0+m(lambda c:(pinpath(c,cx,cy-6,38,0),c.fill()))); [l.over('4A2E08',m(lambda c:(rot(c,cx,cy-6,t),text(c,ch,0,-(R_-15.5),13,'Playfair Display',True,.5)))) for ch,t in zip('MARSHAL',range(-45,60,15))]; l.save('partycrasher-r',1170,W)
def nice():
    P=6; gx=(xx%P)/P-.5; gy=(yy%P)/P-.5; hole=np.exp(-((np.abs(gx)-.5)**2+(np.abs(gy)-.5)**2)/.018); cloth=mul(flat('F0E7D3'),1-.42*hole+.05*np.sin(gx*18)*np.cos(gy*18)+noise(1,seed=2)*.03+fbm(200,5,3)*.03)
    cw,chh=W//P,H//P
    def stitch(fn):   # vector art -> stitches
        s=cairo.ImageSurface(cairo.FORMAT_ARGB32,cw*4,chh*4); c=cairo.Context(s); c.scale(4/P,4/P); fn(c); a=np.frombuffer(s.get_data(),np.uint8).reshape(chh*4,cw*4,4).astype('f4')/255; a=cv2.resize(a,(cw,chh),interpolation=cv2.INTER_AREA); al=a[...,3]>.5; col=a[...,2::-1]/np.maximum(a[...,3:],1e-3)
        up=lambda z:np.repeat(np.repeat(z,P*S,0),P*S,1)[:h,:w]; A=up(al.astype('f4')); K=up(col); t1=np.clip(1-np.abs(gx-gy)*3.1,0,1); t2=np.clip(1-np.abs(gx+gy)*3.1,0,1); tw=.88+.12*np.sin((gx+gy)*40); r1,r2=np.clip(t1*2.6,0,1)*A,np.clip(t2*2.6,0,1)*A; return K,r1,r2,t1,t2,tw,A
    def lay(l,fn): K,r1,r2,t1,t2,tw,A=stitch(fn); l.over('6A5A44',np.clip(blur(np.maximum(r1,r2),1.2),0,1)*.35*A); l.over(K*(.55+.45*t1*tw)[...,None],r1); l.over('000000',np.clip(blur(r2,.5)-r2,0,1)*.3); l.over(K*(.68+.42*t2*tw)[...,None],r2)
    col=lambda c,x:c.set_source_rgb(*[float(v) for v in C(x)])
    def border(c):
        for y in(9,H-9): col(c,'2E6E5A'); c.rectangle(0,y-3,W,6); c.fill()
        for i in range(0,W,72):
            for y,s in((30,1),(H-30,-1)): col(c,'2E6E5A'); c.set_line_width(6); c.move_to(i,y+8*s); c.curve_to(i+24,y+22*s,i+48,y-18*s,i+72,y+8*s); c.stroke(); col(c,'C8283C' if i//72%2 else 'E6A532'); c.arc(i+21,y-1*s,9,0,7); c.fill()
    l=L(); lay(l,border); bg(l.on(cloth),'nice',88)
    l=L(); x0=1080; l.over(cloth,np.clip((xx-x0)*1,0,1))
    def rose(c,x,y,s): col(c,'2E6E5A'); [(c.save(),c.translate(x,y),c.rotate(a),c.scale(1,.5),c.arc(s*1.25,0,s*.55,0,7),c.restore(),c.fill()) for a in(.5,2.7,4.4)]; col(c,'A81E34'); c.arc(x,y,s,0,7); c.fill(); col(c,'D9485C'); c.arc(x-s*.12,y-s*.12,s*.68,0,7); c.fill(); col(c,'8E1428'); c.set_line_width(s*.2); c.arc(x,y,s*.38,0,4.4); c.stroke()
    def panel(c): border_=0; col(c,'2E6E5A'); [(c.rectangle(x0,y-3,W-x0,6),c.fill()) for y in(9,H-9)]; rose(c,1132,62,24); rose(c,1396,62,24); rose(c,1132,206,24); rose(c,1396,206,24); col(c,'1F3E6E'); c.select_font_face('Playfair Display',0,1); c.set_font_size(112); c.move_to(1166,132+34); c.show_text('19'); c.move_to(1290,132+34); c.set_font_size(112); c.show_text('69')
    lay(l,panel); l.save('nice-r',x0,W)
if __name__=='__main__':
    for k in sys.argv[1:]: globals()[k](); print(k)
