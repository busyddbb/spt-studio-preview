'use strict';
// Both the monitor and the print renderer use the same normalized geometry.
// Inputs are same-origin work samples or a local frame prepared in memory.
const Optics=(()=>{
  const canvas=(w,h)=>{
    const c=document.createElement('canvas'); c.width=w;c.height=h;return c;
  };
  const small=canvas(120,80), pixels=small.getContext('2d',{willReadFrequently:true});
  const grain=canvas(192,192),g=grain.getContext('2d');
  const noise=g.createImageData(192,192);
  for(let i=0;i<noise.data.length;i+=4){
    const shade=Math.floor(255*Math.random());
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=shade;noise.data[i+3]=255;
  }
  g.putImageData(noise,0,0);
  const crop=(src,s,W,H)=>{
    const iw=src.videoWidth||src.naturalWidth||src.width,ih=src.videoHeight||src.naturalHeight||src.height;
    const base=Math.max(W/iw,H/ih)*s.zoom*(s.full?1:1.04);
    const w=iw*base,h=ih*base;
    return {w,h,x:(W-w)*s.x,y:(H-h)*s.y};
  };
  function falloff(ctx,W,H,strength){
    const radius=Math.hypot(W,H)*.5214;
    const light=ctx.createRadialGradient(.50*W,.44*H,.18*Math.min(W,H),.5*W,.48*H,radius);
    light.addColorStop(0,'rgba(3,4,6,0)');light.addColorStop(1,'rgba(3,4,8,'+strength+')');
    ctx.fillStyle=light;ctx.fillRect(0,0,W,H);
  }
  function film(ctx,W,H,mono){
    if(!('filter' in ctx)){
      const d=ctx.getImageData(0,0,W,H),data=d.data;
      for(let i=0;i<data.length;i+=4){
        if(mono){
          data[i]=data[i+1]=data[i+2]=(data[i]*.26+data[i+1]*.64+data[i+2]*.1-120)*1.2+122;
        }else{
          data[i]=data[i]*1.08+6;data[i+1]=data[i+1]*1.025+3;data[i+2]=data[i+2]*.88;
        }
      }
      ctx.putImageData(d,0,0);
    }
    ctx.save();
    falloff(ctx,W,H,mono?.42:.33);
    if(!mono){
      ctx.globalCompositeOperation='screen';
      const leak=ctx.createRadialGradient(W*1.04,H*.86,0,W,H*.89,W*.42);
      leak.addColorStop(0,'rgba(255,165,36,.82)');
      leak.addColorStop(.3,'rgba(251,55,11,.58)');
      leak.addColorStop(1,'rgba(192,16,9,0)');
      ctx.fillStyle=leak;ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation='lighten';ctx.fillStyle='#19162a';ctx.fillRect(0,0,W,H);
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='rgba(255,213,142,.12)';ctx.fillRect(0,0,W,H);
    }
    ctx.globalCompositeOperation='overlay';ctx.globalAlpha=mono?.27:.18;
    ctx.fillStyle=ctx.createPattern(grain,'repeat');ctx.fillRect(0,0,W,H);
    ctx.restore();
  }
  // Lens projection is cached for the live display. Fractional parts are
  // stored separately so a single bilinear sample works at both resolutions.
  const cache=[];
  function mapping(W,H){
    const slot=W*H<100000?0:1;
    if(cache[slot]?.W===W&&cache[slot].H===H)return cache[slot];
    const size=W*H, offsets=new Int32Array(size), mix=new Uint8ClampedArray(size*3);
    const halfH=H*.5,halfW=W*.5,unit=Math.min(halfH,halfW);
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      const u=(x+.5-halfW)/unit,v=(y+.5-halfH)/unit;
      const r=Math.hypot(u,v);
      if(r>=1.38){offsets[i]=-1;continue}
      const a=.57+.273*r*r;
      const sx=Math.min(W-1.01,Math.max(0,u*a*unit+halfW-.5));
      const sy=Math.min(H-1.01,Math.max(0,v*a*unit+halfH-.5));
      offsets[i]=((sy|0)*W+(sx|0))*4;
      mix[i*3]=(sx-(sx|0))*255;
      mix[i*3+1]=(sy-(sy|0))*255;
      mix[i*3+2]=255*(1-Math.max(0,Math.min(1,(r-1.23)/.15))**1.8);
    }
    const field={W,H,offsets,mix}; if(W*H<=1500000)cache[slot]=field;
    return field;
  }
  function lens(ctx,W,H){
    const {offsets,mix}=mapping(W,H),source=ctx.getImageData(0,0,W,H).data;
    const result=ctx.createImageData(W,H),out=result.data,step=4*W;
    for(let i=0;i<offsets.length;i++){
      const n=4*i;out[n+3]=255;
      const a=offsets[i];
      if(a<0){out[n]=out[n+1]=out[n+2]=10;continue}
      const fx=mix[i*3]/255,fy=mix[i*3+1]/255,b=mix[i*3+2]/255;
      for(let j=0;j<3;j++){
        const p=a+j;
        const A=(1-fx)*source[p]+fx*source[p+4];
        const B=(1-fx)*source[p+step]+fx*source[p+step+4];
        out[n+j]=((1-fy)*A+fy*B)*b+10*(1-b);
      }
    }
    ctx.putImageData(result,0,0);
    falloff(ctx,W,H,.5);
  }
  function prism(ctx,src,s,W,H){
    const iw=src.videoWidth||src.naturalWidth||src.width, ih=src.videoHeight||src.naturalHeight||src.height;
    const size=Math.max(W,H);
    const k=Math.max(size*1.6/iw,Math.max(H*1.36,size*.9)/ih)*s.zoom;
    const dw=iw*k, dh=ih*k;
    const radius=Math.max(size*.68,Math.hypot(W,H)*.6),angle=Math.PI/6;
    const x0=(Math.max(size*.64,Math.hypot(W,H)*.53)-dw)*s.x,y0=(Math.max(size*.33,Math.hypot(W,H)*.27)-dh)*s.y;
    ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
    for(let i=0;i<12;i++){
      ctx.save();ctx.translate(W/2,H/2);ctx.rotate(i*angle-Math.PI/2);
      if(i%2){ctx.rotate(angle);ctx.scale(1,-1)}
      ctx.beginPath();ctx.moveTo(-1,-1.2);ctx.lineTo(radius,-1.2);
      ctx.lineTo(radius*Math.cos(angle),radius*Math.sin(angle)+1.2);ctx.lineTo(-1,1.2);
      ctx.closePath();ctx.clip();ctx.drawImage(src,x0,y0,dw,dh);ctx.restore();
    }
  }
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  function pixel(ctx,src,s,W,H){
    const scale=120/Math.max(W,H),pw=Math.max(1,Math.round(W*scale)),ph=Math.max(1,Math.round(H*scale));
    if(small.width!==pw)small.width=pw;
    if(small.height!==ph)small.height=ph;
    const {x,y,w,h}=crop(src,s,pw,ph);
    pixels.drawImage(src,x,y,w,h);
    const raw=pixels.getImageData(0,0,pw,ph);
    for(let i=0;i<pw*ph;i++){
      const dither=(bayer[((i/pw|0)%4)*4+i%4]-7.5)*2;
      for(let c=0;c<3;c++){
        const j=4*i+c;
        raw.data[j]=Math.round((raw.data[j]*1.07-8+dither)/36.42)*36.42;
      }
    }
    pixels.putImageData(raw,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(small,0,0,W,H);
  }
  function render(ctx,src,s){
    if(!src||!(src.videoWidth||src.naturalWidth||src.width))return false;
    const {width:W,height:H}=ctx.canvas;
    const {x,y,w,h}=crop(src,s,W,H);
    ctx.save();
    try{
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality=W>1200?'high':'medium';
      if(s.mode===4)prism(ctx,src,s,W,H);
      else if(s.mode===5)pixel(ctx,src,s,W,H);
      else{
        if('filter' in ctx){
          if(s.mode===1)ctx.filter='sepia(.35) saturate(1.3) brightness(1.03) contrast(1.08)';
          if(s.mode===2)ctx.filter='grayscale(1) contrast(1.26) brightness(1.04)';
        }
        ctx.drawImage(src,x,y,w,h);
        if('filter' in ctx)ctx.filter='none';
        if(s.mode===1||s.mode===2)film(ctx,W,H,s.mode===2);
        if(s.mode===3)lens(ctx,W,H);
      }
      return true;
    }finally{ctx.restore()}
  }
  return {crop,render,canvas};
})();
