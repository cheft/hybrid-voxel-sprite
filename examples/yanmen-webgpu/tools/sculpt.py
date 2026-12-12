"""Two original SVOX rigs. Coordinates are voxel centres, Z up, -Y forward."""
import math, random, json, subprocess, base64, gzip
import sys
from pathlib import Path
SKILL = Path(__file__).resolve().parents[3] / "skills" / "hybrid-voxel-sprite" / "scripts"
sys.path.insert(0, str(SKILL))
import svox_cli as s
random.seed(188)
def voxel(x,y,z,c):
    v[x,y,z]=c
def box(x,y,z,X,Y,Z,c):
    for i in range(x,X+1):
        for j in range(y,Y+1):
            for k in range(z,Z+1):voxel(i,j,k,c)
def layer(z,w,d,c,y=0,x=0,cut=2):
    for i in range(-w,w+1):
        a=max(0,abs(i)-w+min(w,d,cut))
        box(i+x,y-d+a,z,i+x,y+d-a,z,c)
def stripe(a,b,c,r=0):
    n=max(map(lambda x,y:abs(x-y),a,b),default=1) or 1
    for t in range(n+1):
        x,y,z=[round(i+(j-i)*t/n) for i,j in zip(a,b)]
        box(x-r,y-r,z-r,x+r,y+r,z+r,c)
def emit(name,offset,parent=None):
    lo=[min(0,min(a))-1 for a in zip(*v)]
    hi=[max(0,max(a))+2 for a in zip(*v)]
    shape=[b-a for a,b in zip(lo,hi)]
    part=s.make_part(name,shape,[-lo[0]+.5,-lo[1]+.5,-lo[2]],parent,offset)
    vol=bytearray(math.prod(shape)*4)
    for (x,y,z),c in v.items():
        a=((z-lo[2])*shape[1]+y-lo[1])*shape[0]+x-lo[0]
        f=random.choice([1,1,1,.965,1.035])
        vol[4*a:4*a+4]=bytes([min(255,round(int(c[i:i+2],16)*f)) for i in (0,2,4)]+[255])
    rig["parts"].append(part)
    s.write_part_albedo(root,part,vol)
    v.clear()

