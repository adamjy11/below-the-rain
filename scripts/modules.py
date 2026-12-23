"""Build reusable architecture in metres. Arguments use the runtime's Y up convention."""
import bpy, os, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
for name,rgb,metal,rough in [
 ('alloy',(.16,.21,.26),.79,.29),('seal',(.022,.03,.047),.26,.52),
 ('brass',(.46,.23,.09),.71,.32),('porcelain',(.4,.48,.51),.28,.37),
 ('amber',(1,.33,.065),0,.29),('ice',(.29,.84,1),0,.27)]:
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.metallic=metal;m.roughness=rough;mats[name]=m
 m.use_nodes=True
 inputs=m.node_tree.nodes.get('Principled BSDF').inputs
 inputs['Base Color'].default_value=(*rgb,1)
 inputs['Metallic'].default_value=metal
 inputs['Roughness'].default_value=rough
def piece(group,name,x,y,z,w,h,d,bevel=.012):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 o=bpy.context.object;o.name=group+'_'+name;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(mats[name])
 m=o.modifiers.new('Edge radii','BEVEL');m.width=min(bevel,min(w,h,d)*.21);m.segments=2
 o.modifiers.new('Face normals','WEIGHTED_NORMAL')
def f(*a):piece('bay',*a)
f('alloy',0,0,0,.45,.46,4,.04)
f('seal',-.19,.36,0,.11,.31,3.99)
f('brass',-.236,.275,0,.055,.065,3.986)
f('alloy',-.112,2,0,.34,3.65,.14)
for side in [-1,1]:
 f('seal',-.121,2,side*.083,.15,3.63,.039)
 f('alloy',-.168,2,side*1.11,.112,3.61,.042)
f('porcelain',-.29,2,0,.044,3.63,.08)
f('seal',-.269,3.56,0,.1,.22,3.98)
for i in range(5): f('alloy',-.315,.58+i*.074,0,.195,.026,3.96)
f('alloy',-.287,.5,0,.53,.082,3.965)
for z in [-1.68,1.68]:
 f('seal',-.43,.35,z,.085,.29,.14)
 f('brass',-.47,.37,z,.05,.095,.085)
def rail(*a):piece('rail',*a)
rail('alloy',0,.085,0,.36,.17,3.995,.035)
rail('seal',0,.173,0,.19,.08,3.95)
rail('alloy',0,.63,0,.133,1.16,.16)
rail('brass',0,1.182,0,.171,.088,3.993)
for y in [.34,.56,.77,.98]:rail('alloy',0,y,0,.035,.034,3.99)
rail('seal',0,.305,0,.28,.34,.38,.026)
rail('amber',0,.328,0,.294,.106,.391)
rail('alloy',0,.404,0,.32,.052,.418)
def lamp(*a):piece('lamp',*a)
lamp('alloy',0,.18,0,.65,.36,.65,.055)
lamp('seal',0,.6,0,.39,.7,.39,.04)
lamp('brass',0,.91,0,.492,.11,.492)
lamp('ice',0,1.11,0,.31,.33,.31)
lamp('alloy',0,1.32,0,.56,.107,.56)
for x in [-.188,.188]:
 for z in [-.188,.188]: lamp('alloy',x,1.12,z,.06,.389,.06)
bpy.context.view_layer.update()
if os.getenv('BLENDER_QA'):
 sys.path.insert(0,os.environ['BLENDER_QA'])
 import qa_check
 for group in ['rail','lamp','bay']:
  q=qa_check.run(objects=[o.name for o in bpy.context.scene.objects if o.name.startswith(group+'_')],profile='game',eps=.0001)
  print(group,q['pass'],q['errors'][:5],q['warnings'][:3])
  assert q['pass']
bpy.ops.wm.save_as_mainfile(filepath=str(root/'modules.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/modules.glb'),export_apply=True,export_format='GLB')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'public/modules.glb'))
print('GLB objects:',len(bpy.context.scene.objects))
assert len(bpy.context.scene.objects)==40
