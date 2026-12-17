"""Bake short-range occlusion into the unused fourth byte of each packed normal.
Run once after characters.py. This reads only the exported clothed meshes.
"""
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
from math import sqrt, cos, sin, exp
import gzip, json, struct

def bake(path):
    buf=bytearray(gzip.decompress(path.read_bytes()))
    n,=struct.unpack_from('<I',buf)
    info=json.loads(buf[4:4+n])
    v,f,todo,edges=[],[],[],[]
    at=4+n
    for part,num,ne,tex in info['parts']:
        base=len(v)
        for i in range(num):
            p=Vector(struct.unpack_from('<hhh',buf,at))/14000
            no=Vector(struct.unpack_from('bbb',buf,at+6)).normalized()
            if part in ['skin','outfit','shoe','hair']:
                todo.append((len(v),at+9,no))
            else:
                buf[at+9]=255
            v.append(p)
            edges.append(set())
            at+=22
        # Alpha-tested hair cards would fill the whole forehead with a shadow.
        if part in ['skin','outfit','shoe']:
            for a,b,c in struct.iter_unpack('<3H',buf[at:at+ne*2]):
                a+=base;b+=base;c+=base
                f.append((a,b,c))
                edges[a].update([b,c]);edges[b].update([a,c]);edges[c].update([a,b])
        at+=ne*2
    bvh=BVHTree.FromPolygons(v,f,all_triangles=True)
    count=26
    hemi=[(sqrt((i+.5)/count),sqrt(1-(i+.5)/count),2.39996323*i) for i in range(count)]
    occ=[0]*len(v)
    for i,addr,no in todo:
        x=no.orthogonal().normalized()
        y=no.cross(x)
        start=v[i]+no*.0012
        offset=i*18.012
        hits=0
        for r,h,a in hemi:
            d=no*h+x*(r*cos(a+offset))+y*(r*sin(a+offset))
            depth=bvh.ray_cast(start,d,.113)[3]
            if depth is not None:
                hits+=exp(-depth*18.)
        occ[i]=hits/count
    for _ in range(2):
        filtered=occ.copy()
        for i,_,_ in todo:
            if edges[i]:
                filtered[i]=occ[i]*.59+.41*sum(occ[j] for j in edges[i])/len(edges[i])
        occ=filtered
    for i,addr,_ in todo:
        buf[addr]=round(255*(1-min(.70,occ[i]*.94)))
    path.write_bytes(gzip.compress(buf,compresslevel=7,mtime=0))
    print(path.name,'baked',len(todo),flush=True)

for path in sorted((Path(__file__).resolve().parents[1]/'assets').glob('person*.bin.gz')):
    bake(path)
