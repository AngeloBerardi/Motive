"""Il salotto di Motive: un caso aperto sul tavolino, fotografato una luce alla volta.
   python3 scena.py <passo> <larghezza> <campioni> [uscita]     passi: tutto base lampada giorno tv telefoni assassino dopo
"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

QUI = os.path.dirname(os.path.abspath(__file__))
IMG = '/home/claude/motive/public/img'
PASSO, LARGO, CAMPIONI = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
USCITA = sys.argv[4] if len(sys.argv) > 4 else f'{QUI}/{PASSO}.png'
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
DOPO = PASSO == 'dopo'
acceso = lambda g: (PASSO in ('tutto', 'dopo') and g != 'giorno') or PASSO == g

# ---------- materiali ----------
def mat(nome, colore=(.8, .8, .8), ruv=.5, metallo=0, trasm=0, ior=1.45, emit=None, forza=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    def v(k, x):
        if k in b.inputs: b.inputs[k].default_value = x
    v('Base Color', (*colore, 1)); v('Roughness', ruv); v('Metallic', metallo); v('Transmission Weight', trasm); v('IOR', ior)
    if emit: v('Emission Color', (*emit, 1)); v('Emission Strength', forza)
    return m

def rumore(m, c1, c2, scala, stira=(1, 1, 1), urto=0.0, scala_urto=60):
    """colore a venature (rumore stirato) e rilievo leggero"""
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stira
    l.new(co.outputs['Object'], mp.inputs['Vector'])
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scala; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .65
    l.new(mp.outputs['Vector'], t.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[0].color = (*c1, 1)
    r.color_ramp.elements[1].position = .68; r.color_ramp.elements[1].color = (*c2, 1)
    l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color'])
    if urto:
        t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = scala_urto; l.new(co.outputs['Object'], t2.inputs['Vector'])
        bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = urto; bu.inputs['Distance'].default_value = .004
        l.new(t2.outputs['Fac'], bu.inputs['Height']); l.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m

LEGNO = rumore(mat('legno', ruv=.28), (.028, .012, .005), (.12, .055, .022), 3.5, (7, .5, 7), .15, 90)
LINO = rumore(mat('lino', ruv=.92), (.42, .36, .27), (.56, .50, .40), 45, urto=.8, scala_urto=260)
MURO = rumore(mat('muro', ruv=.9), (.035, .05, .052), (.05, .07, .07), 2.2, urto=.3, scala_urto=40)
PAVIMENTO = rumore(mat('pavimento', ruv=.45), (.02, .01, .005), (.07, .035, .016), 2, (8, .4, 1))
CERAMICA = mat('ceramica', (.72, .70, .64), .12)
ORO = mat('oro', (.75, .52, .2), .25, 1)
ARGENTO = mat('argento', (.7, .7, .72), .22, 1)
VETRO = mat('vetro', (1, 1, 1), .0, 0, 1, 1.45)
VINO = mat('vino', (.12, .002, .008), .05, 0, .6, 1.34)
CERA = mat('cera', (.82, .72, .52), .45)
NERO = mat('nero', (.006, .006, .008), .25)
SEDIA = rumore(mat('sedia', ruv=.4), (.012, .006, .003), (.045, .022, .01), 5, (8, 8, .6))
CARTA = rumore(mat('carta', ruv=.8), (.62, .53, .38), (.70, .62, .47), 30, urto=.4, scala_urto=200)
CERALACCA = mat('ceralacca', (.25, .008, .01), .3)
STOFFA = rumore(mat('tenda', ruv=.95), (.05, .006, .01), (.11, .014, .02), 25, urto=.5, scala_urto=300)
PANE = rumore(mat('pane', ruv=.8), (.22, .09, .025), (.55, .33, .13), 14, urto=1, scala_urto=45)
FRUTTA = rumore(mat('melagrana', ruv=.32), (.18, .006, .008), (.42, .05, .02), 9)
UVA = mat('uva', (.03, .008, .035), .25)
FOGLIA = mat('foglia', (.012, .045, .012), .45)

def usa(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

def liscia(o):
    for p in o.data.polygons: p.use_smooth = True
    return o

def cubo(nome, dim, pos, m, rz=0, smusso=0.0, rx=0, ry=0):
    me = bpy.data.meshes.new(nome); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * dim[0], v.co.y * dim[1], v.co.z * dim[2]))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nome, me); S.collection.objects.link(o); o.location = pos; o.rotation_euler = (rx, ry, rz); usa(o, m)
    if smusso:
        md = o.modifiers.new('s', 'BEVEL'); md.width = smusso; md.segments = 4; liscia(o)
    return o

def tornio(nome, profilo, pos, m, lati=48, sp=0.0):
    """solido di rotazione: profilo = [(raggio, altezza)]"""
    me = bpy.data.meshes.new(nome); bm = bmesh.new()
    anelli = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (i / lati * math.tau for i in range(lati))] for r, z in profilo]
    for a, b in zip(anelli, anelli[1:]):
        for i in range(lati): bm.faces.new((a[i], a[(i + 1) % lati], b[(i + 1) % lati], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(nome, me); S.collection.objects.link(o); o.location = pos; usa(o, m); liscia(o)
    if sp:
        md = o.modifiers.new('sp', 'SOLIDIFY'); md.thickness = sp; md.offset = 0
    return o

def palla(r, pos, m, scala=(1, 1, 1)):
    me = bpy.data.meshes.new('p'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); S.collection.objects.link(o); o.location = pos; o.scale = scala; usa(o, m); return liscia(o)

def immagine_emit(percorso, forza):
    m = bpy.data.materials.new('img'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
    n.remove(n['Principled BSDF'])
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(percorso); t.extension = 'EXTEND'
    e = n.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = forza
    l.new(t.outputs['Color'], e.inputs['Color']); l.new(e.outputs['Emission'], n['Material Output'].inputs['Surface'])
    return m

def quadro(dim, pos, m, rz=0, rx=0):
    """rettangolo con le coordinate dell'immagine, nel piano XY"""
    w, h = dim[0] / 2, dim[1] / 2
    me = bpy.data.meshes.new('q'); me.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    o = bpy.data.objects.new('q', me); S.collection.objects.link(o); o.location = pos; o.rotation_euler = (rx, 0, rz); usa(o, m); return o

