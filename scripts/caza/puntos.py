import json, numpy as np, cv2
im = cv2.imread('img/aparc-000.jpg')
b,g,r = [im[:,:,i].astype(int) for i in range(3)]
H,W = r.shape
red = ((r>170)&(g<70)&(b<70)).astype(np.uint8)
orange = ((r>200)&(g>100)&(g<180)&(b<80)).astype(np.uint8)
def comps(m, amin, amax, ylim=2200):
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    out=[]
    for i in range(1,n):
        a=st[i,4]
        if amin<=a<=amax and cen[i][1]<ylim:
            out.append(dict(x=float(cen[i][0]),y=float(cen[i][1]),a=int(a),w=int(st[i,2]),h=int(st[i,3])))
    return out
tri = comps(red, 60, 600)
orn = comps(orange, 8, 300)
print("triangulos", len(tri)); print("naranjas", len(orn))
print(sorted([t['a'] for t in tri]))
json.dump(dict(tri=tri, orn=orn), open('work/puntos_px.json','w'))
# grid of crops for reading numbers
cw, ch = 140, 90
cols = 7; rows = (len(tri)+cols-1)//cols
grid = np.full((rows*ch, cols*cw, 3), 255, np.uint8)
tri_sorted = sorted(tri, key=lambda t:(t['y'],t['x']))
for k,t in enumerate(tri_sorted):
    x0=int(t['x'])-40; y0=int(t['y'])-50
    crop = np.full((ch,cw,3),255,np.uint8)
    xs=max(0,x0); ys=max(0,y0); xe=min(W,x0+cw); ye=min(H,y0+ch)
    crop[ys-y0:ye-y0, xs-x0:xe-x0] = im[ys:ye, xs:xe]
    cv2.putText(crop, str(k), (2,86), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,255,255), 2)
    cv2.putText(crop, str(k), (2,86), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,0,0), 1)
    rr, cc = divmod(k, cols)
    grid[rr*ch:(rr+1)*ch, cc*cw:(cc+1)*cw] = crop
    t['k']=k
json.dump(dict(tri=tri_sorted, orn=orn), open('work/puntos_px.json','w'))
cv2.imwrite('work/grid.png', cv2.resize(grid, None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC))
