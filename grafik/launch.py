import sys; sys.path.insert(0,'.')
from lib import *
w_=int(sys.argv[1]); S=reset(0,int(sys.argv[2]),w_,w_*9//16)
world('#ffffff',.5); w=mat('w','#f1ebe0',.2,0,1); k=mat('k','#080403',.32,0,.35); hole=mat('h','#cfc6b8',.5); hk=mat('hk','#1c1613',.4)
plane(0,80,mat('bg','#ff5207',.9))
# rack units stand up from the ground plane: x right, y up in the picture, z towards the camera
cw=1.12; h=.62; g=.13; X=1.02; T=1.25
def unit(x,y,wd,m,z=0,hm=None):
    box((wd,h,T),(x,y,T/2+z),m,.045,4)
    n=5 if wd<2 else 18
    for i in range(n): box((.11,.30,.02),(x-wd/2+.2+i*.145,y,T+z+.002),hm,.008,2)
    sphere((x+wd/2-.15,y,T+z-.01),.045,mat('l','#ff5207',.3,0,0,'#ff5207',1.2) if m is k else hm)
for row in range(4):
    y=1.47-row*(h+g)
    for sx in(-1,1):
        out=row==0 and sx==1
        unit(sx*X+(.62 if out else 0),y+(.14 if out else 0),cw,k if out else w,.35 if out else 0,hk if out else hole)
unit(0,1.47-4*(h+g),2*X+cw,w,0,hole)
area((-5,7,10),3,820,to=(0,0,0)); area((7,-3,6),4,150); area((0,-8,6),5,120)
c=cam((.35,-7.6,13.6),(.35,-.05,.55),62); c.shift_x=-.235
render('/home/claude/gfx/launch-raw.png')
