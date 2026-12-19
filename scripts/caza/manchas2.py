import json, numpy as np, cv2
m = cv2.imread('work/manchas_mask2.png',0)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
cnts,hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
out=[]
for i,c in enumerate(cnts):
    if hier[0][i][3] != -1: continue  # solo exteriores
    filled=np.zeros_like(m); cv2.drawContours(filled,[c],-1,255,-1)
    interior=cv2.subtract(filled, m)
    ci,_=cv2.findContours(interior, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not ci: print("contorno abierto", cv2.boundingRect(c)); continue
    ci=max(ci,key=cv2.contourArea)
    line_area=(cv2.bitwise_and(filled,m)>0).sum(); w=line_area/cv2.arcLength(c,True)
    inner=np.zeros_like(m); cv2.drawContours(inner,[ci],-1,255,-1)
    rr=max(1,int(round(w/2)))
    mid=cv2.dilate(inner, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*rr+1,2*rr+1)))
    cm=max(cv2.findContours(mid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    x,y,bw,bh=cv2.boundingRect(cm)
    print("poligono bbox",(x,y,bw,bh),"ancho linea",round(w,1),"pts",len(cm))
    out.append(dict(bbox=[x,y,bw,bh], pts=cm[:,0,:].astype(float).tolist()))
json.dump(out, open('work/manchas_px.json','w'))
im=cv2.imread('img/agudo-000.jpg')
for o in out: cv2.polylines(im,[np.array(o['pts'],np.int32)],True,(0,255,255),4)
cv2.imwrite('work/manchas_check.jpg', cv2.resize(im,(1240,877)))