# ---------- schermi ----------
def carattere(n, corpo):
    return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/{n}.otf', corpo)

def schermo(nome, titolo, righe, fondo, tinta, grande=False):
    im = Image.new('RGB', (390, 830), fondo); d = ImageDraw.Draw(im)
    for y in range(830):
        k = max(0, 1 - y / 560); d.line([(0, y), (390, y)], fill=tuple(int(f + (t - f) * k * .35) for f, t in zip(fondo, tinta)))
    c = Image.open(f'{IMG}/corvo.webp').convert('RGBA').resize((150, 134)); im.paste(c, (120, 44), c)
    d.rounded_rectangle((26, 210, 364, 700), 34, fill=tuple(int(f * .55 + t * .225) for f, t in zip((24, 26, 32), tinta)))
    d.text((195, 290), titolo, font=carattere('InterDisplay-Medium', 62 if grande else 42), fill=tinta, anchor='mm')
    for i, r in enumerate(righe): d.text((195, 400 + i * 58), r, font=carattere('Inter-Regular', 37), fill=(235, 232, 226), anchor='mm')
    d.rounded_rectangle((135, 795, 255, 803), 4, fill=(200, 200, 200))
    p = f'{QUI}/schermo-{nome}.png'; im.save(p); return p
SCHERMI = [
    schermo('1', 'Il tuo segreto', ['Eri già stato', 'in questa casa.', '', 'Non dirlo.'], (12, 18, 34), (120, 170, 255)),
    schermo('2', 'Il tuo segreto', ['Il testamento', 'lo hai letto tu.', '', 'Nega.'], (10, 26, 26), (110, 220, 200)),
    schermo('3', 'Un indizio', ['Qualcuno è uscito', 'prima degli altri.', '', 'Chiedi chi.'], (30, 22, 8), (255, 195, 90)),
    schermo('4', 'Il tuo segreto', ['Quella chiave', 'è nella tua', 'tasca.'], (20, 14, 34), (180, 150, 255)),
    schermo('k', 'Sei tu.', ['Colpisci uno', 'di loro.', 'Senza rumore.'], (34, 3, 5), (255, 70, 60), True),
]
def stampa(nome, sorgente, tondo=None, croce=False, misura=(600, 600), taglio=None):
    """una fotografia col bordo bianco, magari segnata a pennarello"""
    f = Image.open(sorgente).convert('RGB'); w, h = f.size; m = min(w, h * misura[0] / misura[1]); x = (w - m) * (taglio if taglio is not None else .5); a = m * misura[1] / misura[0]
    f = f.crop((int(x), int((h - a) / 2), int(x + m), int((h + a) / 2))).resize(misura); im = Image.new('RGB', (misura[0] + 60, misura[1] + 130), (226, 220, 206)); im.paste(f, (30, 30)); d = ImageDraw.Draw(im)
    if tondo: cx, cy, r = tondo; [d.ellipse((cx - r - i, cy - r * .9 - i / 2, cx + r + i / 2, cy + r * .9 + i), outline=(190, 20, 18), width=5) for i in (0, 5, 9)]
    if croce: d.line((60, 60, misura[0], misura[1]), fill=(185, 14, 14), width=22); d.line((misura[0] - 10, 50, 70, misura[1] + 10), fill=(185, 14, 14), width=22)
    p = f'{QUI}/foto-{nome}.png'; im.save(p); return p
