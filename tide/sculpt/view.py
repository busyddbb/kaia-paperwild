# 快速看样：python view.py tonk → 三个角度（Cycles）
import bpy, sys, math, numpy as np, importlib, os
from mathutils import Vector
def render(F_, out, W=1500, H=700, faceimg=None, spp=28, views=((14, 0), (150, 0), (-38, 0)), dist=1.12, cy=.95, bg='#cfe3ea'):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='cycles'); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.72, .82, .95, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .65
    Y = lambda P: np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
    def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    me = bpy.data.meshes.new('m'); me.from_pydata(Y(F_.V).tolist(), [], F_.T.tolist()); me.normals_split_custom_set_from_vertices(Y(F_.N).tolist()); C = np.concatenate([lin(F_.C), F_.A[:, None]], 1).astype('f4'); a = me.color_attributes.new('C', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.reshape(-1)); b = me.color_attributes.new('M', 'FLOAT_COLOR', 'POINT'); b.data.foreach_set('color', np.concatenate([F_.M[:, :3], np.ones((len(F_.M), 1))], 1).astype('f4').reshape(-1))
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'C'; am = nt.nodes.new('ShaderNodeVertexColor'); am.layer_name = 'M'; sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(am.outputs[0], sp.inputs[0]); nt.links.new(at.outputs[0], bs.inputs['Base Color']); inv = nt.nodes.new('ShaderNodeMapRange'); inv.inputs[3].default_value = .75; inv.inputs[4].default_value = .12; nt.links.new(sp.outputs[0], inv.inputs[0]); nt.links.new(inv.outputs[0], bs.inputs['Roughness']); mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = .45; nt.links.new(sp.outputs[1], mm.inputs[0]); nt.links.new(mm.outputs[0], bs.inputs['Metallic'])
    me.materials.append(m)
    fo = None
    if F_.face:
        f = F_.face; fm = bpy.data.meshes.new('f'); fm.from_pydata(Y(f['p']).tolist(), [], f['t'].tolist()); uv = fm.uv_layers.new(name='uv'); L = np.array([l.vertex_index for l in fm.loops]); uv.data.foreach_set('uv', f['uv'][L].reshape(-1)); fm.normals_split_custom_set_from_vertices(Y(f['n']).tolist()); m2 = bpy.data.materials.new('f'); m2.use_nodes = True; nt = m2.node_tree; bs = nt.nodes['Principled BSDF']; ti = nt.nodes.new('ShaderNodeTexImage')
        if faceimg and os.path.exists(faceimg): ti.image = bpy.data.images.load(os.path.abspath(faceimg)); nt.links.new(ti.outputs[0], bs.inputs['Base Color']); nt.links.new(ti.outputs[1], bs.inputs['Alpha']); bs.inputs['Roughness'].default_value = .3; fm.materials.append(m2); fo = fm
    n = len(views); g = bpy.data.meshes.new('g'); g.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); gm = bpy.data.materials.new('g'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.46, .62, .60, 1); g.materials.append(gm); sc.collection.objects.link(bpy.data.objects.new('g', g))
    for i, (yaw, _) in enumerate(views):
        x = (i - (n - 1) / 2) * dist * 1.42
        for d in (me, fo):
            if d is None: continue
            o = bpy.data.objects.new('o', d); o.location = (x, 0, 0); o.rotation_euler = (0, 0, math.radians(yaw)); sc.collection.objects.link(o)
    def light(k, loc, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    light(0, (-3.5, -4.5, 5), 330, 2.4, (1, .93, .82)); light(1, (4, 3.5, 3.5), 260, 2, (.7, .82, 1))
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = dist * 1.42 * n; co = bpy.data.objects.new('c', cam); el = math.radians(9); co.location = (0, -10 * math.cos(el), cy + 10 * math.sin(el)); co.rotation_euler = (math.radians(90) - el, 0, 0); sc.collection.objects.link(co); sc.camera = co; sc.render.filepath = os.path.abspath(out); sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    n = sys.argv[1]; K, m = importlib.import_module(n).make(); S = (os.environ.get('SC_OUT') or 'out/'); os.makedirs(S, exist_ok=True); K.F.save('../js/fig/%s.js' % n, m); render(K.F, S + n + '.png', faceimg=S + 'face_' + n + '.png')
