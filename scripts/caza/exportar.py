import json, os, sys, numpy as np
SALIDA = sys.argv[1] if len(sys.argv) > 1 else 'salida'  # carpeta caza/datos del repositorio
os.makedirs(SALIDA, exist_ok=True)
from pyproj import Transformer
from shapely.geometry import Polygon
RES = 13800/4000; X0, Y1 = 584400, 4681000
Aa = np.array(json.load(open('work/m_fine.json'))['A']); Ag = np.array(json.load(open('work/m_agudo.json'))['A'])
def px2utm(A, p):
    uv = np.c_[np.asarray(p,float), np.ones(len(p))] @ A.T
    return np.c_[X0+(uv[:,0]+0.5)*RES, Y1-(uv[:,1]+0.5)*RES]
tr = Transformer.from_crs(25830, 4326, always_xy=True)
def ll(U): 
    lon, lat = tr.transform(np.asarray(U)[:,0], np.asarray(U)[:,1])
    return [[round(a,6), round(b,6)] for a,b in zip(lon,lat)]
feats = []
coto = Polygon(json.load(open('work/coto_final_utm.json'))['utm'])
if not coto.exterior.is_ccw: coto = Polygon(list(coto.exterior.coords)[::-1])
feats.append(dict(type='Feature', properties=dict(tipo='limite', nombre='Coto LR-10222 Aldeanueva de Ebro (S.D.C. Miralbueno)'),
                  geometry=dict(type='Polygon', coordinates=[ll(coto.exterior.coords)])))
manchas = json.load(open('work/manchas_px.json'))
manchas.sort(key=lambda o: o['bbox'][0])
for nombre, o in zip(['Barranco Hondo', 'Plana Moya'], manchas):
    p = Polygon(px2utm(Ag, o['pts'])).buffer(0).simplify(1.0, preserve_topology=True)
    if not p.exterior.is_ccw: p = Polygon(list(p.exterior.coords)[::-1])
    print(nombre, round(p.area/1e4,1), "ha")
    feats.append(dict(type='Feature', properties=dict(tipo='mancha_mayor', nombre=nombre),
                      geometry=dict(type='Polygon', coordinates=[ll(p.exterior.coords)])))
d = json.load(open('work/puntos_px.json'))
for t in sorted(d['tri'], key=lambda t: t['num']):
    U = px2utm(Aa, [[t['bx'], t['by']]])
    feats.append(dict(type='Feature', properties=dict(tipo='aparcamiento', nombre=str(t['num'])), geometry=dict(type='Point', coordinates=ll(U)[0])))
for x,y in d['puestos']:
    feats.append(dict(type='Feature', properties=dict(tipo='puesto_zorzal', nombre=''), geometry=dict(type='Point', coordinates=ll(px2utm(Aa, [[x,y]]))[0])))
gj = dict(type='FeatureCollection', metadatos=dict(
    origen='Límite del coto, manchas, aparcamientos y puestos digitalizados de los planos de la S.D.C. Miralbueno (veda 2026-2027 y manchas de caza mayor, noviembre de 2026), encajados sobre la ortofoto PNOA del IGN.',
    precision='Precisión aproximada del límite: unos ±5 m en el sector noroeste (plano detallado 1:15.000) y unos ±10–20 m en el resto; algún quiebro pequeño del límite puede estar suavizado. Por eso el primer aviso salta a 100 m.',
    fecha='2026-12-19', crs='EPSG:4326 (ETRS89 ≈ WGS84)'), features=feats)
json.dump(gj, open(os.path.join(SALIDA, 'coto-lr10222.geojson'),'w'), ensure_ascii=False, separators=(',',':'))
print("limite: %.1f ha, %.2f km de perímetro, %d vértices" % (coto.area/1e4, coto.length/1000, len(coto.exterior.coords)))
print("aparcamientos", sum(f['properties']['tipo']=='aparcamiento' for f in feats), "puestos", sum(f['properties']['tipo']=='puesto_zorzal' for f in feats))
# KML y GPX para otras apps
esc = lambda s: s.replace('&','&amp;').replace('<','&lt;')
def kcoords(c): return ' '.join(f'{a},{b},0' for a,b in c)
pm = []
for f in feats:
    p, g = f['properties'], f['geometry']
    if g['type']=='Polygon':
        estilo = '#limite' if p['tipo']=='limite' else '#mancha'
        nombre = p['nombre'] if p['tipo']=='limite' else 'Mancha caza mayor: '+p['nombre']
        pm.append(f'<Placemark><name>{esc(nombre)}</name><styleUrl>{estilo}</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>{kcoords(g["coordinates"][0])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>')
    elif p['tipo']=='aparcamiento':
        pm.append(f'<Placemark><name>Aparcamiento {p["nombre"]}</name><styleUrl>#aparc</styleUrl><Point><coordinates>{g["coordinates"][0]},{g["coordinates"][1]},0</coordinates></Point></Placemark>')
    else:
        pm.append(f'<Placemark><name>Puesto zorzal</name><styleUrl>#puesto</styleUrl><Point><coordinates>{g["coordinates"][0]},{g["coordinates"][1]},0</coordinates></Point></Placemark>')
kml = f'''<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Coto LR-10222 Miralbueno</name>
<description>{esc(gj["metadatos"]["origen"])} {esc(gj["metadatos"]["precision"])}</description>
<Style id="limite"><LineStyle><color>ffff3814</color><width>4</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style>
<Style id="mancha"><LineStyle><color>ff111111</color><width>3</width></LineStyle><PolyStyle><color>4000e6ff</color></PolyStyle></Style>
<Style id="aparc"><IconStyle><color>ff1b00e3</color></IconStyle></Style>
<Style id="puesto"><IconStyle><color>ff008aff</color><scale>0.6</scale></IconStyle></Style>
{chr(10).join(pm)}
</Document></kml>
'''
open(os.path.join(SALIDA, 'coto-lr10222.kml'),'w').write(kml)
lim = feats[0]['geometry']['coordinates'][0]
gpx = ['<?xml version="1.0" encoding="UTF-8"?>','<gpx version="1.1" creator="coto-miralbueno" xmlns="http://www.topografix.com/GPX/1/1">',
       '<metadata><name>Coto LR-10222 Miralbueno</name></metadata>']
for f in feats:
    if f['properties']['tipo']=='aparcamiento':
        a,b = f['geometry']['coordinates']; gpx.append(f'<wpt lat="{b}" lon="{a}"><name>Aparcamiento {f["properties"]["nombre"]}</name></wpt>')
gpx.append('<trk><name>Límite del coto LR-10222</name><trkseg>' + ''.join(f'<trkpt lat="{b}" lon="{a}"/>' for a,b in lim) + '</trkseg></trk>')
for f in feats:
    if f['properties']['tipo']=='mancha_mayor':
        gpx.append(f'<trk><name>Mancha caza mayor {f["properties"]["nombre"]}</name><trkseg>' + ''.join(f'<trkpt lat="{b}" lon="{a}"/>' for a,b in f['geometry']['coordinates'][0]) + '</trkseg></trk>')
gpx.append('</gpx>')
open(os.path.join(SALIDA, 'coto-lr10222.gpx'),'w').write('\n'.join(gpx)+'\n')
