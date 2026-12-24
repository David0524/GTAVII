"""A quick look at a baked dish outside the game (Cycles, soft key and fill): check.py dish.bin sheet_dir out.png tile=picture.png@u,v,s ... For work only."""
import sys, struct, json, math, bpy, numpy as np
from mathutils import Vector
f, out, el, az, dm, st = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7]); tiles = [(a.split('@')[0], [float(x) for x in a.split('@')[1].split(',')]) for a in sys.argv[7:]]
b = open(f, 'rb').read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); s = h['steps'][int(st)]; at = 4 + n + s['at']
a = np.frombuffer(b, np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('u', '<u2', 2), ('a', 'u1', 4), ('b', 'u1', 4)]), s['verts'], at); I = np.frombuffer(b, '<u2', s['index'], at + s['verts'] * 24).reshape(-1, 3)
P = a['p'][:, :3] * h['scale']; P = np.c_[P[:, 0], -P[:, 2], P[:, 1]]; U = a['u'] / 65535; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
for pic, (u0, v0, sz) in tiles:
    c = U[I].mean(1); m = (c[:, 0] >= u0) & (c[:, 0] < u0 + sz) & (c[:, 1] >= v0) & (c[:, 1] < v0 + sz); F = I[m]
    me = bpy.data.meshes.new('m'); me.from_pydata(P.tolist(), [], F.tolist()); l = me.uv_layers.new(); q = U[F.ravel()]; l.data.foreach_set('uv', np.c_[(q[:, 0] - u0) / sz, 1 - (q[:, 1] - v0) / sz].ravel()); me.shade_smooth(); nn = a['n'][:, :3] / 127.; nn = np.c_[nn[:, 0], -nn[:, 2], nn[:, 1]]; me.normals_split_custom_set(nn[F.ravel()].tolist())
    o = bpy.data.objects.new('m', me); S.collection.objects.link(o); mt = bpy.data.materials.new('m'); mt.use_nodes = True; t = mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(pic); bs = mt.node_tree.nodes['Principled BSDF']; mt.node_tree.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .4; me.materials.append(mt)
lo, hi = P.min(0), P.max(0); c = Vector((lo + hi) / 2); R = float(np.linalg.norm(hi - lo)) / 2; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.angle = .6 if len(sys.argv) else .6; cam.data.clip_start = .01
E, A = math.radians(el), math.radians(az); d = Vector((math.cos(E) * math.cos(A), math.cos(E) * math.sin(A), math.sin(E))); cam.location = c + d * R * dm; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.8, .8, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
L = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); S.collection.objects.link(L); L.data.size = .3; L.data.energy = 3; L.location = c + Vector((-.3, .35, .6)); L.rotation_euler = (c - L.location).to_track_quat('-Z', 'Y').to_euler()
S.render.engine = 'CYCLES'; S.cycles.samples = 16; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 900, 650; S.render.filepath = out; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .8; bpy.ops.render.render(write_still=True)
