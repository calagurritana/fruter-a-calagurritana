import json, numpy as np, cv2, networkx as nx
from skimage.morphology import skeletonize
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, Point
RES = 13800/4000; X0, Y1 = 584400, 4681000
Aa = np.array(json.load(open('work/m_fine.json'))['A']); Ag = np.array(json.load(open('work/m_agudo.json'))['A'])
def px2utm(A, p):
    uv = np.c_[np.asarray(p,float), np.ones(len(p))] @ A.T
    return np.c_[X0+(uv[:,0]+0.5)*RES, Y1-(uv[:,1]+0.5)*RES]
def utm2px(A, U):
    uv = np.c_[(U[:,0]-X0)/RES-0.5, (Y1-U[:,1])/RES-0.5]
    Mi = np.linalg.inv(np.vstack([A,[0,0,1]]))
    return (np.c_[uv, np.ones(len(uv))] @ Mi.T)[:,:2]
MPX_G = np.hypot(*Ag[:,0])*RES
ring = px2utm(Aa, np.array(json.load(open('work/aparc_center.json'))['pts']))
# esqueleto de la línea azul detallada
mg = cv2.imread('work/agudo_mask.png',0)
foot = np.full_like(mg, 255); foot[:600,:1150] = 0; foot[2880:,3850:] = 0
mg = cv2.bitwise_and(mg, foot)
mg = cv2.morphologyEx(mg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
n, lab, st, _ = cv2.connectedComponentsWithStats(mg, 8)
keep = np.zeros_like(mg)
for i in range(1,n):
    if st[i,4] > 2000: keep[lab==i] = 255
cv2.line(keep, (2228,1218), (2225,1221), 255, 21)
# rellenar huecos pequeños (símbolos encima de la línea)
inv = cv2.bitwise_not(keep)
n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
for i in range(1, n2):
    if st2[i,4] < 6000: keep[lab2==i] = 255
sk = skeletonize(keep>0)
yx = np.argwhere(sk)
idx = {tuple(p): k for k,p in enumerate(yx)}
G = nx.Graph()
for k,(y,x) in enumerate(yx):
    for dy in (-1,0,1):
        for dx in (-1,0,1):
            if (dy or dx) and (y+dy,x+dx) in idx: G.add_edge(k, idx[(y+dy,x+dx)], w=np.hypot(dy,dx))
tree = cKDTree(yx[:, ::-1].astype(float))
rp = utm2px(Ag, ring)
d, nn = tree.query(rp)
dm = d*MPX_G
cov = dm < 45
# huecos cortos entre tramos cubiertos (símbolos encima de la línea) cuentan como cubiertos
N0 = len(cov); c2 = cov.copy()
i = 0
while i < N0:
    if not cov[i]:
        j = i
        while j < N0 and not cov[j]: j += 1
        if i > 0 and j < N0 and (j - i) < 60: c2[i:j] = True
        i = j
    else:
        i += 1
cov = c2
print("vértices", len(ring), "cubiertos por el plano detallado", cov.sum())
# tramos cubiertos (cíclicos)
N = len(ring); start = int(np.argmin(cov)) if not cov.all() else 0
order = np.r_[start:N, 0:start]
runs=[]; cur=[]
for i in order:
    if cov[i]: cur.append(i)
    elif cur: runs.append(cur); cur=[]
if cur: runs.append(cur)
out=[]; pos=0
rep = {}
for r in runs:
    if len(r) < 15: continue
    s, e = nn[r[0]], nn[r[-1]]
    try:
        path = nx.shortest_path(G, s, e, weight='w')
    except nx.NetworkXNoPath:
        print("sin camino", len(r)); continue
    plen = len(path)*MPX_G; rlen = np.sum(np.hypot(*np.diff(ring[r],axis=0).T))
    if plen > 2.5*rlen + 100:
        print("camino raro, se descarta", round(plen), round(rlen)); continue
    rep[r[0]] = (r, px2utm(Ag, yx[path][:, ::-1].astype(float)))
    print("tramo sustituido: %d vértices, %.0f m (camino detallado %.0f m)" % (len(r), rlen, plen))
skip=set(); new=[]
for i in order:
    if i in skip: continue
    if i in rep:
        r, pts = rep[i]; skip |= set(r); new.extend(pts.tolist())
    else:
        new.append(ring[i].tolist())
new = np.array(new)
# simplificar ligeramente (1 m) para aligerar
poly = Polygon(new).buffer(0)
poly = poly if poly.geom_type=='Polygon' else max(poly.geoms, key=lambda g:g.area)
simp = poly.simplify(1.0, preserve_topology=True)
print("área general %.1f ha, final %.1f ha, vértices %d" % (Polygon(ring).area/1e4, simp.area/1e4, len(simp.exterior.coords)))
print("Hausdorff general-final %.1f m" % Polygon(ring).exterior.hausdorff_distance(simp.exterior))
json.dump(dict(utm=list(simp.exterior.coords)), open('work/coto_final_utm.json','w'))
# comprobación visual
ref = cv2.imread('red/pnoa_fine.jpg')
toimg = lambda U: np.c_[(U[:,0]-X0)/RES-0.5, (Y1-U[:,1])/RES-0.5]
cv2.polylines(ref, [np.round(toimg(ring)).astype(np.int32)], True, (0,255,255), 1)
cv2.polylines(ref, [np.round(toimg(np.array(simp.exterior.coords))).astype(np.int32)], True, (255,0,255), 1)
cv2.imwrite('work/final_check.jpg', ref)
