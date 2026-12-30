# Writes the Dec 30 banners into title-banners.js and site.css (between markers), from defs.py. Safe to run again.
import re,os,json
from defs import D
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/')
def put(p,a,b,body,before=None):
    s=open(p,encoding='utf-8').read()
    if a in s: s=s[:s.index(a)]+a+'\n'+body+b+s[s.index(b)+len(b):]
    else: i=s.index(before) if before else len(s); s=s[:i]+a+'\n'+body+b+'\n'+s[i:]
    open(p,'w',encoding='utf-8').write(s)
js=css=''
for k,d in D.items():
    c=k.lower(); f=d['f'].replace("'",'"')
    js+=f"  {k}: {{ full: '{c}.webp', bg: ['#{d['b'][0]}', '#{d['b'][1]}'], font: '{f}', cls: 'w {c}'{(', tag: '+json.dumps(d['tag'],ensure_ascii=False).replace(chr(34),chr(39))) if d.get('tag') else ''} }},  // {d['n']}\n"
    pos={'l':'left','r':'right'}; art=''.join(f"url(/img/titles/{c}-{x}.webp) {pos[x]} -1px center/auto 100% no-repeat padding-box," for x in d.get('l',''))
    css+=f".ttl.tban.full.{c}{{{('--art:'+art+';') if art else ''}padding:{d['pad']}{';'+d['x'] if d.get('x') else ''}}} .ttl.tban.full.{c}>span{{{d['s']}}}{(' '+d['css']) if d.get('css') else ''}\n"
F=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fit.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fit.json')) else {}
rule=lambda k,f:f".who-cell>.ttl.tban.full.w.{k.lower()}{{padding:5.5px {f['pr']}px 5px {f['pl']}px}} .who-cell>.ttl.tban.full.w.{k.lower()}>span{{font-size:{f['f']}px}}"
if F: css+='/* standings: two lines at most and a snug height, sized per title (fit.json) */\n'+'\n'.join(rule(k,v['wide']) for k,v in F.items() if k in D)+'\n@media (max-width:600px){\n'+'\n'.join(rule(k,v['phone']) for k,v in F.items() if k in D)+'\n}\n'
css+='/* standings rows have one fixed height, so the banners sit tighter there */\n.who-cell>.ttl.tban.full.w{padding-top:.55em;padding-bottom:.5em;min-height:24px}\n'
put(R+'js/title-banners.js','  // Dec 30 2026: every blank nameplate redone (art-src/dec30, written by wire.py)','  // end Dec 30 2026\n',js,'  ssdl: {'); put(R+'css/site.css','/* Dec 30 banners, written by art-src/dec30/wire.py */','/* end Dec 30 banners */',css)
print(len(D),'wired')
