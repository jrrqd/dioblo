"""Animate the original NPC paintings with planted feet and local prop gestures."""
from math import sin, tau
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'assets' / 'painted'
source = Image.open(root / 'npc.png').convert('RGBA')
frames, size = 16, 112
sheet = Image.new('RGBA', (frames * size, 6 * size))
# NPC row, hand/prop anchor, horizontal and vertical gesture (source pixels).
poses = [(1, .48, .46, 4, -7), (2, .39, .68, 11, -3),
         (3, .60, .37, -4, -9), (4, .34, .66, 8, 3),
         (5, .58, .42, -3, -6), (5, .56, .44, 2, -3)]
for row, (original, hand_x, hand_y, dx, dy) in enumerate(poses):
    cell = source.crop((0, original*256, 256, (original+1)*256))
    cell.putalpha(cell.getchannel('A').point(lambda a: 0 if a < 10 else a))
    # Every quad samples the same continuous deformation at shared corners.
    def offset(x, y, angle):
        u, v = x/256, y/256
        torso = max(0, min(1, (.89-v)/.60))
        head = np.exp(-((u-.55)/.14)**2-((v-.14)/.17)**2)
        hand = np.exp(-((u-hand_x)/.14)**2-((v-hand_y)/.20)**2)
        gesture = (1-np.cos(angle))*.5
        return (x-torso*3*sin(angle)-hand*dx*gesture-head*2*sin(angle),
                y+torso*2.8*sin(angle)-hand*dy*gesture-head*3*gesture)
    for f in range(frames):
        angle = tau*f/frames
        mesh = []
        for y in range(0,256,16):
            for x in range(0,256,16):
                corners = [(x,y),(x,y+16),(x+16,y+16),(x+16,y)]
                mesh.append(((x,y,x+16,y+16),tuple(n for pt in corners for n in offset(*pt,angle))))
        pose = cell.transform(cell.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
        sheet.paste(pose.resize((size,size),Image.Resampling.LANCZOS),(f*size,row*size))
sheet.save(root / 'kraton-idles.webp',quality=82,method=6)
