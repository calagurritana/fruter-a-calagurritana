import sys, json, numpy as np, cv2
# Empareja el plano (img) con la ortofoto PNOA (ref) y estima una transformación afín (px plano -> px ortofoto)
img_path, ref_path, scale_img, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
mask_y = int(sys.argv[5]) if len(sys.argv)>5 else 0
img = cv2.imread(img_path, 0); ref = cv2.imread(ref_path, 0)
# quitar colores de los símbolos (azul, rojo, naranja, verde) de la detección
col = cv2.imread(img_path)
b,g,r=[col[:,:,i].astype(int) for i in range(3)]
sym = ((b-r>60)&(b-g>60)) | ((r-g>80)&(r-b>80)) | ((g-r>50)&(g-b>80)) | ((r>200)&(g<180)&(b<80))
sym = cv2.dilate(sym.astype(np.uint8), np.ones((9,9),np.uint8))
fmask = (1-sym).astype(np.uint8)*255
if mask_y: fmask[mask_y:,:]=0
img_s = cv2.resize(img, None, fx=scale_img, fy=scale_img, interpolation=cv2.INTER_AREA)
fm_s = cv2.resize(fmask, (img_s.shape[1], img_s.shape[0]), interpolation=cv2.INTER_NEAREST)
clahe = cv2.createCLAHE(2.0,(8,8))
img_s = clahe.apply(img_s); ref_e = clahe.apply(ref)
sift = cv2.SIFT_create(nfeatures=40000)
k1,d1 = sift.detectAndCompute(img_s, fm_s)
k2,d2 = sift.detectAndCompute(ref_e, None)
print("kp", len(k1), len(k2))
bf = cv2.BFMatcher(cv2.NORM_L2)
m = bf.knnMatch(d1, d2, k=2)
good = [a for a,b2 in m if a.distance < 0.8*b2.distance]
print("good", len(good))
p1 = np.float32([k1[a.queryIdx].pt for a in good])/scale_img
p2 = np.float32([k2[a.trainIdx].pt for a in good])
A, inl = cv2.estimateAffine2D(p1, p2, method=cv2.RANSAC, ransacReprojThreshold=float(sys.argv[6]) if len(sys.argv)>6 else 4.0, maxIters=20000, confidence=0.999)
inl = inl.ravel().astype(bool)
print("inliers", inl.sum())
print(A)
res = (np.c_[p1[inl], np.ones(inl.sum())] @ A.T) - p2[inl]
print("residuo medio px ref", np.sqrt((res**2).sum(1)).mean(), "p95", np.percentile(np.sqrt((res**2).sum(1)),95))
json.dump(dict(A=A.tolist(), n=int(inl.sum()), p1=p1[inl].tolist(), p2=p2[inl].tolist()), open(out,'w'))