data={}
for q in [True,False]:
    role='qiao' if q else 'murong'
    root=Path('cache',role)
    v={}
    rig=s.new_rig(65)
    black,hair,hair2='151322','211b26','372932'
    skin,shadow=('e39b67','b46b48') if q else ('ffca99','da8764')
    dark,mid,light,trim,lining=('514035','927652','c2a57a','f5ddad','57493c') if q else ('14182f','243154','344670','efb64c','7f2933')
    pant,pale=('c4c2ae','f2e8ce') if q else ('182039','344365')
    red,gold,ivory='b32a21','f1b44b','fff1cc'
    # Crossed lapels, cloud embroidery, wrapped sash and jade buckle.
    for z in range(-8,21):
        w=9+(-z)//3 if z<0 else 7 if z<7 else 8 if z<13 else 9 if z<18 else 7
        d=7+(-z)//4 if z<0 else 6
        layer(z,w,d,mid if q else dark)
        for i in range(-w,w+1):
            y=-d+max(0,abs(i)-w+2)
            col=light if q else mid
            if abs(i)>w-2:col=mid if q else light
            if abs(i)*1.2<z-13:col=ivory
            if abs(abs(i+.2)*1.3-(z-10))<2:col=trim
            if abs(i*1.3-(z-10))<1.2:col=dark
            if not q and (z-abs(i))%6==0 and abs(i)>=4:col=gold
            if z<0:
                col=mid if abs(i)%5 in [0,1] else light
                if abs(i)==-z//2+2:col=dark
                if z==-7:col=trim
                if z==-8:col=lining
            voxel(i,y,z,col)
    for z in range(0,5):
        layer(z,9,7,(dark if q else red) if z in (1,2,3) else trim)
    box(-2,-8,1,2,-7,3,gold)
    box(-1,-9,1,1,-8,3,'416968')
    for i in [-1,1]:
        for z in range(5,21):
            x=round(i*(3+z*.25))
            box(x-1,-6,z,x+1,-5,z,mid if q else light)
            voxel(x-i,-7,z,trim)
    layer(20,7,5,dark)
    layer(21,6,5,mid if q else ivory)
    layer(22,5,4,trim)
    emit('body',(0,0,27))
    # Faces, side locks, hairline and headwear
    for z in range(0,17):
        w=[4,5,6,7][min(z,3)] if z<15 else 6
        layer(z,w,7 if z<14 else 6,skin if z<11 else hair,cut=3)
        for i in range(-w,w+1):
            for j in range(-7,8):
                if (i,j,z) not in v:continue
                if j>1 or (abs(i)>5 and j>-5 and z>4) or (abs(i)>4 and z>=10):
                    voxel(i,j,z,hair2 if (i+j)%6==3 else hair)
    for a in [-1,1]:
        box(a*7,-1,4,a*7,1,7,shadow)
        box(a*8,-1,5,a*8,1,7,skin)
        for k in range(1,6):
            x=k*a
            y=-7+max(k-4,0)
            voxel(x,y-1,8+(k>3),black)
            voxel(x,y,8+(k>3),black)
            voxel(x,y,7,shadow)
            if k in [2,3,4]:voxel(x,y,6,ivory if k==4 else black)
            if k in [2,3]:voxel(x,y,5,black)
            if q:
                voxel(x,y,2 if k<4 else 1,hair)
                voxel(x,y,0 if k<4 else 2,hair)
        if q:
            for z in range(1,6):
                box(5*a,-6,z,5*a,-4,z,hair2)
                box(6*a,-5,z,6*a,-3,z,hair)
        else:
            stripe((6*a,-4,12),(7*a,-5,2),hair)
            box(7*a,-4,3,7*a,-3,9,hair2)
    box(0,-8,4,0,-7,6,skin)
    voxel(0,-8,3,shadow)
    box(-2,-7,2,2,-7,2,'723c35')
    if q:
        for z in range(-2,2):layer(z,3+z,2,hair,-5)
        for z in range(10,20):
            w=[8,9,9,9,9,8,8,7,6,4][z-10]
            layer(z,w,w-1,('554a35','7d704e','98865c','716446','524b39','77684a','99885d','ab996c','93835d','c1ac77')[z-10],cut=4)
        for a in [-1,1]:
            stripe((a*8,-4,11),(a*7,7,15),'b7a276',1)
    else:
        for z in range(11,18):layer(z,8 if z<15 else 7,8 if z<14 else 7,hair2 if z==15 else hair,cut=4)
        layer(12,8,8,gold,cut=4)
        box(-1,-9,11,1,-8,14,gold)
        voxel(0,-10,12,'d53128')
        for z in range(18,24):layer(z,4 if z!=23 else 3,3,trim if z in (18,21) else hair,1)
        box(-7,0,20,7,1,20,trim)
        for n in range(8):
            box(-1,n+2,23+n//3,1,n+4,25+n//3,red if n<5 else 'ea4430')
    emit('head',(0,-1,21),'body')
    # Windblown locks and long split mantle
    for i in range(27):
        w=(8-i//6) if q else (7-i//6)
        for x in range(-w,w+1):
            if i<24+(x*17%5):
                y=i//3-abs(x)//3
                box(x,y,-i,x,y+2,-i,hair2 if (x+i//8)%4==0 else black)
    emit('hair',(0,6,12),'head')
    for i in range(35):
        w=9+i//6
        for x in range(-w,w+1):
            y=i//4-abs(x)//4+round(1.4*math.sin(x*.9))
            if i>29+((x+18)//3)%5:continue
            c=[mid,dark,mid,light,mid,mid,dark][(x+i//12)%7] if q else [mid,dark,mid,light,mid,dark,dark][(x+i//12)%7]
            if abs(x)>=w-1 or i>=28:c=trim if i<=29 or abs(x)==w else lining
            box(x,y,-i,x,y+2,-i,c)
    emit('mantle',(0,5,18),'body')
    for side,a in [('L',1),('R',-1)]:
        for i in range(15):
            layer(-i,3 if i<5 else 5 if i<11 else 4,3 if i<5 else 5 if i<10 else 4,pale if i<10 else pant)
        emit('thigh'+side,(4*a,0,-1),'body')
        for i in range(14):
            layer(-i,4 if i<8 else 3,4 if i<7 else 3,
                pale if i<5 else pant if i<8 else dark if i in (9,12) else hair2)
        emit('leg'+side,(0,0,-12),'thigh'+side)
        for i in range(-2,4):
            layer(i,3,6 if i<2 else 4,mid if i==-2 else black if i<2 else hair2,-2 if i<2 else 0)
        emit('shoe'+side,(0,0,-12),'leg'+side)
        for i in range(-3,13):
            w=4 if i<0 else 5
            layer(-i,w,w,trim if i in (1,10) else mid if i<2 or i>9 else light)
            if not q and 2<=i<=8:
                for x in range(-4,5):
                    if abs(x)+i in (6,9):voxel(x,-5+max(0,abs(x)-3),-i,gold)
        emit('arm'+side,(9*a,0,16),'body')
        for i in range(-2,13):
            w=5 if i<4 else 6 if i<8 else 4
            layer(-i,w,w,light if i<6 else trim if i in (6,8,11) else dark,cut=2)
        emit('sleeve'+side,(0,0,-11),'arm'+side)
        box(-2,-2,-2,2,1,2,skin)
        for k in range(-2,2):
            box(k,-1,2,k,0,5-(k in [-2,1]),skin if k%2==0 else ('f4b684' if q else 'ffdab0'))
        box(2,-3,0,3,-2,3,skin)
        emit('hand'+side,(0,0,-12),'sleeve'+side)
    rig['clips']=[dict(name='breeze',duration=2,loop=True,channels=[dict(part='mantle',channel='rotX',fn='sin',cycles=1,amp=.1)])]
    s.save_json(root/'rig.json',rig)
    for args in [['bake-normal-ao'],['validate','--output',str(root/'report.json')],['pack-atlas','--format','raw_3d','--out',str(root/'raw')]]:
        subprocess.run([sys.executable,str(SKILL / 'svox_cli.py'),*args,'--bundle',str(root)],check=True)
    for p in rig['parts']:
        for kind in ['albedo','normal_ao']:
            raw=(root/'raw'/(p['name']+'.'+kind+'.rgba8.bin')).read_bytes()
            p[kind]=base64.b64encode(gzip.compress(raw,mtime=0)).decode()
    data[role]=rig
Path('src/rigs.json').write_text(json.dumps(data,separators=(',',':')))
