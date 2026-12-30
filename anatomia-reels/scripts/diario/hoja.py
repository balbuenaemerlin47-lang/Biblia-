import sys,glob
from PIL import Image,ImageDraw
d,o,c=sys.argv[1],sys.argv[2],int(sys.argv[3]);F=sorted(glob.glob(d+'/*.jpg'));w=int(sys.argv[4]) if len(sys.argv)>4 else 300;h=w*16//9
R=-(-len(F)//c);S=Image.new('RGB',(c*w,R*h))
for i,f in enumerate(F):
    m=Image.open(f).resize((w,h));ImageDraw.Draw(m).text((8,8),f[-10:-4],fill='white');S.paste(m,(i%c*w,i//c*h))
S.save(o,quality=88)
