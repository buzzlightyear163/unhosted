import sys; sys.path.insert(0,'.')
from lib import *
which=sys.argv[1]; res=int(sys.argv[2]); smp=int(sys.argv[3])
S=reset(res,smp)
def P(a,r,z=0): return (r*math.cos(math.radians(a)),r*math.sin(math.radians(a)),z)
if which=='a':
    # ring of peers, one lit
    world('#ffffff',.06); BG=mat('bg','#0a0706',1); next(n for n in BG.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value=.12; plane(-1.2,60,BG)
    w=mat('w','#fffaf2',.16,0,1); o=mat('o','#ff4708',.2,0,1,'#ff4205',.62); th=mat('t','#8d857a',.3,.9)
    R=1.95; n=12; k0=45
    tube([P(i*3,R) for i in range(120)],.05,th,True)
    for i in range(n):
        a=k0+i*360/n
        sphere(P(a,R,.12 if i==0 else 0),.56 if i==0 else .37,o if i==0 else w)
    l=bpy.data.lights.new('p','POINT'); l.energy=420; l.color=lin('#ff5a1f')[:3]; l.shadow_soft_size=.5; ob=bpy.data.objects.new('p',l); ob.location=P(45,R,-.62); bpy.context.collection.objects.link(ob)
    area((-5,6,7),4,800); area((6,-3,6),3,220,'#ffd9c4'); area((0,-7,5),5,170)
    cam((0,-2.2,13.2),(0,-.02,0),85)
if which=='b':
    # the ring is a cable, and it's unplugged
    world('#ffffff',.5); plane(-.62,60,mat('bg','#ff5207',.9))
    w=mat('w','#f1ebe0',.2,0,1); st=mat('s','#d9d4cc',.18,1)
    R=1.78; A1=10; A0=119
    pts=[P(A0+i*(360-A0+A1)/160,R) for i in range(161)]
    tube(pts,.235,w)
    dark=mat('d','#1a0a03',.5)
    def rig(parts,ang,flip):
        e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e)
        for q in parts: q.parent=e
        a=math.radians(ang); t=Vector((-math.sin(a),math.cos(a),0))*(-1 if flip else 1)
        e.location=P(ang,R); e.rotation_mode='QUATERNION'; e.rotation_quaternion=t.to_track_quat('Z','Y')
    neck=[(0,-.12),(.235,-.12),(.25,0),(.305,.04),(.305,.11),(.255,.15),(.255,.20),(.325,.24),(.325,.31),(.28,.35),(.32,.42),(.43,.53),(.53,.65),(.58,.78),(.59,.88)]
    def cr(p,k=6):
        o=[]
        q=[p[0]]+p+[p[-1]]
        for i in range(1,len(q)-2):
            a,b,c,d=q[i-1:i+3]
            for j in range(k):
                t=j/k; o.append(tuple(max(0,.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t**3)) for n in(0,1)))
        return o+[p[-1]]
    nk=neck[:2]+cr(neck[2:])
    def body(L):
        o=lathe(nk+[(.59,L-.06),(.575,L-.018),(.54,L),(0,L)],w); b=o.modifiers.new('b','BEVEL'); b.width=.02; b.segments=3; b.limit_method='ANGLE'; return o
    parts=[body(1.2)]
    for k in(-1,1):
        q=lathe([(0,1.1),(.09,1.1),(.09,1.74),(.075,1.80),(.04,1.835),(0,1.84)],st); q.location=(k*.25,0,0); parts.append(q)
    rig(parts,A1,False)
    parts=[body(1.1)]
    for k in(-1,1):
        q=lathe([(0,1.05),(.12,1.05),(.12,1.104),(0,1.104)],dark); q.location=(k*.25,0,0); parts.append(q)
    rig(parts,A0,True)
    area((-4,6,9),4,560); area((6,-2,6),4,170); area((0,-7,5),5,130)
    cam((.02,-2.2,13.4),(.02,.30,0),85)
if which=='c':
    # an open ring with the lit peer in the gap, ink on paper
    world('#ffffff',.5); plane(-.66,60,mat('bg','#f3ede2',.6))
    k=mat('k','#060403',.22,0,.6); o=mat('o','#ff4306',.18,0,1,'#ff4306',.12)
    R=1.72; g=27
    tube([P(45+g+i*(360-2*g)/160,R) for i in range(161)],.40,k)
    for a in(45+g,45-g): sphere(P(a,R),.40,k)
    sphere(P(45,R*1.03,.05),.60,o)
    area((-5,6,8),4,560); area((6,-2,6),3,210); area((0,-7,5),5,110)
    cam((0,-2.2,13.2),(.05,0,0),85)
render(f'/home/claude/gfx/pfp-{which}.png')
