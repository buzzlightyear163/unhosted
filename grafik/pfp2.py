import sys; sys.path.insert(0,'.')
from lib import *
which=sys.argv[1]; res=int(sys.argv[2]); smp=int(sys.argv[3])
S=reset(res,smp)
def P(a,r,z=0): return (r*math.cos(math.radians(a)),r*math.sin(math.radians(a)),z)
world('#ffffff',.5); w=mat('w','#f1ebe0',.2,0,1); k=mat('k','#080403',.32,0,.35)
plane(-.72,60,mat('bg','#ff5207',.9))
def rod(a,b,r,m): return tube([a,b],r,m)
if which=='d':   # U: an open ring with a peer dropping in
    r=.47; X=1.12; top=1.35; cy=-.62
    pts=[(-X,top-i*(top-cy)/20,0) for i in range(20)]+[(X*math.cos(math.radians(180+i*3)),cy+X*math.sin(math.radians(180+i*3)),0) for i in range(61)]+[(X,cy+i*(top-cy)/20,0) for i in range(1,21)]
    tube(pts,r,w)
    for sx in(-1,1): sphere((sx*X,top,0),r,w)
    sphere((0,.95,.05),.52,k)
if which=='e':   # a U cut out of rack units, one of them pulled out
    cw=1.12; h=.62; g=.13; X=1.02; T=.95
    for row in range(4):
        y=1.47-row*(h+g)
        for sx in(-1,1):
            out=(row==0 and sx==1)
            o=box((cw,h,T),(sx*X+(.42 if out else 0),y+(.0 if out else 0),-.2),k if out else w,.045,4)
    box((2*X+cw,h,T),(0,1.47-4*(h+g),-.2),w,.045,4)
if which=='f':   # the ring of peers, one of them just got the site
    R=1.72; n=9
    tube([P(i*3,R) for i in range(120)],.11,w,True)
    for i in range(n): sphere(P(50+i*40,R),.60 if i==0 else .46,k if i==0 else w)
area((-4,6,9),4,560); area((6,-2,6),4,170); area((0,-7,5),5,130)
cam(((.14 if which=='e' else 0),-2.2,13.3),((.14 if which=='e' else 0),.05 if which!='e' else -.03,0),85)
render(f'/home/claude/gfx/pfp-{which}.png')