def foglio(nome, titolo, righe, tinta=(214, 203, 178)):
    im = Image.new('RGB', (840, 1188), tinta); d = ImageDraw.Draw(im); d.text((80, 80), titolo, font=carattere('InterDisplay-Medium', 58), fill=(40, 34, 30)); d.line((80, 165, 760, 165), fill=(60, 50, 44), width=4)
    r = random.Random(nome); y = 215
    for i in range(righe):
        x = 80
        while x < 700:
            w = r.randint(28, 130); nero = r.random() < .07; d.rectangle((x, y - (6 if nero else 0), min(x + w, 760), y + (22 if nero else 9)), fill=(18, 16, 16) if nero else (92, 82, 74)); x += w + 16
        y += 40 if (i + 1) % 6 else 74
    p = f'{QUI}/foglio-{nome}.png'; im.save(p); return p
def carta_img(percorso, ruv=.45, forza=1.0):
    m = mat('stampa', ruv=ruv); n, l = m.node_tree.nodes, m.node_tree.links; t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(percorso); t.extension = 'EXTEND'; l.new(t.outputs['Color'], n['Principled BSDF'].inputs['Base Color']); return m

# ---------- la stanza ----------
DIVANO = rumore(mat('divano', ruv=.95), (.018, .035, .042), (.035, .06, .068), 30, urto=.6, scala_urto=320)
CUSCINO = rumore(mat('cuscino', ruv=.95), (.20, .085, .02), (.32, .15, .045), 30, urto=.6, scala_urto=300)
CUSCINO2 = rumore(mat('cuscino2', ruv=.95), (.30, .27, .21), (.42, .38, .31), 30, urto=.6, scala_urto=300)
TAPPETO = rumore(mat('tappeto', ruv=1), (.09, .055, .035), (.17, .11, .07), 12, urto=1, scala_urto=400)
SUGHERO = rumore(mat('sughero', ruv=.95), (.16, .085, .035), (.30, .17, .08), 60, urto=.8, scala_urto=200)
FILO = mat('filo', (.5, .012, .012), .7); SMALTO = mat('smalto', (.03, .055, .065), .25); AVORIO = mat('avorio', (.6, .56, .48), .35)
cubo('pavimento', (9, 9, .1), (0, 0, -.05), PAVIMENTO); cubo('tappeto', (3.1, 3.4, .02), (0, .1, .01), TAPPETO, smusso=.008)
cubo('muro', (9, .1, 3.6), (0, 2.55, 1.8), MURO); cubo('muro-dx', (.1, 9, 3.6), (3.2, 0, 1.8), MURO)
# a sinistra una finestra vera: il muro ha un buco, da lì entra il giorno
cubo('m1', (.1, 3.0, 3.6), (-2.75, -1.75, 1.8), MURO); cubo('m2', (.1, 1.2, 3.6), (-2.75, 2.2, 1.8), MURO); cubo('m3', (.1, 1.9, .75), (-2.75, .7, .37), MURO); cubo('m4', (.1, 1.9, 1.0), (-2.75, .7, 3.05), MURO)
for y in (-.22, .69, 1.6): cubo('telaio', (.07, .05, 1.85), (-2.72, y, 1.65), AVORIO, smusso=.006)
for z in (.76, 1.65, 2.55): cubo('traverso', (.07, 1.85, .05), (-2.72, .69, z), AVORIO, smusso=.006)
for i in range(9): tornio('piega', [(.05, .05), (.055, 1.2), (.048, 2.75)], (-2.6, 1.72 + i * .075, 0), STOFFA, 16)
if acceso('giorno') or PASSO == 'giorno':
    q = quadro((3.2, 3.6), (-3.6, .7, 1.7), mat('cielo', emit=(.80, .88, 1.0), forza=3.0), rz=math.pi / 2); q.rotation_euler = (math.pi / 2, 0, math.pi / 2); q.visible_shadow = False
