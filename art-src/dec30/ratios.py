import cv2,json,os; from defs import D
T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/img/titles/'); o={}
for k,d in D.items(): o[k]={x:round((lambda a:a.shape[1]/a.shape[0])(cv2.imread(T+k.lower()+'-'+x+'.webp',-1)),3) for x in d.get('l','')}
print(json.dumps(o))
