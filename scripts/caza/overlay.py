import json, numpy as np, cv2
RES = 13800/4000; X0, Y1 = 584400, 4681000
def T(f):
    A=np.array(json.load(open(f))['A'])
    return lambda p: (lambda uv: np.c_[X0+(uv[:,0]+0.5)*RES, Y1-(uv[:,1]+0.5)*RES])(np.c_[np.asarray(p,float),np.ones(len(p))]@A.T)
ta, tg = T('work/m_fine.json'), T('work/m_agudo.json')
toimg = lambda U: np.c_[(U[:,0]-X0)/RES-0.5, (Y1-U[:,1])/RES-0.5]
ref = cv2.imread('red/pnoa_fine.jpg')
coto = ta(json.load(open('work/aparc_center.json'))['pts'])
cv2.polylines(ref, [np.round(toimg(coto)).astype(np.int32)], True, (255,60,0), 3)
for o in json.load(open('work/manchas_px.json')):
    cv2.polylines(ref, [np.round(toimg(tg(o['pts']))).astype(np.int32)], True, (0,255,255), 3)
d = json.load(open('work/puntos_px.json'))
for t in d['tri']:
    u = toimg(ta([[t['bx'],t['by']]]))[0].astype(int); cv2.circle(ref, tuple(u), 9, (0,0,255), -1)
    cv2.putText(ref, str(t['num']), (u[0]+10,u[1]-8), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255,255,255), 3)
for x,y in d['puestos']:
    u = toimg(ta([[x,y]]))[0].astype(int); cv2.circle(ref, tuple(u), 5, (0,140,255), -1)
cv2.imwrite('work/overlay_full.jpg', cv2.resize(ref,(1100,1100), interpolation=cv2.INTER_AREA))
cv2.imwrite('work/overlay_zoom.jpg', ref[700:1700, 2000:3000])
