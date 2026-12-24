import sys, numpy as np, cv2
from skimage.morphology import skeletonize
src, out = sys.argv[1], sys.argv[2]
im = cv2.imread(src)  # BGR
b,g,r = [im[:,:,i].astype(int) for i in range(3)]
blue = (b > 140) & (r < 110) & (g < 110) & (b - r > 80) & (b - g > 80)
m = blue.astype(np.uint8)*255
print("blue px", m.sum()//255)
cv2.imwrite(out+"_mask.png", m)
n, lab, stats, cent = cv2.connectedComponentsWithStats(m, 8)
order = np.argsort(-stats[:,cv2.CC_STAT_AREA])
for i in order[:8]:
    print(i, stats[i])
