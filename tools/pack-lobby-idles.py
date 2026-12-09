"""Bake role-specific performances from the six Kraton paintings."""
from math import cos, sin, pi, tau
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np

root = Path(__file__).resolve().parents[1] / 'assets' / 'painted'
source = Image.open(root / 'kraton-attendants.webp').convert('RGBA')
frames, size = 24, 112
sheet = Image.new('RGBA', (12 * size, 12 * size))
# A shared mesh keeps the hems, feet and meditation mat pinned.
coords = np.arange(0, 257, 8)
x, y = np.meshgrid(coords, coords)
def influence(cx, cy, rx, ry):
    return np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)

def deform(cell, row, phase):
    breath = sin(tau*phase)
    gesture = sin(pi*phase)**4
    upper = np.clip((229-y)/153,0,1)
    dx = upper * breath * 1.1
    dy = -upper * breath * 2
    def shift(cx,cy,rx,ry,right,down):
        w=influence(cx,cy,rx,ry)
        dx[:] += right*w
        dy[:] += down*w
    if row==0:  # Kiai bows over his staff and draws his prayer beads upward.
        shift(137,41,32,43,7*gesture,10*gesture)
        shift(165,122,24,40,-7*gesture,-17*gesture)
    elif row==1:  # Quartermaster hoists her shoulder straps; the lantern follows late.
        shift(104,77,48,53,3*gesture,-13*gesture)
        shift(146,112,47,31,0,-14*gesture)
        swing=sin(tau*phase)*gesture
        shift(114,177,19,29,17*swing,-6*gesture)
    elif row==2:  # The scholar tips her face down and follows the moving leaf.
        shift(111,54,29,33,4*gesture,8*gesture)
        shift(153,106,33,27,-3*gesture,-4*gesture)
    elif row==3:  # Raise and plant the spear, then bring the shield in front.
        shift(61,69,17,100,-4*gesture,-10*gesture)
        shift(175,137,39,56,-15*gesture,-11*gesture)
    elif row==4:  # The wrist leads the wayang, the shoulder follows.
        shift(170,94,30,25,-5*gesture,-6*gesture)
        shift(108,53,30,35,4*gesture,-2*gesture)
    else:  # The seated ascetic counts beads, draws them up, then bows.
        shift(126,204,22,27,8*gesture,-17*gesture)
        shift(126,117,30,35,0,8*gesture)
        shift(134,167,39,30,0,-3*breath)
    return warp(cell,dx,dy)

def warp(cell,dx,dy):
    mesh=[]
    for j in range(len(coords)-1):
        for i in range(len(coords)-1):
            corners=((j,i),(j+1,i),(j+1,i+1),(j,i+1))
            uv=tuple(v for a,b in corners for v in (x[a,b]-dx[a,b],y[a,b]-dy[a,b]))
            mesh.append(((i*8,j*8,(i+1)*8,(j+1)*8),uv))
    return cell.transform(cell.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)

def turn_leaf(pose,phase):
    # Project one manuscript leaf across its diagonal binding. The outer edge
    # lifts up toward the reader before settling onto the opposite stack.
    if not .14 < phase < .84:
        return
    t=(phase-.14)/.70
    angle=pi*(.5-.5*cos(pi*t))
    def point(u,v):
        return (132+15*v+34*u*cos(angle),103+15*v-21*u*cos(angle)-29*u*sin(angle))
    draw=ImageDraw.Draw(pose)
    light=int(29*sin(angle))
    draw.polygon([point(0,0),point(1,0),point(1,1),point(0,1)],
                 fill=(217+light,181+light,114+light,255),outline='#866237')
    for v in (.24,.48,.72):
        draw.line([point(.16,v),point(.84,v)],fill='#997647',width=1)

for row in range(6):
    left,top=row%3*256,row//3*256
    cell=source.crop((left,top,left+256,top+256))
    if row==4:
        # Separate the puppet and its rod from the actor at the grip.
        box=(147,0,236,89)
        puppet=Image.new('RGBA',cell.size)
        puppet.paste(cell.crop(box),box[:2])
        cell.paste((0,0,0,0),box)
    for f in range(frames):
        phase=f/frames
        pose=deform(cell,row,phase)
        if row==2:
            turn_leaf(pose,phase)
        if row==4:
            gesture=sin(pi*phase)**4
            angle=19*sin(tau*phase)-9*sin(2*tau*phase)
            swinging=puppet.rotate(angle,Image.Resampling.BICUBIC,center=(177,91))
            pose.alpha_composite(swinging,(round(-5*gesture),round(-6*gesture)))
        sheet.paste(pose.resize((size,size),Image.Resampling.LANCZOS),(f%12*size,(row*2+f//12)*size))
sheet.save(root / 'kraton-role-idles.webp',quality=84,method=6)

# Eleven poses per attendant, from a greeting to screen left through the
# resting painting to a greeting to screen right. Feet stay registered.
greetings=Image.new('RGBA',(11*size,6*size))
head_centres=[(137,41),(146,58),(111,54),(132,51),(108,53),(123,117)]
for row,(hx,hy) in enumerate(head_centres):
    x0,y0=row%3*256,row//3*256
    cell=source.crop((x0,y0,x0+256,y0+256))
    if row==4:
        puppet=Image.new('RGBA',cell.size)
        puppet.paste(cell.crop(box),box[:2])
        cell.paste((0,0,0,0),box)
    for col in range(11):
        side=(col-5)/5
        amount=abs(side)
        head=influence(hx,hy,26,32)
        dx=side*(12*head+4*influence(hx,hy+39,40,40))
        head_lift=[5,-4,-12,-5,-3,8][row]
        dy=amount*head_lift*head
        if row==0:  # Gather the beads and bow in acknowledgement.
            dy-=amount*16*influence(164,119,24,33)
        elif row==1:  # Raise the lantern toward the visitor.
            lamp=influence(115,166,25,43)
            dx+=side*15*lamp
            dy-=amount*24*lamp
        elif row==2:  # Lower the manuscript as the face lifts.
            dy+=amount*15*influence(144,108,48,24)
        elif row==3:  # Draw the shield in and bring the spear upright.
            dx-=amount*12*influence(176,139,37,52)
            dx+=side*8*influence(63,51,16,69)
            dy-=amount*10*influence(176,139,37,52)
        elif row==4:
            dx+=side*12*influence(173,94,27,24)
            dy-=amount*7*influence(173,94,27,24)
        else:  # Raise clasped hands while dipping the chin.
            dy-=amount*18*influence(125,203,26,29)
        pose=warp(cell,dx,dy)
        if row==4:
            prop=puppet.rotate(-side*33,Image.Resampling.BICUBIC,center=(177,91))
            pose.alpha_composite(prop,(round(side*12),round(-amount*7)))
        greetings.paste(pose.resize((size,size),Image.Resampling.LANCZOS),(col*size,row*size))
greetings.save(root / 'kraton-greetings.webp',quality=84,method=6)