# schermo e mobile basso
cubo('mobile', (2.3, .38, .34), (0, 2.3, .36), SEDIA, smusso=.01); cubo('cornice', (1.94, .06, 1.12), (0, 2.46, 1.27), NERO, smusso=.008)
quadro((1.88, 1.058), (0, 2.425, 1.27), immagine_emit(f'{IMG}/vagone-nove.webp', 1.25) if acceso('tv') else NERO, rx=math.pi / 2)
# la bacheca, a destra dello schermo: fotografie, foglietti e un filo rosso
cubo('bc', (1.14, .035, 1.0), (1.78, 2.48, 1.36), LEGNO, smusso=.006); cubo('bs', (1.06, .02, .92), (1.78, 2.462, 1.36), SUGHERO)
CASI = ['ultima-neve', 'lotto-tredici', 'camera-oscura', 'chi-abitava-qui', 'calici']
CHIODI = []
for i, (x, z, w, r) in enumerate([(1.46, 1.62, .25, .08), (1.82, 1.66, .22, -.05), (2.13, 1.52, .23, .1), (1.52, 1.16, .23, -.09), (1.96, 1.12, .27, .04)]):
    p = quadro((w, w * 1.1), (x, 2.446, z), carta_img(stampa(f'b{i}', f'{IMG}/{CASI[i]}.webp', (330, 300, 120) if i == 2 else None), .35), rx=math.pi / 2); p.rotation_euler.y = r
    CHIODI.append((x, 2.43, z + w * .45)); palla(.014, CHIODI[-1], FILO)
