App.initProduct=()=>{
  const {ui}=App;
  const view=App.view('product','');
  App.routes.product=id=>{
    const w=App.work(id||'cat-pilot');
    if(!w||w.pending){view.innerHTML=ui.panel('ไม่พบผลงานนี้','<a class="btn" href="#feed">กลับไปที่ฟีด</a>');return}
    const open=w.status==='เปิดจอง';
    const campaign=w.goal?`<h2>${ui.baht(w.price)}</h2>${ui.meter(w)}<p><b>ชำระแล้ว ${w.paid} จาก ${w.goal} ชิ้น</b></p>`:'<p>ยังไม่เปิดจอง กดสนใจซื้อเพื่อช่วยให้ดีไซเนอร์ตัดสินใจ</p>';
    const count=(k,label)=>`<div class="card"><p class="muted">${label}</p><h2 data-count="${k}-${w.id}">${w[k]??0}</h2></div>`;
    view.innerHTML=`<section class="split"><div class="panel thumb">${ui.workArt(w)}</div>
      <div><h1>${ui.esc(w.name)}</h1><p class="muted">โดย ${ui.designerLink(w.by)} ${ui.status(w.status)}</p>${campaign}
      ${open?`<p class="links"><a class="btn" href="#checkout/${w.id}">พรีออเดอร์ ${ui.baht(w.price)}</a></p><p class="muted">ยอดไม่ถึง ${w.goal} ชิ้น ระบบคืนเงินเต็มจำนวน</p>`:App.canWant(w)?`<p class="links">${ui.wantBtn(w)}</p><p class="muted">สนใจซื้อไม่ใช่คำสั่งซื้อ</p>`:''}
      <p class="links">${ui.likeBtn(w)}<a href="#share/${w.id}">แชร์</a>${w.goal?`<a href="#tracking/${w.id}">ติดตามแคมเปญ</a>`:''}<a href="#report/${w.id}">รายงาน</a></p></div></section>`+
      ui.panel('ความสนใจและยอดจอง',`<div class="grid">${count('like','ถูกใจ')}${count('want','สนใจซื้อ')}${count('shares','แชร์')}${count('paid','จองที่จ่ายเงินแล้ว')}</div><p class="muted">แต่ละยอดนับแยกกัน การผลิตดูจากยอดจองที่จ่ายเงินแล้วเท่านั้น</p>`)+
      ui.panel('รายละเอียด',ui.table([['หัวข้อ','ข้อมูล'],['หมวดหมู่',w.cat],['รายละเอียด',ui.esc(w.detail||'ยังไม่มีข้อมูล')],...(w.goal?[['ร้านผลิต',w.shop],['ปิดจอง',ui.esc(w.closes)]]:[])]))+
      ui.panel('ความคิดเห็น',ui.comments(w));
  };
};
