// แชร์เป็นลิงก์ และสร้างภาพ 9:16 สำหรับ Instagram Story
App.initShare=()=>{
  const {ui}=App,view=App.view('share','');
  let work,canvas;
  // src ใช้แยกช่องทางที่มาของผู้เข้าชม
  const link=src=>`${location.href.split(/[?#]/)[0]}?src=${src}#product/${work.id}`;
  const count=()=>{work.shares++};
  const targets={line:u=>`https://social-plugins.line.me/lineit/share?url=${u}`,facebook:u=>`https://www.facebook.com/sharer/sharer.php?u=${u}`,x:u=>`https://twitter.com/intent/tweet?url=${u}&text=${encodeURIComponent(work.name)}`};
  const token=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const loadArt=async w=>{
    const img=new Image();
    if(w.img)img.src=w.img;
    else{const svg=new DOMParser().parseFromString(ui.workArt(w),'text/html').querySelector('svg');svg.setAttribute('width',1200);svg.setAttribute('height',900);img.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))}
    await img.decode();return img;
  };
  const draw=async()=>{
    const w=work,c=canvas,g=c.getContext('2d'),mid=540;
    const display=token('--font-display'),body=token('--font-body');
    const sample=w.name+w.by;
    // โหลดฟอนต์ไม่ได้ (เช่นออฟไลน์) ให้วาดด้วยฟอนต์สำรอง
    const [img]=await Promise.all([loadArt(w),document.fonts.load(`700 84px ${display}`,sample).catch(()=>{}),document.fonts.load(`600 44px ${body}`,sample).catch(()=>{})]);
    const box=(x,y,wd,h,r,color)=>{g.fillStyle=token(color);g.beginPath();g.roundRect(x,y,wd,h,r);g.fill()};
    const text=(t,y,font,color)=>{g.font=font;g.fillStyle=token(color);g.fillText(t,mid,y,920)};
    g.textAlign='center';
    box(0,0,1080,1920,0,'--bg');
    text('PrintDrop',190,`700 64px ${display}`,'--ink');
    box(80,270,920,920,48,'--line');
    g.save();g.beginPath();g.roundRect(80,270,920,920,48);g.clip();
    const s=w.img?Math.max(920/img.naturalWidth,920/img.naturalHeight):920/img.naturalWidth,iw=img.naturalWidth*s,ih=img.naturalHeight*s;
    g.drawImage(img,mid-iw/2,730-ih/2,iw,ih);g.restore();
    text(w.name,1320,`700 84px ${display}`,'--ink');
    text(`โดย ${w.by}`,1400,`400 44px ${body}`,'--gray');
    const open=w.status==='เปิดจอง';
    text(open?`${ui.baht(w.price)} · จองแล้ว ${w.paid}/${w.goal}`:`สถานะ: ${w.status}`,1500,`600 52px ${body}`,'--ink');
    box(190,1570,700,120,60,'--accent');
    text(open?'เปิดจองแล้ววันนี้':'เข้าไปดูผลงานนี้',1648,`600 50px ${body}`,'--white');
    text(`${location.host||'printdrop.example'}/#product/${w.id}`,1770,`400 38px ${body}`,'--gray');
  };
  const blob=()=>new Promise(r=>canvas.toBlob(r,'image/png'));
  App.routes.share=id=>{
    work=App.work(id||'cat-pilot');
    if(!work||work.pending){view.innerHTML=ui.panel('ไม่พบผลงานนี้','');return}
    view.innerHTML=ui.panel(`แชร์ผลงาน: ${ui.esc(work.name)}`,`<p class="links"><button class="btn" data-action="shareCopy">คัดลอกลิงก์</button><button data-action="shareTo" data-v="line">LINE</button><button data-action="shareTo" data-v="facebook">Facebook</button><button data-action="shareTo" data-v="x">X</button>${navigator.share?'<button data-action="shareDevice">เมนูแชร์ของอุปกรณ์</button>':''}</p><p class="links"><a href="#product/${work.id}">กลับไปที่ผลงาน</a></p>`)+
      ui.panel('ภาพ Instagram Story 9:16',`<canvas class="story" width="1080" height="1920" role="img" aria-label="ภาพสตอรี่ของ ${ui.esc(work.name)}"></canvas><p class="links"><button class="btn" data-action="storyDownload">ดาวน์โหลดภาพ</button>${navigator.canShare?'<button data-action="storyShare">แชร์ภาพ</button>':''}</p><p class="muted">ดาวน์โหลดแล้วเปิด Instagram เพื่อลงสตอรี่เอง ใช้เฉพาะภาพที่คุณมีสิทธิ์</p>`);
    canvas=$('canvas',view);draw().catch(()=>ui.toast('สร้างภาพไม่สำเร็จ ลองเปิดหน้านี้ใหม่'));
  };
  App.actions.shareCopy=async()=>{
    try{await navigator.clipboard.writeText(link('copy'));count();ui.toast('คัดลอกลิงก์แล้ว')}
    catch{prompt('คัดลอกลิงก์นี้',link('copy'))}
  };
  App.actions.shareTo=b=>{count();open(targets[b.dataset.v](encodeURIComponent(link(b.dataset.v))),'_blank','noopener')};
  // ผู้ใช้ปิดเมนูแชร์เองไม่นับเป็นการแชร์
  const share=async data=>{try{await navigator.share(data);count()}catch(e){if(e.name!=='AbortError')ui.toast('อุปกรณ์นี้แชร์ไม่ได้ ใช้คัดลอกลิงก์หรือดาวน์โหลดแทน')}};
  App.actions.shareDevice=()=>share({title:work.name,url:link('device')});
  App.actions.storyShare=async()=>share({files:[new File([await blob()],`${work.id}-story.png`,{type:'image/png'})]});
  App.actions.storyDownload=async()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(await blob());a.download=`${work.id}-story.png`;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);ui.toast('ดาวน์โหลดภาพแล้ว');
  };
};
