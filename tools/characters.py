"""Export only clothed geometry, weight maps and pivots from MPFB in Blender.
Run with blender -b --python tools/characters.py -- 0 (repeat through 3).
All models use the CC0 MakeHuman system pack. Units are metres, Y up, +Z forward.
"""
import bpy, os, sys, json, struct, gzip, subprocess, shutil
from pathlib import Path
from bl_ext.blender_org.mpfb.services.humanservice import HumanService as H
from bl_ext.blender_org.mpfb.services.targetservice import TargetService as T
root=Path(os.getenv('MPFB_DATA',Path.home()/'Documents/mpfb_user_data/data'))
data=Path(__file__).resolve().parents[1]/'assets'
style=int(sys.argv[-1])
female=style%2!=0
hair,cloth,skin,brow=[
    ('short02','male_casualsuit06','young_caucasian_male','eyebrow005'),
    ('ponytail01','female_casualsuit02','young_caucasian_female','eyebrow009'),
    ('short04','male_casualsuit06','young_african_male','eyebrow004'),
    ('afro01','female_casualsuit02','young_african_female','eyebrow009')
][style]
bpy.ops.wm.read_factory_settings(use_empty=True)
info=T.get_default_macro_info_dict()
info.update(gender=int(not female),age=[.46,.43,.475,.39][style],
            muscle=[.74,.54,.68,.69][style],weight=[.5,.44,.56,.485][style],
            height=[.52,.49,.53,.52][style],proportions=.58,
            race=[dict(asian=.105,caucasian=.705,african=.19),dict(asian=.235,caucasian=.69,african=.075),
                  dict(asian=.055,caucasian=.15,african=.795),dict(asian=.116,caucasian=.192,african=.692)][style])
body=H.create_human(macro_detail_dict=info)
rig=H.add_builtin_rig(body,'mixamo')
def attach(typ,key):
    file=next((root/typ.lower()/key).glob('*.mhclo'))
    before=set(bpy.context.scene.objects)
    H.add_mhclo_asset(str(file),body,asset_type=typ,subdiv_levels=0)
    return next(o for o in bpy.context.scene.objects if o not in before and o.type=='MESH')
parts={'skin':body,'outfit':attach('Clothes',cloth),'shoe':attach('Clothes','shoes05'),'hair':attach('Hair',hair),
       'eyes':attach('Eyes','high-poly'),'brow':attach('Eyebrows',brow),'lash':attach('Eyelashes','eyelashes01')}
bpy.context.view_layer.update()
# Bake facial and hand detail after fitting garments and removing covered skin.
for name in ['skin','outfit']:
    sub=parts[name].modifiers.new('Surface polish','SUBSURF')
    sub.levels=1;sub.render_levels=1
bpy.context.view_layer.update()
def vec(v):return [round(f,6) for f in (v.x,v.z,-v.y)]
bones=list(rig.data.bones);boneIndex={b.name:i for i,b in enumerate(bones)}
joints=[[b.name.split(':')[-1],boneIndex.get(b.parent.name,-1) if b.parent else -1,vec(rig.matrix_world@b.head_local),vec(rig.matrix_world@b.tail_local)] for b in bones]
def tex(folder,key,w):
    source=root/folder/key
    material=next(source.glob('*.mhmat'))
    reference=next(line.split(maxsplit=1)[1] for line in material.read_text().splitlines() if line.startswith('diffuseTexture '))
    return convert(source/reference,w)
def convert(file,w):
    out=file.stem+'.webp'
    subprocess.run([shutil.which('cwebp') or '/opt/homebrew/bin/cwebp','-quiet','-q','89','-resize',str(w),'0',str(file),'-o',str(data/out)],check=True)
    return out
textures={'skin':tex('skins',skin,2048),'outfit':tex('clothes',cloth,1024),'shoe':tex('clothes','shoes05',512),
'hair':tex('hair',hair,1024),'brow':tex('eyebrows',brow,512),'lash':tex('eyelashes','eyelashes01',256),
'eyes':convert(root/'eyes/materials'/('brown_eye.png' if style!=1 else 'green_eye.png'),512)}
def write_lod(lod):
    if lod:
        for name in ['skin','outfit']:parts[name].modifiers[-1].show_viewport=False
        bpy.context.view_layer.update()
    meta={'joints':joints,'parts':[],'bottom':100}
    packed=bytearray()
    dg=bpy.context.evaluated_depsgraph_get()
    for name,obj in parts.items():
        obj=obj.evaluated_get(dg)
        m=obj.data;m.calc_loop_triangles()
        uv=m.uv_layers.active.data
        indices=[];lookup={};n=0
        gids={g.index:boneIndex[g.name] for g in obj.vertex_groups if g.name in boneIndex}
        verts=m.vertices
        low=3;hi=0
        for tri in m.loop_triangles:
            for vi,li in zip(tri.vertices,tri.loops):
                u,v=uv[li].uv
                key=(vi,round(u*4096),round(v*4096))
                if key not in lookup:
                    vert=verts[vi]
                    pt=vec(obj.matrix_world@vert.co)
                    normal=vec(obj.matrix_world.to_3x3()@vert.normal)
                    influences=sorted([(x.weight,gids[x.group]) for x in vert.groups if x.group in gids and x.weight>0.0001],reverse=True)[:4]
                    if name in ['hair','eyes','brow','lash']: influences=[(1,boneIndex['mixamorig:Head'])]
                    if not influences:raise RuntimeError((name,vi,pt))
                    influences+= [(0,0)]*(4-len(influences))
                    total=sum(vv[0] for vv in influences)
                    weights=[round(vv[0]*255/total) for vv in influences]
                    weights[0]+=255-sum(weights)
                    packed.extend(struct.pack('<3h3bB2h4B4B',*[round(s*14000) for s in pt],*[round(s*126) for s in normal],0,round(u*14000),round(v*14000),*[x[1] for x in influences],*weights))
                    low=min(low,pt[1]);hi=max(hi,pt[1])
                    lookup[key]=n;n+=1
                indices.append(lookup[key])
        assert n<65536
        packed.extend(struct.pack('<%dH'%len(indices),*indices))
        meta['parts'].append([name,n,len(indices),textures[name]])
        meta['bottom']=min(meta['bottom'],low)
        print('Packed',name,n,len(indices)//3,low,hi)
    header=json.dumps(meta,separators=(',',':')).encode('utf8')
    with gzip.open(data/f'person{style}{lod}.bin.gz','wb',compresslevel=7) as f:
        f.write(struct.pack('<I',len(header)));f.write(header);f.write(packed)

write_lod('')
write_lod('far')
