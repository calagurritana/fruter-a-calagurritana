import json, numpy as np, cv2
im = cv2.imread('img/agudo-000.jpg'); b,g,r=[im[:,:,i].astype(int) for i in range(3)]
H,W=r.shape
black = (r<50)&(g<50)&(b<50)&(np.abs(r-g)<20)&(np.abs(g-b)<20)
green = (g>170)&(r<170)&(b<110)&(g-r>50)&(g-b>90)
m = (black|green).astype(np.uint8)*255
m[2900:,3600:]=0  # leyenda
m[:600,:1300]=0   # cajetín
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3,3),np.uint8))
n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
keep=np.zeros_like(m)
for i in range(1,n):
    if st[i,4]>3000: keep[lab==i]=255
m = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))
cv2.imwrite('work/manchas_mask.png', m)
cv2.imwrite('work/manchas_mask_s.png', cv2.resize(255-m,(1240,877),interpolation=cv2.INTER_AREA))
cnts,hier = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
print(len(cnts))
for i,c in enumerate(cnts):
    print(i, hier[0][i], cv2.contourArea(c), cv2.boundingRect(c))
