# Stand-in for a phone camera feed: a realistic desk rendered with the same cameras the pets use.
import bpy, bmesh, math, sys, json, random
from mathutils import Vector
only = sys.argv[1:]
S = json.load(open('shots.json'))
V = lambda p: (p[0], -p[2], p[1])   # three.js -> Blender axes
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 56; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .04
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .25
def mat(name, col, rough=.5, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[((c/255+.055)/1.055)**2.4 if c > 10 else c/255/12.92 for c in col], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if 'coat' in k: b.inputs['Coat Weight'].default_value = k['coat']
    return m
def wood():
    m = mat('wood', (196, 152, 104), .42); n = m.node_tree; b = n.nodes['Principled BSDF']; N = n.nodes.new; L = n.links.new
    tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 5.5, 1); L(tc.outputs['Object'], mp.inputs[0])
    a = N('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.3; a.inputs['Detail'].default_value = 9; a.inputs['Distortion'].default_value = .7; L(mp.outputs[0], a.inputs['Vector'])
    f = N('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 14; f.inputs['Detail'].default_value = 6; L(mp.outputs[0], f.inputs['Vector'])
    r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .3; e[0].color = (.30, .165, .078, 1); e[1].position = .72; e[1].color = (.60, .385, .215, 1); L(a.outputs[0], r.inputs[0])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = .5; L(r.outputs[0], mx.inputs[6]); g = N('ShaderNodeValToRGB'); g.color_ramp.elements[0].position = .35; g.color_ramp.elements[0].color = (.5, .45, .4, 1); g.color_ramp.elements[1].position = .6; L(f.outputs[0], g.inputs[0]); L(g.outputs[0], mx.inputs[7]); L(mx.outputs[2], b.inputs['Base Color'])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .06; L(f.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal']); return m
def add(me, name, mt, smooth=True):
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(mt)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return o
def cube(c, s, mt, bev=.02, rz=0, name='box'):   # c,s in three axes
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(s[0], s[2], s[1]), verts=bm.verts); me = bpy.data.meshes.new(name); bm.to_mesh(me); o = add(me, name, mt)
    o.location = V(c); o.rotation_euler[2] = rz
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = 4; m.harden_normals = False
    return o
def lathe(prof, mt, pos, n=72, name='lathe'):
    vs = []; fs = []
    for r, y in prof:
        for i in range(n): a = 2*math.pi*i/n; vs.append((r*math.cos(a), r*math.sin(a), y))
    for j in range(len(prof)-1):
        for i in range(n): k = (i+1) % n; fs.append((j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); o = add(me, name, mt); o.location = V(pos); return o
def cyl(a, b, r, mt, r2=None):
    A, B = Vector(V(a)), Vector(V(b)); d = B-A; bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(A+B)/2); o = bpy.context.object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(mt)
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    return o
W = wood(); cer = mat('cer', (236, 238, 236), .18, coat=.6); blue = mat('blue', (52, 92, 128), .22, coat=.6); tea = mat('tea', (172, 112, 66), .08); pap = mat('paper', (242, 238, 228), .85)
metal = mat('metal', (176, 180, 186), .3, .9); black = mat('black', (28, 29, 33), .45); key = mat('key', (44, 45, 50), .55); pot = mat('pot', (222, 222, 214), .6); grn = mat('grn', (74, 122, 66), .5); wallm = mat('wall', (226, 222, 214), .9); yel = mat('pencil', (238, 178, 48), .35, coat=.4); wd = mat('wd', (222, 178, 128), .7); pink = mat('er', (222, 128, 124), .7)
def mug(p, m=blue, ang=0, tl=.93):
    r, h = .5, 1.1
    o = [lathe([(0, 0), (r*.8, 0), (r*.9, .02), (r*.97, .09), (r, .2), (r, h-.03), (r-.012, h), (r-.04, h+.004), (r-.06, h-.02), (r-.065, .12), (0, .1)], m, p, name='mug'), lathe([(0, tl), (r-.066, tl)], tea, p)]
    bpy.ops.mesh.primitive_torus_add(major_radius=.29, minor_radius=.062, major_segments=48, minor_segments=16); t = bpy.context.object; t.scale = (.85, 1.15, 1); t.rotation_euler = (math.pi/2, 0, ang); t.location = V((p[0]+math.cos(ang)*(r+.07), p[1]+.56, p[2]-math.sin(ang)*(r+.07))); t.data.materials.append(m)
    for q in t.data.polygons: q.use_smooth = True
def books(p, spec, rz=0):
    y = p[1]
    for i, (w, h, d, col, dx, dr) in enumerate(spec):
        c = mat(f'bk{i}', col, .6); q = rz+dr
        cube((p[0]+dx, y+.02, p[2]), (w, .035, d), c, .012, q); cube((p[0]+dx, y+h-.02, p[2]), (w, .035, d), c, .012, q); cube((p[0]+dx-.02*math.cos(q), y+h/2, p[2]), (w-.08, h-.07, d-.1), pap, .004, q)
        cube((p[0]+dx-(w/2-.015)*math.cos(q), y+h/2, p[2]+(w/2-.015)*math.sin(q)), (.04, h, d), c, .014, q); y += h
def plant(p, s=1):
    lathe([(0, 0), (.36*s, 0), (.46*s, .7*s), (.47*s, .74*s), (.42*s, .74*s), (.4*s, .62*s), (0, .62*s)], pot, p); random.seed(4)
    for i in range(34):
        a = random.random()*6.28; t = random.uniform(.25, 1.05); L = random.uniform(.8, 1.35)*s; bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1); o = bpy.context.object; o.scale = (.13*s, .02*s, .24*s); d = Vector((math.cos(a)*math.sin(t), math.sin(a)*math.sin(t), math.cos(t))); o.location = Vector(V(p))+Vector((0, 0, .66*s))+d*L; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.data.materials.append(grn)
        for q in o.data.polygons: q.use_smooth = True
        b = Vector(V(p))+Vector((0, 0, .6*s)); e = b+d*L; cyl((b.x, b.z, -b.y), (e.x, e.z, -e.y), .012*s, grn)
def laptop(p, rz=0):
    c, s_ = math.cos(rz), math.sin(rz); R = lambda x, z: (p[0]+x*c+z*s_, p[2]-x*s_+z*c)
    x, z = R(0, 0); cube((x, .06, z), (3.7, .1, 2.5), metal, .04, rz)
    for r in range(5):
        for k in range(13): x, z = R(-1.56+k*.26, -.92+r*.26); cube((x, .118, z), (.22, .03, .22), key, .012, rz)
    x, z = R(0, .82); cube((x, .112, z), (1.3, .006, .72), mat('tp', (160, 164, 170), .3, .9), .003, rz)
    o = cube((0, 0, 0), (3.7, 2.35, .07), metal, .03); x, z = R(0, -1.55); o.location = V((x, 1.22, z)); o.rotation_euler = (math.radians(-14), 0, rz)
    m = mat('scr', (70, 96, 130), .15); m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (.22, .38, .62, 1); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .7
    o2 = cube((0, 0, 0), (3.5, 2.15, .02), m, .01); x, z = R(0, -1.505); o2.location = V((x, 1.23, z)); o2.rotation_euler = (math.radians(-14), 0, rz)
def pencil(a, b):
    A, B = Vector(a), Vector(b); d = (B-A).normalized(); cyl(a, b, .045, yel); cyl(b, tuple(B+d*.16), .045, wd, .006); cyl(tuple(A-d*.1), a, .046, pink)
def notebook(p, rz):
    cube((p[0], .035, p[2]), (1.7, .07, 2.3), mat('nb', (46, 78, 74), .7), .03, rz); cube((p[0]+.02, .072, p[2]), (1.6, .01, 2.2), pap, .004, rz)
def pencup(p):
    lathe([(0, 0), (.3, 0), (.31, .02), (.31, .98), (.3, 1), (.27, 1), (.265, .05), (0, .05)], cer, p)
    pencil((p[0]-.1, .2, p[2]), (p[0]-.3, 1.55, p[2]-.12)); cyl((p[0]+.08, .1, p[2]), (p[0]+.26, 1.6, p[2]-.05), .05, blue); cyl((p[0]+.02, .1, p[2]-.08), (p[0]+.04, 1.72, p[2]-.2), .04, black)
def light(pos, tgt, size, en, col=(1, .95, .88)):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = en; l.color = col; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = V(pos); o.rotation_euler = (Vector(V(tgt))-Vector(V(pos))).to_track_quat('-Z', 'Y').to_euler()
base = set(bpy.data.objects)
for sh in S:
    if only and sh['id'] not in only: continue
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    edge = sh.get('edge', 4.2); cube((0, -.12, (edge-9)/2), (18, .24, 9+edge), W, .035, name='desk'); cube((0, 3, -7.2), (30, 14, .2), wallm, 0); cube((0, -5, 0), (40, .1, 40), mat('fl', (120, 104, 92), .8), 0)
    for o in sh['objs']:
        a = o[1:]; {'mug': mug, 'books': books, 'plant': plant, 'laptop': laptop, 'pencil': pencil, 'notebook': notebook, 'pencup': pencup}[o[0]](*a) if o[0] != 'mug' else mug(a[0], {'blue': blue, 'white': cer}[a[1]], a[2])
    light((-3.4, 6.6, 3.9), (0, 0, 0), 1.5, 780); light((4, 5, -4), (0, .4, 0), 4, 170, (.8, .9, 1)); light((0, 8, 2), (0, 0, 0), 9, 260, (1, .97, .94))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .88, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; k = sh['cam']; co.location = V(k['pos']); co.rotation_euler = (Vector(V(k['target']))-Vector(V(k['pos']))).to_track_quat('-Z', 'Y').to_euler()
    c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(k['fov']); c.dof.use_dof = True; c.dof.focus_distance = (Vector(k['pos'])-Vector(k['target'])).length; c.dof.aperture_fstop = 1.0; c.lens_unit = 'FOV'
    sc.render.resolution_x, sc.render.resolution_y = sh['w'], sh['h']; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f"//desk/{sh['id']}.png"; sc.render.filepath = f"{__import__('os').getcwd()}/desk/{sh['id']}.png"
    bpy.ops.render.render(write_still=True); print('DONE', sh['id'], flush=True)
