import sys, numpy as np, cv2
from skimage.morphology import skeletonize
from scipy.ndimage import convolve
mask_path, out, legend_y, maxgap = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
m = cv2.imread(mask_path, 0)
if legend_y>0: m[legend_y:,:]=0
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
# remove tiny specks
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
keep = np.zeros_like(m)
for i in range(1,n):
    if st[i,cv2.CC_STAT_AREA] > 150: keep[lab==i]=255
m = keep
sk = skeletonize(m>0)
nb = convolve(sk.astype(int), np.ones((3,3),int), mode='constant') - 1
ends = np.argwhere(sk & (nb==1))
n, lab = cv2.connectedComponents(sk.astype(np.uint8), connectivity=8)
print("components", n-1, "endpoints", len(ends))
# pair endpoints across different components (or far along same) greedily by distance
used=set(); bridges=[]
E=[(int(y),int(x),lab[y,x]) for y,x in ends]
pairs=[]
for i in range(len(E)):
    for j in range(i+1,len(E)):
        if E[i][2]==E[j][2]: continue
        d=np.hypot(E[i][0]-E[j][0],E[i][1]-E[j][1])
        if d<maxgap: pairs.append((d,i,j))
for d,i,j in sorted(pairs):
    if i in used or j in used: continue
    used|={i,j}; bridges.append((E[i],E[j],d))
for a,b,d in bridges:
    print("bridge", a[:2], b[:2], round(d,1))
    cv2.line(m,(a[1],a[0]),(b[1],b[0]),255,9)
cv2.imwrite(out, m)
