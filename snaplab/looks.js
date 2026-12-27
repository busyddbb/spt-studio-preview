'use strict';
// Numeric IDs 0–5 belong to the first edition and are stored on existing prints.
// The ring order is independent of the IDs so the old album stays readable.
const Looks=(()=>{
  const groups=[
    {title:'热门',ids:[0,1,6,7,8,9]},
    {title:'人像',ids:[10,11,12,13,14,15]},
    {title:'电影',ids:[16,17,18,19,20,2]},
    {title:'创意',ids:[21,22,23,3,4,5]}
  ];
  // Each curve maps the five levels from black through middle gray to white.
  // The three color offsets target shadows, midtones and highlights.
  const presets=[
    ['原色','原色'],['胶片','经典胶片'],
    ['黑白','银盐黑白',{curve:[5,51,126,208,251],sat:0,lo:[0,0,0],mid:[0,0,0],hi:[0,0,0],edge:.29,grain:.20}],
    ['鱼眼','鱼眼'],['万花','万花镜'],['像素','像素'],
    ['CCD','千禧 CCD',{curve:[1,53,139,216,255],sat:1.19,lo:[-9,5,19],mid:[-10,4,11],hi:[-2,2,8],skin:[5,1,-3],green:[-8,1,20],fringe:1.3,grain:.125,edge:.30,flash:.16,digital:780}],
    ['奶油','奶油柔光',{curve:[24,84,152,205,246],sat:.76,lo:[7,2,0],mid:[6,3,-6],hi:[5,2,-9],skin:[5,3,0],soft:.17,glow:.23}],
    ['港风','复古港风',{curve:[3,42,115,187,247],sat:1.23,lo:[-9,15,11],mid:[10,1,-17],hi:[10,3,-9],red:[16,-10,-2],green:[-17,4,12],skin:[-4,5,1],edge:.4,grain:.17,glow:.10}],
    ['青橙','电影青橙',{curve:[3,51,122,193,248],sat:1.04,lo:[-21,15,29],mid:[-14,4,10],hi:[14,3,-10],warm:[14,3,-16],skin:[3,1,-4],green:[-19,-3,34],blue:[-12,13,1],edge:.22,grain:.07}],
    ['冷白','清透冷白',{curve:[7,73,150,214,255],sat:.82,lo:[-7,4,15],mid:[-5,2,13],hi:[-5,2,10],skin:[6,5,5],soft:.09,glow:.1}],
    ['蜜桃','蜜桃粉',{curve:[17,82,147,201,251],sat:.93,lo:[12,0,10],mid:[10,-3,6],hi:[6,0,2],warm:[5,-3,10],skin:[-1,2,-1],green:[8,2,-4],soft:.11,glow:.11}],
    ['日杂','日杂清新',{curve:[20,91,156,218,251],sat:.78,lo:[-10,9,16],mid:[-14,9,3],hi:[-6,5,-5],skin:[10,0,0],green:[6,10,5],blue:[0,12,3],grain:.055}],
    ['柔焦','梦幻柔焦',{curve:[12,64,132,194,247],sat:.89,lo:[3,-3,18],mid:[7,-5,5],hi:[8,1,-1],soft:.39,glow:.56,radius:1.5,edge:.13}],
    ['日落','落日金',{curve:[4,61,139,208,255],sat:1.13,lo:[14,-2,8],mid:[23,1,-23],hi:[15,2,-29],green:[18,1,-13],skin:[-10,4,6],flare:true,glow:.17,grain:.08}],
    ['暖棕','美拉德',{curve:[11,47,109,180,235],sat:.59,lo:[12,3,-3],mid:[16,2,-15],hi:[11,5,-7],warm:[6,-4,-7],green:[15,-5,-10],edge:.26,grain:.09}],
    ['森系','森系绿',{curve:[6,62,122,186,238],sat:.96,lo:[-10,10,7],mid:[-15,10,-5],hi:[-1,5,-6],skin:[12,-3,3],green:[-18,8,1],blue:[-4,13,-10],edge:.31,grain:.105}],
    ['负片','褪色负片',{curve:[31,75,123,177,235],sat:.8,lo:[-5,4,14],mid:[5,-3,-3],hi:[11,5,-14],green:[7,-3,-6],grain:.22,edge:.13,soft:.065}],
    ['钨丝','钨丝夜景',{curve:[1,38,97,178,241],sat:1.11,lo:[-13,0,20],mid:[-26,-7,17],hi:[11,-2,-3],warm:[19,-6,-8],blue:[-5,8,15],edge:.34,glow:.37,halation:true,grain:.18}],
    ['灰调','低饱和灰',{curve:[15,61,118,171,228],sat:.31,lo:[-2,3,4],mid:[-4,1,4],hi:[4,4,2],skin:[5,1,-2],edge:.16,grain:.085}],
    ['蓝调','蓝调时刻',{curve:[3,42,100,171,237],sat:.67,lo:[-3,3,27],mid:[-18,2,28],hi:[1,6,16],skin:[8,1,-4],blue:[-10,2,18],soft:.06,edge:.24}],
    ['直闪','千禧直闪',{curve:[0,41,139,222,255],sat:.91,lo:[1,-4,7],mid:[8,2,4],hi:[0,0,3],skin:[12,5,6],flash:.47,edge:.66,grain:.085}],
    ['VHS','VHS 录像',{curve:[17,62,122,185,236],sat:1.06,lo:[10,-4,13],mid:[9,-3,10],hi:[-12,8,13],digital:504,fringe:4.8,tape:true,edge:.23,grain:.24}],
    ['霓虹','霓虹夜色',{curve:[2,40,108,180,250],sat:1.18,lo:[18,-6,34],mid:[20,-23,20],hi:[-16,6,18],blue:[-9,21,23],red:[17,-14,15],green:[-29,9,25],glow:.18,edge:.34}]
  ].map(([short,title,recipe],id)=>({short,title,recipe,id}));
  const order=groups.flatMap(r=>r.ids);
  const clamp=v=>Math.min(1,Math.max(0,v));
  const softstep=v=>{v=clamp(v);return v*v*(3-2*v)};
  const tables=new Map();
  function table(id){
    if(tables.has(id))return tables.get(id);
    const p=presets[id].recipe,out=new Uint8ClampedArray(33*33*33*4);
    const {curve:c,sat,lo,mid,hi,skin,warm,green,blue,red}=p;
    function curve(value){
      const u=clamp(value/255)*4,k=Math.min(3,Math.floor(u)),t=u-k;
      const a=c[k],b=c[k+1],m1=k===0?b-a:(b-c[k-1])*.5,m2=k===3?b-a:(c[k+2]-a)*.5;
      return a+t*(m1+t*(3*(b-a)-2*m1-m2+t*(2*(a-b)+m1+m2)));
    }
    for(let z=0,o=0;z<33;z++)for(let y=0;y<33;y++)for(let x=0;x<33;x++,o+=4){
      const r=x*8,g=y*8,b=z*8;
      const l=.239*r+.677*g+.084*b;
      const lum=curve(l),u=l/255;
      const sh=1-softstep((u-.08)*2.06),hl=softstep((u-.46)*2.04),md=1-sh-hl;
      const chroma=Math.max(r,g,b)-Math.min(r,g,b);
      const face=softstep((r-b+2)/58)*softstep((r-g+5)/30)*softstep((g-b+19)/34)*(1-softstep((r-g-77)/84));
      const amber=softstep((r-b)/76)*softstep((r-g+8)/55);
      const foliage=softstep((g-b)/73)*softstep((g-r+50)/100);
      const aqua=softstep((b-r)/62)*softstep((b-g+30)/66);
      const crimson=softstep((r-g)/130)*softstep((r-b)/104);
      const exaggerate=sat>1?(sat-1)*(1-.58*softstep(chroma/255)):sat-1;
      const saturation=1+exaggerate-.09*face*Math.max(0,sat-.96);
      for(let ch=0;ch<3;ch++){
        const col=ch===0?r:ch===1?g:b;
        let value=lum+((curve(col)-lum)*.48+(col-l)*.52)*saturation+lo[ch]*sh+mid[ch]*md+hi[ch]*hl;
        if(skin)value+=face*skin[ch];
        if(warm)value+=amber*warm[ch];
        if(green)value+=foliage*green[ch];
        if(blue)value+=aqua*blue[ch];
        if(red)value+=crimson*red[ch];
        if(value>237)value=237+18*(1-Math.exp((237-value)/18));
        if(value<8)value=8*Math.exp((value-8)/8);
        out[o+ch]=value;
      }
      out[o+3]=255;
    }
    tables.set(id,out);return out;
  }
  // Tetrahedral interpolation, with the 512 possible fractional offsets
  // pre-sorted. The same 33^3 display-space LUT is sampled for stills and movies.
  const stride=[4,132,4356],offsetA=new Uint16Array(512),offsetB=new Uint16Array(512);
  const wa=new Uint8Array(512),wb=new Uint8Array(512),wc=new Uint8Array(512),wd=new Uint8Array(512);
  for(let i=0;i<512;i++){
    const frac=[i&7,(i>>3)&7,i>>6],sorted=[0,1,2].sort((a,b)=>frac[b]-frac[a]);
    const [a,b,c]=sorted.map(k=>frac[k]);
    offsetA[i]=stride[sorted[0]];offsetB[i]=offsetA[i]+stride[sorted[1]];
    wa[i]=8-a;wb[i]=a-b;wc[i]=b-c;wd[i]=c;
  }
  function colorize(raw,lut){
    const d=raw.data;
    for(let i=0,n=d.length;i<n;i+=4){
      const r=d[i],g=d[i+1],b=d[i+2];
      const f=(r&7)|((g&7)<<3)|((b&7)<<6);
      const a=(r>>3)*4+(g>>3)*132+(b>>3)*4356;
      const h=a+offsetA[f],j=a+offsetB[f],k=a+4492;
      const A=wa[f],B=wb[f],C=wc[f],D=wd[f];
      d[i]=(lut[a]*A+lut[h]*B+lut[j]*C+lut[k]*D+4)>>3;
      d[i+1]=(lut[a+1]*A+lut[h+1]*B+lut[j+1]*C+lut[k+1]*D+4)>>3;
      d[i+2]=(lut[a+2]*A+lut[h+2]*B+lut[j+2]*C+lut[k+2]*D+4)>>3;
    }
  }
  const pool={};
  function buffer(key,w,h){
    const ctx=pool[key]??=Optics.canvas(w,h).getContext('2d',{alpha:false,willReadFrequently:true});
    if(ctx.canvas.width!==w)ctx.canvas.width=w;
    if(ctx.canvas.height!==h)ctx.canvas.height=h;
    return ctx;
  }
  const dust=Optics.canvas(193,193),dustCtx=dust.getContext('2d');
  const grains=dustCtx.createImageData(193,193);
  let seed=923518;
  for(let i=0;i<grains.data.length;i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    grains.data[i]=grains.data[i+1]=grains.data[i+2]=(seed>>>24);
    grains.data[i+3]=255;
  }
  dustCtx.putImageData(grains,0,0);
  function light(ctx,x,y,r,color){
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    color.forEach(([position,value])=>grad.addColorStop(position,value));
    ctx.fillStyle=grad;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  }
  function sensor(d,W,H,p){
    const row=new Uint8ClampedArray(W*4);
    const f=Math.max(1,Math.round(p.fringe*W/1200));
    for(let y=0;y<H;y++){
      const start=y*W*4;
      row.set(d.subarray(start,start+4*W));
      const wobble=p.tape?Math.round((Math.sin(y*.138)+Math.sin(y*.017)*1.8)*W/900):0;
      const scan=p.tape&&y%2?-.078:0;
      for(let x=0;x<W;x++){
        const pos=Math.max(0,Math.min(W-1,x+wobble));
        const l=Math.max(0,pos-f)*4,r=Math.min(W-1,pos+f)*4;
        const k=pos*4,j=start+x*4;
        d[j]=row[k]*(.67+scan)+row[l]*.33;
        d[j+1]=row[k+1]*(1+scan);
        d[j+2]=row[k+2]*(.61+scan)+row[r+2]*.39;
      }
    }
  }
  function scatter(ctx,p,w,h){
    // Reduce luminance to a small image before the diffusion pass. Processing
    // only the highlights keeps clear shadows in the night and portrait looks.
    const f=Math.min(.5,168/Math.max(w,h)),m=Math.max(1,Math.round(w*f)),n=Math.max(1,Math.round(h*f));
    const mip=buffer('highlights',m,n);
    mip.imageSmoothingQuality='medium';
    mip.drawImage(ctx.canvas,0,0,m,n);
    const k=62/(p.radius||1)/Math.max(w,h);
    const lowW=Math.max(1,Math.round(w*k)),lowH=Math.max(1,Math.round(h*k));
    const low=buffer('diffuse',lowW,lowH);
    low.imageSmoothingQuality='medium';
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';
    if(p.soft){
      low.drawImage(mip.canvas,0,0,lowW,lowH);
      ctx.globalAlpha=p.soft;ctx.drawImage(low.canvas,0,0,w,h);
    }
    if(p.glow){
      const raw=mip.getImageData(0,0,m,n),v=raw.data;
      for(let i=0;i<v.length;i+=4){
        const k=softstep((v[i]*.28+v[i+1]*.60+v[i+2]*.12-92)/128);
        if(p.halation){
          const red=v[i];
          v[i]=k*red;v[i+1]=v[i+1]*k*.24;v[i+2]*=k*.10;
        }else{v[i]*=k;v[i+1]*=k;v[i+2]*=k}
      }
      mip.putImageData(raw,0,0);low.drawImage(mip.canvas,0,0,lowW,lowH);
      ctx.globalCompositeOperation='screen';ctx.globalAlpha=p.glow;
      ctx.drawImage(low.canvas,0,0,w,h);
    }
    ctx.restore();
  }
  function grade(ctx,id,w,h,mini){
    const p=presets[id].recipe;
    const factor=p.digital?Math.min(1,p.digital/Math.max(w,h)):1;
    const dw=Math.max(1,Math.round(w*factor)),dh=Math.max(1,Math.round(h*factor));
    const device=factor===1?ctx:buffer('sensor',dw,dh);
    if(device!==ctx)device.drawImage(ctx.canvas,0,0,dw,dh);
    const raw=device.getImageData(0,0,dw,dh);
    colorize(raw,table(id));
    if(p.fringe)sensor(raw.data,dw,dh,p);
    device.putImageData(raw,0,0);
    ctx.save();
    if(device!==ctx){ctx.imageSmoothingEnabled=true;ctx.drawImage(device.canvas,0,0,w,h)}
    if(p.glow||p.soft)scatter(ctx,p,w,h);
    if(p.edge){
      const shade=p.sat===0?'rgba(6,6,6,':'rgba(4,9,17,';
      light(ctx,w*.5,h*.455,Math.hypot(w,h)*.538,[[0,shade+'0)'],[.3,shade+'0)'],[1,shade+p.edge+')']]);
    }
    if(p.flash){
      ctx.globalCompositeOperation='screen';
      light(ctx,w*.48,h*.425,Math.max(w,h)*.49,[[0,'rgba(247,249,255,'+p.flash+')'],[1,'rgba(235,241,255,0)']]);
    }
    if(p.flare){
      ctx.globalCompositeOperation='screen';
      light(ctx,w*.064,h*-.1,w*.8,[[0,'rgba(255,192,87,.76)'],[.55,'rgba(255,108,24,.23)'],[1,'rgba(255,74,20,0)']]);
    }
    if(p.grain){
      ctx.globalCompositeOperation='overlay';
      ctx.globalAlpha=p.grain*(mini?.66:1);
      ctx.fillStyle=ctx.createPattern(dust,'repeat');
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  function render(ctx,source,options){
    const {width:w,height:h}=ctx.canvas;
    const mini=Math.max(w,h)<320;
    const id=options.mode,amount=id===0?0:clamp((options.strength??100)/100);
    const plain={...options,mode:0};
    if(!amount)return Optics.render(ctx,source,plain);
    const recipe=presets[id].recipe;
    if(!Optics.render(ctx,source,recipe?plain:options))return false;
    if(recipe)grade(ctx,id,w,h,mini);
    if(amount<1){
      const {x,y,w:sw,h:sh}=Optics.crop(source,plain,w,h);
      ctx.save();ctx.imageSmoothingQuality=w>1200?'high':'medium';ctx.globalAlpha=1-amount;
      ctx.drawImage(source,x,y,sw,sh);ctx.restore();
    }
    return true;
  }
  return {presets,groups,order,render};
})();