for x, z, r in [(1.74, 1.38, .12), (2.2, 1.24, -.1), (1.34, 1.38, -.1)]: p = quadro((.11, .11), (x, 2.447, z), mat('foglietto', (.75, .6, .18), .8), rx=math.pi / 2); p.rotation_euler.y = r
def filo(punti, r=.0032, m=FILO, molle=.0):
    cu = bpy.data.curves.new('filo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; sp = cu.splines.new('POLY' if not molle else 'NURBS'); sp.points.add(len(punti) - 1)
    for a, b in zip(sp.points, punti): a.co = (*b, 1)
    if molle: sp.use_endpoint_u = True; sp.order_u = 4
    ob = bpy.data.objects.new('filo', cu); S.collection.objects.link(ob); ob.data.materials.append(m); return ob
filo([CHIODI[i] for i in (3, 0, 1, 4, 2, 1)])
# lampada da terra e libri
tornio('stelo', [(.14, 0), (.14, .02), (.012, .03), (.011, 1.42)], (-1.62, 2.12, 0), ORO, 32); LAMPADE = [(-1.62, 2.12, 1.52), (.92, 2.28, .84)]
def paralume(x, y, z, r, h): tornio('paralume', [(r, -h / 2), (r * .72, h / 2)], (x, y, z), mat('tela', (.8, .62, .38), .9, trasm=0, emit=(1, .55, .2), forza=1.5 if acceso('lampada') else 0), 48, .003)
paralume(-1.62, 2.12, 1.52, .23, .3)
for i in range(7): cubo('libro', (.028 + .012 * (i % 3), .17, .2 + .02 * (i % 2)), (-.98 + i * .042, 2.26, .64), [STOFFA, SMALTO, CARTA, DIVANO, CUSCINO][i % 5], 0, .003)
tornio('vaso', [(.0, 0), (.06, 0), (.085, .08), (.05, .19), (.055, .22)], (.98, 2.28, .53), SMALTO, 48, .004)

def cuscino(pos, m, rz=0, rx=0, lato=.42):
    o = palla(1, pos, m, (lato / 2, .075, lato / 2)); o.rotation_euler = (rx, 0, rz); md = o.modifiers.new('c', 'CAST'); md.cast_type = 'CUBOID'; md.factor = .55; o.modifiers.new('l', 'SUBSURF').render_levels = 2; return o
def divano(x, lato):
    g = lambda dx: x + lato * dx
    cubo('base', (.86, 2.35, .3), (g(.05), .28, .2), DIVANO, smusso=.04)
    for k in (-.56, .56): cubo('seduta', (.74, 1.08, .17), (g(-.02), .28 + k, .41), DIVANO, smusso=.055)
    cubo('schienale', (.26, 2.35, .62), (g(.42), .28, .55), DIVANO, smusso=.08)
    for k in (-1.27, 1.27): cubo('bracciolo', (.9, .22, .55), (g(.05), .28 + k, .3), DIVANO, smusso=.07)
divano(-1.5, -1); divano(1.5, 1)
cuscino((-1.62, .95, .68), CUSCINO, 1.25, -.25); cuscino((-1.6, -.35, .67), CUSCINO2, 1.75, -.2); cuscino((1.62, .9, .68), CUSCINO2, -1.2, -.25); cuscino((1.6, -.2, .68), CUSCINO, -1.8, -.2)

# ---------- il tavolino, con il caso aperto ----------
ZT = .46
cubo('piano', (1.42, 2.1, .05), (0, .05, ZT - .025), LEGNO, smusso=.014); cubo('ripiano', (1.2, 1.85, .025), (0, .05, .18), LEGNO, smusso=.006)
for x in (-.62, .62):
    for y in (-.9, 1.0): cubo('gamba', (.07, .07, ZT - .05), (x, y, (ZT - .05) / 2), LEGNO, smusso=.006)
def piana(dim, x, y, rz, m, strato=0): return quadro(dim, (x, y, ZT + .0022 + strato * .0016), m, rz)
FALDONE = rumore(mat('faldone', ruv=.85), (.36, .22, .09), (.46, .30, .14), 18, urto=.3, scala_urto=200)
cubo('faldone', (.62, .44, .003), (-.02, -.02, ZT + .003), FALDONE, .06, .001); cubo('linguetta', (.13, .05, .003), (-.2, .215, ZT + .003), FALDONE, .06, .001)
piana((.27, .38), -.165, -.03, .10, carta_img(foglio('a', 'Verbale', 22), .8), 3); piana((.27, .38), .15, 0, -.07, carta_img(foglio('b', 'Testimoni', 24, (222, 214, 196)), .8), 3)
FT = [(-.05, .30, .2, .22, 'lotto-tredici', None), (.23, .40, .19, -.28, 'camera-oscura', (330, 300, 130)), (-.3, .47, .2, -.12, 'ultima-neve', None), (.02, .62, .19, .1, 'sala-mac', None), (.10, -.42, .2, .16, 'chi-abitava-qui', None), (-.16, -.36, .19, -.2, 'calici', (300, 330, 110))]
for i, (x, y, w, r, n, c) in enumerate(FT): piana((w, w * 1.1), x, y, r, carta_img(stampa(f't{i}', f'{IMG}/{n}.webp', c, DOPO and i == 4), .3), 5 + i)
filo([(-.3, .55, ZT + .02), (-.17, .47, ZT + .018), (-.05, .38, ZT + .02), (.08, .44, ZT + .017), (.23, .48, ZT + .02), (.14, .6, ZT + .018), (.02, .71, ZT + .02)], .0026, molle=1)
filo([(-.05, .38, ZT + .02), (.05, .1, ZT + .022), (.02, -.15, ZT + .019), (.10, -.33, ZT + .024)], .0026, molle=1)
for x, y in [(-.3, .55), (-.05, .38), (.23, .48), (.02, .71), (.10, -.33)]: palla(.009, (x, y, ZT + .022), FILO)
# lente, chiave con targhetta, taccuino con penna, busta sigillata
tornio('ghiera', [(.062, 0), (.066, .003), (.066, .011), (.062, .014)], (-.42, .12, ZT + .014), ORO, 64, .003); tornio('vetro', [(.0, .012), (.04, .010), (.061, .006), (.04, .003), (.0, .001)], (-.42, .12, ZT + .014), VETRO, 64); cubo('manico', (.022, .15, .018), (-.485, -.005, ZT + .02), LEGNO, -.48, .008)
tornio('anello', [(.018, 0), (.021, .003), (.018, .006)], (.44, .22, ZT + .004), ORO, 32, .004); cubo('gambo', (.008, .075, .006), (.452, .165, ZT + .007), ORO, .2, .002); cubo('dente1', (.024, .008, .006), (.47, .136, ZT + .007), ORO, .2, .001); cubo('dente2', (.018, .008, .006), (.466, .152, ZT + .007), ORO, .2, .001); cubo('targa', (.05, .085, .004), (.41, .285, ZT + .005), STOFFA, -.3, .008)
cubo('taccuino', (.16, .22, .018), (.47, .60, ZT + .010), NERO, -.2, .004); cubo('elastico', (.006, .221, .019), (.525, .589, ZT + .0106), STOFFA, -.2); cubo('penna', (.010, .15, .010), (.36, .56, ZT + .007), ORO, .3, .004)
cubo('busta', (.21, .14, .005), (-.02, -.73, ZT + .005), CARTA, -.16, .002); tornio('sigillo', [(.0, .007), (.02, .006), (.026, .0), (.0, .0)], (-.02, -.73, ZT + .008), CERALACCA, 17)
def tazza(x, y, m, rz=0, piena=True):
    tornio('tz', [(.0, .003), (.030, .0), (.038, .012), (.041, .085)], (x, y, ZT), m, 48, .004); a = tornio('mn', [(.021, -.004), (.026, 0), (.021, .004)], (x + .054 * math.cos(rz), y + .054 * math.sin(rz), ZT + .045), m, 32, .003); a.rotation_euler = (math.pi / 2, 0, rz)
    if piena: tornio('caffe', [(.0, .07), (.0385, .07)], (x, y, ZT), mat('caffe', (.02, .008, .003), .06), 40)
tazza(-.56, .42, SMALTO, 2.6); tazza(.56, -.12, AVORIO, .4); tazza(-.55, -.34, AVORIO, 3.4)
RAME = mat('rame', (.62, .24, .10), .28, .85)
def bicchiere(pos, m=RAME): return tornio('bic', [(.0, .004), (.03, .002), (.034, .02), (.037, .11)], pos, m, 48, .0022)
if DOPO:   # un bicchiere rovesciato, e una fotografia barrata
    b = bicchiere((0, 0, 0)); b.location = (.33, .04, ZT + .037); b.rotation_euler = (math.radians(91), 0, math.radians(68))
    pts = []
    for k in range(48): a = k / 48 * math.tau; r = .088 + .018 * math.sin(2 * a + .6) + .012 * math.sin(3 * a + 2) + .006 * math.sin(7 * a); pts.append((r * math.cos(a) * 1.7, r * math.sin(a), 0))
    me = bpy.data.meshes.new('macchia'); me.from_pydata(pts, [], [list(range(48))]); ob = bpy.data.objects.new('macchia', me); S.collection.objects.link(ob); ob.location = (.20, -.06, ZT + .017); ob.rotation_euler.z = .5; usa(ob, mat('vino', (.09, .001, .006), .06))
else: bicchiere((.37, .06, ZT)); tornio('succo', [(.0, .006), (.031, .006), (.0345, .07), (.0, .07)], (.37, .06, ZT), mat('succo', (.95, .45, .12), .05, 0, .9, 1.34), 40)
bicchiere((-.5, .72, ZT))
tornio('ciotola', [(.0, .004), (.05, .0), (.1, .035), (.115, .06)], (.52, .88, ZT), SMALTO, 64, .005)
for _ in range(70): a, r = random.random() * math.tau, random.random() ** .5 * .088; palla(.013, (.52 + r * math.cos(a), .88 + r * math.sin(a), ZT + .045 + .03 * (1 - r / .09) + random.random() * .008), CARTA, (1, .85, .8))
# i telefoni: uno per chi gioca
POSTI = [(-.40, -.60, .22), (-.56, .16, 1.35), (-.52, .93, .5), (.36, -.55, -.2), (.58, .36, -1.25)]
ASSASSINO, TEL = 3, []
for i, (x, y, rz) in enumerate(POSTI):
    cubo('tel', (.098, .202, .01), (x, y, ZT + .009), NERO, rz, .012); on = acceso('assassino' if i == ASSASSINO else 'telefoni'); k = 4 if i == ASSASSINO else i if i < ASSASSINO else i - 1
    if DOPO and i == 4: on = False   # quello di chi non risponde più
    quadro((.088, .19), (x, y, ZT + .0148), immagine_emit(SCHERMI[k], 2.6) if on else NERO, rz); TEL.append((x, y))

# ---------- luci ----------
def area(energia, colore, pos, verso, lato):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energia; l.color = colore; l.size = lato
    o = bpy.data.objects.new('a', l); S.collection.objects.link(o); o.location = pos; o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def punto(energia, colore, pos, r):
    l = bpy.data.lights.new('p', 'POINT'); l.energy = energia; l.color = colore; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); S.collection.objects.link(o); o.location = pos
