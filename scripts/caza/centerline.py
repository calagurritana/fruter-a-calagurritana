import sys, json, numpy as np, cv2
mask_path, out, legend_y = sys.argv[1], sys.argv[2], int(sys.argv[3])
m = cv2.imread(mask_path, 0)
m[legend_y:,:] = 0 if legend_y>0 else m[legend_y:,:]   # drop legend swatch area
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(sys.argv[4]),)*2)
mc = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k)
# estimate line width
cnts,_ = cv2.findContours(mc, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea)
filled = np.zeros_like(mc); cv2.drawContours(filled,[c],-1,255,-1)
line_area = (mc>0).sum(); per = cv2.arcLength(c, True)
w = line_area/per
print("approx line width px", round(w,1), "outer perimeter px", round(per))
# interior = filled minus line
interior = cv2.subtract(filled, mc)
cnts2,_ = cv2.findContours(interior, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
ci = max(cnts2, key=cv2.contourArea)
inner = np.zeros_like(mc); cv2.drawContours(inner,[ci],-1,255,-1)
# centerline: points at equal distance from outer and inner edge -> dilate inner by w/2
r = max(1, int(round(w/2)))
mid = cv2.dilate(inner, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)))
cnts3,_ = cv2.findContours(mid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cm = max(cnts3, key=cv2.contourArea)
pts = cm[:,0,:].astype(float).tolist()
print("centerline pts", len(pts), "area px2", cv2.contourArea(cm))
json.dump({"w":w,"pts":pts}, open(out,"w"))
