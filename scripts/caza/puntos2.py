import json, numpy as np, cv2
from scipy import ndimage as ndi
nums = [1,3,2,5,7,28,35,4,6,30,36,8,42,29,13,32,43,31,9,33,41,34,12,10,11,38,14,37,17,15,18,16,19,39,22,40,23,24,27,25,20,21,26]
assert sorted(nums)==list(range(1,44)), sorted(nums)
d = json.load(open('work/puntos_px.json'))
for t in d['tri']:
    t['num'] = nums[t['k']]
    # centro del recuadro del triángulo
    t['cx'] = t['x']; # placeholder, se recalcula abajo
im = cv2.imread('img/aparc-000.jpg'); b,g,r=[im[:,:,i].astype(int) for i in range(3)]
red = ((r>170)&(g<70)&(b<70)).astype(np.uint8)
n, lab, st, cen = cv2.connectedComponentsWithStats(red, 8)
for t in d['tri']:
    i = lab[int(round(t['y'])), int(round(t['x']))]
    if i==0:
        # buscar la componente cuyo centroide coincide
        i = int(np.argmin([np.hypot(c[0]-t['x'],c[1]-t['y']) for c in cen]))
    x,y,w,h,a = st[i]
    t['bx'] = x + w/2; t['by'] = y + h/2
# puestos zorzal: picos de la transformada de distancia
orange = ((r>200)&(g>100)&(g<180)&(b<80)).astype(np.uint8)
orange[2200:,:]=0
orange = cv2.morphologyEx(orange, cv2.MORPH_OPEN, np.ones((2,2),np.uint8))
dt = cv2.distanceTransform(orange, cv2.DIST_L2, 5)
mx = ndi.maximum_filter(dt, size=7)
peaks = np.argwhere((dt==mx)&(dt>=2.5))
# fusionar picos cercanos (<5 px)
pts=[]
for y,x in peaks:
    if all(np.hypot(x-px,y-py)>=6 for px,py in pts): pts.append((float(x),float(y)))
print("puestos", len(pts), "radio medio", float(np.mean([dt[int(y),int(x)] for x,y in pts])))
d['puestos']=pts
json.dump(d, open('work/puntos_px.json','w'), indent=0)
vis = im.copy()
for x,y in pts: cv2.circle(vis,(int(x),int(y)),3,(255,0,255),-1)
for t in d['tri']: cv2.putText(vis,str(t['num']),(int(t['bx'])+8,int(t['by'])+20),cv2.FONT_HERSHEY_SIMPLEX,0.6,(0,255,255),2)
cv2.imwrite('work/puestos_check.jpg', vis[300:1000, 250:1150])