if acceso('base'):
    area(26, (.28, .44, 1.0), (-3.3, .7, 2.0), (0, .3, .4), 1.6); area(9, (.30, .42, .9), (2.4, .6, 2.6), (0, .6, .4), .8); area(4, (1.0, .72, .45), (.2, -1.9, 2.3), (0, 0, .5), 1.5)
if acceso('lampada'):
    punto(34, (1, .58, .26), (-1.62, 2.12, 1.52), .07); area(20, (1, .60, .28), (.15, .15, 2.35), (0, .1, .4), .28); punto(5, (1, .62, .3), (1.78, 2.05, 2.15), .05)
if PASSO == 'giorno':
    l = bpy.data.lights.new('sole', 'SUN'); l.energy = 11; l.color = (1, .93, .82); l.angle = .012; o = bpy.data.objects.new('sole', l); S.collection.objects.link(o); o.rotation_euler = (Vector((.12, -.02, .46)) - Vector((-2.75, .75, 1.95))).to_track_quat('-Z', 'Y').to_euler()
    area(120, (.85, .92, 1.0), (-2.95, .7, 1.7), (0, .4, .6), 1.8); area(38, (1, .97, .92), (0, -2.4, 2.8), (0, .4, .5), 2.4)
mondo = bpy.data.worlds.new('m'); S.world = mondo; mondo.use_nodes = True; mondo.node_tree.nodes['Background'].inputs['Color'].default_value = (.002, .003, .005, 1)

