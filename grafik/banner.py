import sys; sys.path.insert(0,'.')
from lib import *
import random; random.seed(4)
w=int(sys.argv[1]); smp=int(sys.argv[2]); S=reset(0,smp,w,w*2//5)
world('#ffffff',.012)
fl=mat('fl','#14100d',.22); case=mat('case','#2b2520',.4,.5); unit=mat('unit','#3b342e',.4,.6); un2=mat('un2','#2c2621',.35,.6); hole=mat('hole','#040303',.8); steel=mat('st','#8d857c',.3,.9); led=mat('led','#3a302a',.4); cab=mat('cab','#ff4a08',.35,0,.4)
glow=mat('g','#ff5a12',.5,0,0,'#ff4a08',3.2)
plane(0,80,fl); box((80,.1,14),(0,1.6,7),mat('wall','#0d0a08',.8),0)
W,H,D=1.5,3.6,1.6
def rack(x,empty):
    t=.07
    for sx in(-1,1): box((t,D,H),(x+sx*(W/2-t/2),0,H/2),case,.012,3)
    box((W,D,t),(x,0,H-t/2),case,.012,3); box((W,D,t),(x,0,.09),case,.012,3); box((W,t,H),(x,D/2,H/2),case,.0)
    f=-D/2+.09
    for sx in(-1,1):
        box((.055,.03,H-.3),(x+sx*(W/2-.13),f,H/2),steel if empty else case,.006,2)
    n=17; y0=.24; u=(H-.42)/n
    if empty:
        for i in range(n*2):
            for sx in(-1,1): box((.022,.012,.03),(x+sx*(W/2-.13),f-.013,y0+(i+.5)*u/2),hole,0)
        for sx in(-1,1): box((.018,.018,H-.5),(x+sx*(W/2-.10),D/2-.12,H/2),glow,.005,2)
        box((W-.3,.018,.018),(x,D/2-.12,H-.2),glow,.005,2)
        l=area((x,-.45,H/2),1.0,150,'#ff4d0e',(x,3,H/2)); l.data.shape='RECTANGLE'; l.data.size=1.1; l.data.size_y=3.0
        l2=area((x,D/2-.2,H/2),1.0,60,'#ff4d0e',(x,-9,.4)); l2.data.shape='RECTANGLE'; l2.data.size=1.1; l2.data.size_y=2.6; l2.visible_camera=False; l.visible_camera=False
    else:
        i=0
        while i<n:
            h=random.choice([1,1,1,2,2,3]); h=min(h,n-i); z=y0+(i+h/2)*u; m=random.choice([unit,un2])
            box((W-.24,D-.25,h*u-.022),(x,.06+random.uniform(-.006,.006),z),m,.008,2); fy=-D/2+.185-.0
            if h==1:
                for k in range(9): box((.085,.012,u*.5),(x-.42+k*.094,fy,z),hole,.004,2)
            else:
                for k in range(5): box((.19,.014,h*u-.09),(x-.43+k*.2,fy,z),un2 if m is unit else unit,.008,2)
            box((.016,.012,.016),(x+W/2-.2,fy,z),led,0); i+=h
gap=W+.03
for i in range(0,6): rack(i*gap,i==1)
area((-3,-8,6.5),4,900,'#ffe9dc',(3.2,0,1.6)); area((7,-7,5),4,350,'#ffd9c2',(5,0,1.5)); area((2,-1.2,7),3,160,'#ffffff',(3,0,2))
c=cam((-1.9,-15.5,2.0),(.35,0,1.72),50); c.shift_x=0
render('/home/claude/gfx/banner52-raw.png')
