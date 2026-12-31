'use strict';
// The poster and its accessible description use the same translations as the product catalog.
async function showPoster(locale) {
  const copy = data[locale];
  const items = products.map(([name,pt,en]) => ({name, caption:(locale==='pt'?pt:en)[0]}));
  const summary = items.map(({name,caption}) => '<dt>OpenVez '+name+'</dt><dd>'+caption+'</dd>').join('');
  show('poster', '<h2 id="modal-title">'+copy.poster+'</h2>'+
    '<a class="btn secondary" hidden id="save-poster" download="OpenVez-'+locale+'.png">'+copy.download+'</a>'+
    '<span role="status" id="poster-status">'+copy.posterPreparing+'</span>'+
    '<details><summary>'+copy.posterAccessible+icon("plus")+'</summary><p>'+copy.mission+'</p><dl>'+summary+'</dl><p>'+copy.posterStatus+'</p></details>'+
    '<canvas width="2048" height="3648" aria-hidden="true"></canvas>');
  const canvas = body.querySelector('canvas');
  const link = $('#save-poster');
  const status = $('#poster-status');
  const sheet = document.querySelector('.talk .art img');
  const listen = document.querySelector('.listen .art img');
  try {
    await Promise.all([sheet.decode(),listen.decode(),document.fonts.load('700 42px Nunito'),document.fonts.load('400 28px DM')]);
    if(!canvas.isConnected)return;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);
    const ink='#0b2047',blue='#0958ee';
    ctx.fillStyle='white';ctx.fillRect(0,0,1024,1824);
    const font=(size,bold)=> (bold?'700 ':'400 ')+size+'px '+(bold?'Nunito':'DM')+', sans-serif';
    function brand(first,last,cx,y,size) {
      ctx.font=font(size,true);
      ctx.textAlign='left';
      const x=cx-ctx.measureText(first+last).width/2;
      ctx.lineJoin='round';ctx.lineWidth=size*.026;
      for (const [text,start,color] of [[first,x,ink],[last,x+ctx.measureText(first).width,blue]]){
        ctx.fillStyle=ctx.strokeStyle=color;ctx.fillText(text,start,y);ctx.strokeText(text,start,y);
      }
    }
    function lines(text,cx,y,width,size,leading){
      ctx.font=font(size,false);ctx.fillStyle=ink;ctx.textAlign='center';
      let line='';
      for(const word of text.split(' ')){
        const next=line?line+' '+word:word;
        if(line && ctx.measureText(next).width>width){ctx.fillText(line,cx,y);y+=leading;line=word}
        else line=next;
      }
      ctx.fillText(line,cx,y);
    }
    brand('Open','Vez',512,93,82);
    brand(copy.headline+' ',copy.prefix+' '+copy.suffix,512,166,54);
    lines(copy.mission,512,222,940,29,38);
    // Artwork coordinates in the original 1024 × 1536 product illustration sheet.
    const regions=[[64,296],[572,296],[64,649],[548,649],[64,1002],[520,1002]];
    items.forEach(({name,caption},i)=>{
      if(name==='Listen')return;
      const x=i%2?760:264, y=330+Math.floor(i/2)*359;
      const [sx,sy]=regions[i];
      ctx.drawImage(sheet,sx,sy,400,230,x-173,y,346,199);
      brand('OpenVez ',name,x,y+237,40);
      lines(caption,x,y+279,452,27,33);
    });
    ctx.fillStyle='#e9f9ff';ctx.beginPath();ctx.roundRect(52,1400,920,230,32);ctx.fill();
    ctx.drawImage(listen,74,1414,334,199);
    const finalItem=items.find(item=>item.name==='Listen');
    brand('OpenVez ',finalItem.name,675,1483,44);
    lines(finalItem.caption,675,1533,515,27,35);
    lines(copy.posterStatus,512,1710,890,29,40);
    link.href=canvas.toDataURL('image/png');
    link.hidden=false;
    status.hidden=true;
  } catch {
    canvas.hidden=true;status.textContent=copy.posterError;
  }
}
