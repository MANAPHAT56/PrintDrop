// งานหลังบ้าน: ดีไซเนอร์โพสต์และเปิดจอง ทีมงานตรวจและปิดจอง ร้านอัปเดตการผลิต
App.initStudio=()=>{
  const {ui,data}=App,{me}=data;
  const mine=()=>data.works.filter(w=>w.by===me.designer);
  const button=(action,w,text)=>`<button data-action="${action}" data-id="${w.id}">${text}</button>`;
  const empty=t=>`<p class="muted">${t}</p>`;
  const nextIdea={'แนวคิด':'วัดความสนใจ','วัดความสนใจ':'หาร้านผลิต'},nextMake={'กำลังผลิต':'จัดส่ง','จัดส่ง':'ส่งสำเร็จ'};
  const move=(map,done)=>b=>{const w=App.work(b.dataset.id);w.status=map[w.status];done?.(w);App.refresh();ui.toast(`${w.name}: ${w.status}`)};
  App.live.myDesigns=()=>ui.table([['ผลงาน','สถานะ','ขั้นต่อไป'],...mine().map(w=>[w.pending?ui.esc(w.name):`<a href="#product/${w.id}"><u>${ui.esc(w.name)}</u></a>`,w.pending?'รอตรวจ':w.status,w.pending?'ทีมงานกำลังตรวจ':nextIdea[w.status]?button('nextIdea',w,`ไปขั้น${nextIdea[w.status]}`):w.status==='หาร้านผลิต'?'<a href="#designer-4"><u>ตั้งแคมเปญ</u></a>':'-'])]);
  App.actions.nextIdea=move(nextIdea);
  App.live.createDesign=()=>`<form class="form" data-submit="createDesign"><label>ชื่อผลงาน<input name="name" required maxlength="60"></label><label>หมวดหมู่<select name="cat" required>${ui.options(data.categories.slice(1),'เลือกหมวดหมู่')}</select></label><label>รายละเอียด วัสดุ และขนาด<input name="detail" required maxlength="200"></label><label>ภาพดีไซน์<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required></label><label><input type="checkbox" required> ฉันเป็นเจ้าของสิทธิ์ในผลงานนี้</label><p class="muted">โพสต์แล้วแบบจะเปิดเผยต่อสาธารณะ ถ้าจะยื่นสิทธิบัตรการออกแบบ ควรปรึกษาผู้เชี่ยวชาญก่อน</p><button class="btn">ส่งตรวจสอบ</button></form>`;
  App.submits.createDesign=d=>{
    const file=d.get('image'),name=d.get('name').trim();
    if(!name||!/^image\/(png|jpeg|webp)$/.test(file.type))return ui.toast('ใส่ชื่อผลงาน และใช้ภาพ PNG, JPG หรือ WebP');
    data.works.push({id:'post-'+data.works.length,img:URL.createObjectURL(file),name,by:me.designer,status:'แนวคิด',cat:d.get('cat'),detail:d.get('detail'),like:0,want:0,shares:0,hot:0,date:data.works.length,pending:true});
    location.hash='designer-1';ui.toast('ส่งผลงานให้ทีมงานตรวจแล้ว');
  };
  App.live.moderation=()=>{const list=data.works.filter(w=>w.pending);return list.length?ui.table([['ผลงาน','ดีไซเนอร์','สถานะ','การจัดการ'],...list.map(w=>[ui.esc(w.name),w.by,'รอตรวจ',button('approveDesign',w,'อนุมัติขึ้นฟีด')])]):empty('ไม่มีผลงานรอตรวจ')};
  App.actions.approveDesign=b=>{const w=App.work(b.dataset.id);w.pending=false;App.refresh();ui.toast(`${w.name} ขึ้นฟีดแล้ว`)};
  App.live.openCampaign=()=>{
    const list=mine().filter(w=>!w.pending&&w.status==='หาร้านผลิต');
    return list.length?`<form class="form" data-submit="openCampaign"><label>ผลงาน<select name="work" required>${ui.options(list.map(w=>[w.id,w.name]))}</select></label><label>ร้านผลิต<select name="shop" required>${ui.options(data.shops.map(s=>s.name),'เลือกร้าน')}</select></label><label>ราคาขาย (บาท)<input name="price" type="number" min="1" required></label><label>เป้าหมาย (ชิ้น)<input name="goal" type="number" min="1" required></label><label>วันปิดจอง<input name="closes" type="date" required></label><label><input type="checkbox" required> พิมพ์ตัวอย่างจริงและยืนยันต้นทุนกับร้านแล้ว</label><button class="btn">เปิดพรีออเดอร์</button></form>`:empty('ผลงานต้องอยู่ขั้นหาร้านผลิตก่อนเปิดจอง ดูได้ที่ My Designs');
  };
  App.submits.openCampaign=d=>{
    const w=App.work(d.get('work')),closes=new Date(d.get('closes')+'T23:59:59');
    if(closes<new Date)return ui.toast('วันปิดจองต้องเป็นวันนี้หรือหลังจากนี้');
    Object.assign(w,{status:'เปิดจอง',shop:d.get('shop'),price:+d.get('price'),goal:+d.get('goal'),paid:0,closes:closes.toLocaleDateString('th-TH',{day:'numeric',month:'short'})});
    location.hash='product/'+w.id;ui.toast('เปิดพรีออเดอร์แล้ว');
  };
  App.live.interest=()=>ui.table([['ผลงาน','Like','สนใจซื้อ','แชร์','จองจ่ายแล้ว','Conversion'],...mine().filter(w=>!w.pending).map(w=>[ui.esc(w.name),w.like+'',w.want+'',w.shares+'',(w.paid??0)+'',w.conversion||'ยังไม่มีข้อมูล'])]);
  App.live.campaignAdmin=()=>ui.table([['แคมเปญ','ยอดจ่ายแล้ว','สถานะ','การจัดการ'],...data.works.filter(w=>w.goal).map(w=>[ui.esc(w.name),`${w.paid}/${w.goal}`,w.status,w.status==='เปิดจอง'?button('closeCampaign',w,'ปิดรับจอง'):'-'])])+'<p class="muted">ปิดรับจองแล้ว ถ้ายอดจ่ายถึงเป้าจะเริ่มผลิต ถ้าไม่ถึงจะคืนเงินทุกคำสั่งซื้อ</p>';
  App.actions.closeCampaign=b=>{
    const w=App.work(b.dataset.id),ok=w.paid>=w.goal;
    if(!confirm(ok?`ปิดรับจอง ${w.name} และเริ่มผลิต?`:`${w.name} ยังไม่ถึงเป้า ปิดรับจองและคืนเงินทุกคำสั่งซื้อ?`))return;
    w.status=ok?'กำลังผลิต':'คืนเงิน';
    if(!ok)data.orders.filter(o=>o.work===w.id).forEach(o=>{o.refund='done';o.reason='แคมเปญไม่ถึงเป้า'});
    App.refresh();ui.toast(`${w.name}: ${w.status}`);
  };
  App.live.production=()=>{const list=data.works.filter(w=>w.shop===me.shop&&w.status in at);return list.length?ui.table([['งาน','จำนวน','สถานะ','อัปเดต'],...list.map(w=>[ui.esc(w.name),w.paid+'',w.status,nextMake[w.status]?button('nextMake',w,nextMake[w.status]==='จัดส่ง'?'เริ่มจัดส่ง':'ยืนยันส่งมอบ'):'-'])]):empty('ยังไม่มีงานผลิต')};
  const at={'กำลังผลิต':1,'จัดส่ง':1,'ส่งสำเร็จ':1};
  App.actions.nextMake=move(nextMake,w=>{if(w.status==='ส่งสำเร็จ'){data.designers[w.by].done++;data.shops.find(s=>s.name===w.shop).jobs++}});
  // ชื่อร้านขึ้นโปรไฟล์ดีไซเนอร์เมื่อร้านยืนยันเท่านั้น และถอนการยืนยันได้
  const partners=()=>Object.entries(data.designers).flatMap(([n,d])=>d.partners.filter(p=>p.shop===me.shop).map(p=>[n,p]));
  App.live.collaboration=()=>ui.table([['ดีไซเนอร์','โปรเจกต์','การแสดงชื่อร้าน','การจัดการ'],...partners().map(([n,p])=>[ui.designerLink(n),p.projects+'',p.confirmed?'ยืนยันแล้ว':'รอยืนยัน',`<button data-action="confirmPartner" data-v="${n}">${p.confirmed?'ถอนการยืนยัน':'ยืนยัน'}</button>`])]);
  App.actions.confirmPartner=b=>{const [,p]=partners().find(([n])=>n===b.dataset.v);p.confirmed=!p.confirmed;App.refresh();ui.toast(p.confirmed?'ยืนยันแล้ว ชื่อร้านขึ้นบนโปรไฟล์':'ถอนการยืนยันแล้ว')};
};
