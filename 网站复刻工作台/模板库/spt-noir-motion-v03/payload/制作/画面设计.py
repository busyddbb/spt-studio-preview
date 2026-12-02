from PIL import Image, ImageOps, ImageDraw, ImageFont
from pathlib import Path
import math
root=Path(__file__).resolve().parents[1]
src=root/'制作'/'摄影底图'
out=root/'site'/'media'
def font(n,b=True):return ImageFont.truetype('C:/Windows/Fonts/'+('arialbd.ttf' if b else 'arial.ttf'),n)
def photo(key,size):return ImageOps.fit(Image.open(src/(key+'.jpg')).convert('RGB'),size)
def save(im,id):im.convert('RGB').save(out/(id+'.webp'),quality=88,method=5)
def type_(d,xy,t,n,col):d.text(xy,t,font=font(n),fill=col,stroke_width=0)
def plate(im,code,title,light='#f3efe5'):
 d=ImageDraw.Draw(im);w,h=im.size
 d.rectangle((0,h-60,w,h),fill='#121513');type_(d,(24,h-45),'SPT STUDIO    /    VISUAL STUDIES',20,light);type_(d,(w-96,h-46),code,20,light);return im
# A cinematic still, a portrait-format architecture study and a night sequence.
save(photo('street',(1660,920)),'lead');save(photo('form',(780,1000)),'architecture');save(photo('blocks',(1480,820)),'city')
im=photo('coast',(1080,850));d=ImageDraw.Draw(im);type_(d,(44,32),'Low Tide',112,'#f9f4db');save(plate(im,'01','Low Tide'),'tide')
im=Image.new('RGB',(1080,850),'#c35032');d=ImageDraw.Draw(im)
for i in range(52):
 x=60+i*19;d.line((x,171,x,296 if i%5 else 341),fill='#1e1814',width=3)
d.ellipse((500,358,919,777),fill='#f4cf91')
for i in range(16):d.arc((501+i*9,359+i*9,918-i*9,776-i*9),-80,220,fill='#312c25',width=2)
type_(d,(54,42),'FREQ.  02',98,'#251d18');type_(d,(50,601),'88.4',107,'#f0e2c4');save(plate(im,'02',''),'signal')
im=photo('form',(1080,850));d=ImageDraw.Draw(im);d.rectangle((34,39,266,178),fill='#dbff42');type_(d,(49,41),'AXIS',72,'#161817');type_(d,(51,133),'SPACE STUDY',21,'#161817');save(plate(im,'03',''),'axis')
im=Image.new('RGB',(1080,850),'#ddd6c3');d=ImageDraw.Draw(im);type_(d,(33,16),'RIDGELINE',112,'#293f43')
for i,c in enumerate(['#c6b8a2','#9d9686','#6b7c73','#344f50','#203e40']):
 pts=[(x,320+i*83+60*math.sin(x/171+i*.94)+45*math.sin(x/79+i*1.4)) for x in range(0,1100,10)]
 d.polygon(pts+[(1100,850),(0,850)],fill=c)
save(plate(im,'04',''),'ridge')
im=photo('street',(1080,850));d=ImageDraw.Draw(im);type_(d,(39,23),'NIGHT /',118,'#faf7d6');type_(d,(38,143),'SHIFT',118,'#faf7d6');save(plate(im,'05',''),'night')
im=Image.new('RGB',(1080,850),'#96a7b1');d=ImageDraw.Draw(im)
d.ellipse((160,-27,1010,823),fill='#181c23')
for i in range(20,402,9):d.ellipse((585-i,398-i,585+i,398+i),outline='#404955',width=1)
d.ellipse((410,223,760,573),fill='#f06a36');d.ellipse((575,388,595,408),fill='#161419');type_(d,(41,44),'PHASE',85,'#eee9d8');save(plate(im,'06',''),'phase')
im=Image.new('RGB',(1600,820),'#171918');d=ImageDraw.Draw(im)
for i,t in enumerate(['SPT STUDIO','FRAME BY FRAME','SPT STUDIO','FRAME BY FRAME']):type_(d,(-24+i%2*150,-85+i*214),t,215,'#d14c37' if i%2 else '#e7e1cc')
save(im,'type')