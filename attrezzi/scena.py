"""La tavola di Motive: una scena sola, fotografata una luce alla volta.
   python3 scena.py <passo> <larghezza> <campioni> [uscita]     passi: tutto base candele tv telefoni assassino dopo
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
acceso = lambda g: PASSO in ('tutto', 'dopo') or PASSO == g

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
    d.text((195, 90), '21:47', font=carattere('InterDisplay-Medium', 86), fill=(236, 232, 224), anchor='mm')
    d.rounded_rectangle((26, 200, 364, 690), 34, fill=tuple(int(f * .55 + t * .45 * .5) for f, t in zip((24, 26, 32), tinta)))
    d.text((195, 280), titolo, font=carattere('InterDisplay-Medium', 58 if grande else 40), fill=tinta, anchor='mm')
    for i, r in enumerate(righe):
        d.text((195, 390 + i * 56), r, font=carattere('Inter-Regular', 34), fill=(235, 232, 226), anchor='mm')
    d.rounded_rectangle((135, 795, 255, 803), 4, fill=(200, 200, 200))
    p = f'{QUI}/schermo-{nome}.png'; im.save(p); return p

SCHERMI = [
    schermo('1', 'Il tuo segreto', ['Eri già stato', 'in questa casa.', '', 'Non dirlo.'], (12, 18, 34), (120, 170, 255)),
    schermo('2', 'Il tuo segreto', ['Il testamento', 'lo hai letto tu.', '', 'Nega.'], (10, 26, 26), (110, 220, 200)),
    schermo('3', 'Un indizio', ['Qualcuno è uscito', 'alle nove.', '', 'Chiedi chi.'], (30, 22, 8), (255, 195, 90)),
    schermo('4', 'Il tuo segreto', ['Quella chiave', 'è nella tua', 'tasca.'], (20, 14, 34), (180, 150, 255)),
    schermo('5', 'Un messaggio', ['So che cosa', 'hai fatto', 'a Natale.'], (26, 26, 30), (230, 230, 235)),
    schermo('k', 'Sei tu.', ['Uccidi prima', 'del secondo', 'brindisi.'], (34, 3, 5), (255, 70, 60), True),
]

# ---------- la stanza ----------
cubo('pavimento', (9, 9, .1), (0, 0, -.05), PAVIMENTO)
cubo('muro', (9, .1, 3.6), (0, 2.55, 1.8), MURO)
cubo('muro-sx', (.1, 9, 3.6), (-3.2, 0, 1.8), MURO)
cubo('muro-dx', (.1, 9, 3.6), (3.2, 0, 1.8), MURO)
# tenda a pieghe, a destra del televisore
for i in range(16):
    tornio('piega', [(.055, 0), (.06, 1.2), (.052, 2.5)], (1.62 + i * .075, 2.42 + (i % 2) * .045, 0), STOFFA, 16)
# televisore e mobile basso
cubo('mobile', (2.1, .36, .34), (0, 2.3, .62), SEDIA, smusso=.01)
cubo('cornice', (1.7, .06, .98), (0, 2.46, 1.34), NERO, smusso=.008)
quadro((1.64, .923), (0, 2.425, 1.34), immagine_emit(f'{IMG}/vagone-nove.webp', 1.25 if acceso('tv') else 0) if acceso('tv') else NERO, rx=math.pi / 2)
# quadri alle pareti
for x, z, w, h in [(-1.75, 1.75, .42, .55), (-2.3, 1.45, .3, .38)]:
    cubo('qc', (w, .03, h), (x, 2.49, z), ORO, smusso=.008); cubo('qt', (w - .07, .02, h - .07), (x, 2.47, z), NERO)

# ---------- la tavola ----------
ZT = .76
cubo('piano', (1.36, 2.3, .06), (0, 0, ZT - .03), LEGNO, smusso=.012)
for x in (-.55, .55):
    for y in (-.98, .98): cubo('gamba', (.09, .09, ZT - .06), (x, y, (ZT - .06) / 2), LEGNO, smusso=.008)
cubo('runner', (.44, 2.44, .006), (0, 0, ZT + .003), LINO, smusso=.002)

def sedia(x, y, rz):
    c, s = math.cos(rz), math.sin(rz)
    q = lambda dx, dy, z: (x + dx * c - dy * s, y + dx * s + dy * c, z)
    cubo('seduta', (.44, .42, .05), q(0, 0, .46), SEDIA, rz, .012)
    for dx in (-.19, .19):
        cubo('montante', (.045, .045, 1.02), q(dx, -.19, .51), SEDIA, rz, .008)
        cubo('gambina', (.04, .04, .45), q(dx, .18, .225), SEDIA, rz, .006)
    cubo('testa', (.42, .032, .1), q(0, -.19, .99), SEDIA, rz, .014)
    cubo('listello', (.42, .026, .055), q(0, -.19, .76), SEDIA, rz, .01)

def calice(pos, pieno=.55, flute=False):
    x, y, z = pos
    tornio('piede', [(.0, .0), (.036, .0015), (.034, .004), (.006, .008), (.0045, .095), (.008, .103)], pos, VETRO, 40)
    coppa = [(.008, .103), (.022, .112), (.028, .14), (.029, .2), (.026, .235)] if flute else [(.008, .103), (.034, .12), (.045, .15), (.043, .18), (.035, .205)]
    tornio('coppa', coppa, pos, VETRO, 48, .0014)
    if pieno:
        if flute:
            tornio('liq', [(.0, .11), (.019, .114), (.0255, .14), (.0265, .11 + .11 * pieno), (.0, .11 + .11 * pieno)], pos, mat('spumante', (.95, .72, .28), .03, 0, .92, 1.34), 40)
        else:
            tornio('liq', [(.0, .108), (.031, .122), (.0418, .15), (.0, .15)], pos, VINO, 40)

def posata(x, y, rz, tipo):
    cubo('manico', (.011, .11, .005), (x, y - .03, ZT + .004), ARGENTO, rz, .0025)
    if tipo: cubo('lama', (.018, .09, .002), (x, y + .065, ZT + .003), ARGENTO, rz, .001)
    else:
        cubo('collo', (.022, .03, .004), (x, y + .04, ZT + .004), ARGENTO, rz, .002)
        for k in (-.0075, -.0025, .0025, .0075): cubo('dente', (.0025, .04, .003), (x + k, y + .072, ZT + .004), ARGENTO, rz, .001)

POSTI = [(-.47, -.68, math.pi / 2), (-.47, .08, math.pi / 2), (-.47, .8, math.pi / 2), (.47, -.68, -math.pi / 2), (.47, .08, -math.pi / 2), (.47, .8, -math.pi / 2)]
ASSASSINO = 3
TEL = []
for i, (x, y, rz) in enumerate(POSTI):
    lato = -1 if x < 0 else 1
    tornio('piatto', [(.0, .002), (.085, .003), (.118, .016), (.134, .019), (.134, .014), (.09, .0), (.0, .0)], (x, y, ZT), CERAMICA, 64)
    tornio('filo', [(.129, .0193), (.133, .0196)], (x, y, ZT), ORO, 64)
    # tovagliolo piegato sul piatto
    cubo('tovagliolo', (.075, .15, .012), (x, y, ZT + .022), LINO, random.uniform(-.25, .25), .005)
    posata(x - .165, y, 0, False); posata(x + .165, y, 0, True)
    if DOPO and i == 4:   # il calice caduto e il vino che si allarga
        a = bpy.data.objects.new('caduto', None); S.collection.objects.link(a)
        prima = set(S.collection.objects); calice((0, 0, 0), 0)
        for o in set(S.collection.objects) - prima: o.parent = a
        a.location = (x - .2, y + .13, ZT + .045); a.rotation_euler = (math.radians(96), 0, math.radians(58))
        pts = []
        for k in range(36):
            ang = k / 36 * math.tau; r = .075 + .045 * math.sin(3 * ang) * random.random() + .03 * random.random()
            pts.append((r * math.cos(ang) * 1.7, r * math.sin(ang), 0))
        me = bpy.data.meshes.new('macchia'); me.from_pydata(pts, [], [list(range(36))])
        o = bpy.data.objects.new('macchia', me); S.collection.objects.link(o); o.location = (x - .26, y + .08, ZT + .0068); o.rotation_euler.z = .9
        usa(o, mat('macchia', (.075, .001, .006), .08))
    else:
        calice((x - lato * .08, y + .2, ZT), random.choice([.4, .55, .65]))
    calice((x - lato * .19, y + .17, ZT), .6, True)
    sedia(lato * .9, y + random.uniform(-.04, .04), lato * math.pi / 2 + random.uniform(-.14, .14))
    # telefono accanto al piatto, verso il centro
    tx, ty = x - lato * .2, y - .1 + random.uniform(-.03, .03)
    tz = -lato * .12 + random.uniform(-.2, .2)
    cubo('tel', (.098, .202, .01), (tx, ty, ZT + .011), NERO, tz, .012)
    k = 5 if i == ASSASSINO else i if i < ASSASSINO else i - 1
    on = acceso('assassino') if i == ASSASSINO else acceso('telefoni')
    quadro((.088, .19), (tx, ty, ZT + .0168), immagine_emit(SCHERMI[k], 2.6) if on else NERO, tz)
    TEL.append((tx, ty))
sedia(0, 1.42, math.pi)

# candelabri sul centro
FIAMME = []
def candela(x, y, alta):
    tornio('base', [(.0, 0), (.052, .0), (.048, .012), (.012, .026), (.01, .075), (.022, .083), (.024, .095), (.0, .095)], (x, y, ZT + .006), ORO, 48)
    z = ZT + .1
    tornio('cera', [(.0, 0), (.0125, 0), (.0125, alta - .004), (.009, alta), (.0, alta - .003)], (x, y, z), CERA, 32)
    cubo('stoppino', (.0018, .0018, .012), (x, y, z + alta + .003), NERO)
    FIAMME.append((x, y, z + alta + .026))
for x, y, a in [(-.04, -.46, .2), (.06, -.33, .14), (-.02, .42, .24), (.07, .56, .17), (-.07, .66, .12)]: candela(x, y, a)
for x, y, z in FIAMME:
    fm = mat('fiamma', (1, .5, .1), 1, emit=(1.0, .50, .13), forza=28 if acceso('candele') else 0)
    if acceso('candele'):
        tornio('fiamma', [(.0, -.018), (.0058, -.01), (.0062, -.001), (.0035, .012), (.0, .028)], (x, y, z), fm, 24).visible_shadow = False
        l = bpy.data.lights.new('lc', 'POINT'); l.energy = 2.6; l.color = (1, .50, .18); l.shadow_soft_size = .018
        o = bpy.data.objects.new('lc', l); S.collection.objects.link(o); o.location = (x, y, z + .004)

# al centro: frutta, pane, foglie, la busta col sigillo
tornio('alzata', [(.0, 0), (.06, 0), (.02, .012), (.016, .05), (.12, .065), (.13, .082), (.115, .075), (.0, .07)], (0, .06, ZT + .006), ARGENTO, 64)
for dx, dy, r in [(-.045, .0, .043), (.043, .02, .04), (.005, -.05, .035)]:
    palla(r, (dx, .06 + dy, ZT + .082 + r * .8), FRUTTA)
    tornio('corona', [(.009, 0), (.013, .014)], (dx, .06 + dy, ZT + .08 + r * 1.75), FRUTTA, 7)
for _ in range(46): palla(.0125, (random.gauss(.03, .032), .06 + random.gauss(.045, .03), ZT + .09 + random.random() * .03), UVA)
for _ in range(120):
    y = random.uniform(-1.0, 1.0)
    if abs(y - .06) < .12: continue
    o = palla(.024, (random.gauss(0, .055), y, ZT + .011), FOGLIA, (random.uniform(.9, 1.4), .42, .07)); o.rotation_euler = (random.uniform(-.3, .3), random.uniform(-.3, .3), random.uniform(0, 6.3))
for _ in range(26): palla(.008, (random.gauss(0, .06), random.uniform(-.9, .9), ZT + .014), FRUTTA)
palla(.062, (-.11, -.17, ZT + .04), PANE, (1.25, .85, .7)); palla(.045, (.13, .3, ZT + .032), PANE, (1.2, .9, .7))
cubo('busta', (.21, .14, .006), (.03, -.83, ZT + .01), CARTA, -.22, .002)
tornio('sigillo', [(.0, .007), (.02, .006), (.026, .0), (.0, .0)], (.03, -.83, ZT + .013), CERALACCA, 17)
calice((.02, -.62, ZT + .006), 0, True)

# ---------- luci d'ambiente ----------
def area(energia, colore, pos, verso, lato):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = energia; l.color = colore; l.size = lato
    o = bpy.data.objects.new('a', l); S.collection.objects.link(o); o.location = pos
    o.rotation_euler = (Vector(verso) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
if acceso('base'):
    area(16, (.30, .46, 1.0), (-2.6, -.5, 2.2), (0, .3, .8), 1.2); area(10, (.35, .5, 1.0), (-1.2, 1.7, 2.6), (-2, 2.5, 1.2), .5); area(8, (1.0, .55, .25), (2.6, 1.6, 2.2), (1.9, 2.5, 1.2), .4)    # la notte dalla finestra
    area(9, (.30, .42, .9), (2.4, 1.6, 2.4), (0, .6, .7), .8)
    area(3, (1.0, .72, .45), (.2, -1.7, 2.3), (0, 0, .76), 1.5)

mondo = bpy.data.worlds.new('m'); S.world = mondo; mondo.use_nodes = True
bg = mondo.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.002, .003, .005, 1)

# ---------- macchina fotografica ----------
cam = bpy.data.cameras.new('c'); cam.lens = 35; cam.sensor_width = 36
o = bpy.data.objects.new('c', cam); S.collection.objects.link(o); S.camera = o
o.location = (0, -2.6, 2.08)
mira = Vector((0, .2, 1.0))
o.rotation_euler = (mira - o.location).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = (Vector((0, -.25, ZT)) - o.location).length; cam.dof.aperture_fstop = 1.8

R = S.render; R.engine = 'CYCLES'; R.resolution_x = LARGO; R.resolution_y = LARGO * 9 // 16
S.cycles.samples = CAMPIONI; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.cycles.max_bounces = 8; S.cycles.transmission_bounces = 8; S.cycles.sample_clamp_indirect = 8
S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = .35
R.image_settings.file_format = 'PNG'; R.filepath = USCITA
bpy.ops.render.render(write_still=True)

# dove stanno le cose nell'inquadratura, per muoverci sopra la pagina
from bpy_extras.object_utils import world_to_camera_view
def dove(p):
    v = world_to_camera_view(S, o, Vector(p)); return [round(v.x, 4), round(1 - v.y, 4)]
import json
json.dump({'telefoni': [dove((x, y, ZT + .02)) for x, y in TEL], 'assassino': ASSASSINO, 'fiamme': [dove(f) for f in FIAMME], 'tv': dove((0, 2.42, 1.42)), 'caduto': dove((POSTI[4][0] - .2, POSTI[4][1] + .1, ZT))}, open(f'{QUI}/punti.json', 'w'))