# ---------- macchina fotografica ----------
cam = bpy.data.cameras.new('c'); cam.lens = 25; cam.sensor_width = 36; o = bpy.data.objects.new('c', cam); S.collection.objects.link(o); S.camera = o
o.location = (0, -2.3, 1.98); mira = Vector((0, .5, .90)); o.rotation_euler = (mira - o.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -.1, ZT)) - o.location).length; cam.dof.aperture_fstop = 2.2
R = S.render; R.engine = 'CYCLES'; R.resolution_x = LARGO; R.resolution_y = LARGO * 2 // 3; cam.shift_y = .0521  # sopra lo schermo c'è spazio per il Corvo
S.cycles.samples = CAMPIONI; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.cycles.max_bounces = 8; S.cycles.transmission_bounces = 8; S.cycles.sample_clamp_indirect = 8
S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = .35
R.image_settings.file_format = 'PNG'; R.filepath = USCITA
bpy.ops.render.render(write_still=True)
# dove stanno le cose nell'inquadratura, per muoverci sopra la pagina
from bpy_extras.object_utils import world_to_camera_view
def dove(p): v = world_to_camera_view(S, o, Vector(p)); return [round(v.x, 4), round(1 - v.y, 4)]
import json
json.dump({'telefoni': [dove((x, y, ZT + .02)) for x, y, _ in POSTI], 'tv': dove((0, 2.42, 1.27)), 'sopra-tv': dove((.5, 2.43, 1.835)), 'caduto': dove((.28, 0, ZT)), 'bacheca': dove((1.78, 2.46, 1.36))}, open(f'{QUI}/punti.json', 'w'))
