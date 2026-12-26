// คำสั่งซื้อ ติดตามแคมเปญ คืนเงิน และรีวิวหลังส่งมอบ
App.initOrders=()=>{
  const {ui,data}=App;
  const status=o=>o.refund==='done'?'คืนเงินแล้ว':o.refund?'รอพิจารณาคืนเงิน':'ชำระแล้ว';
  const steps=['เปิดจอง','ผลิตและ QC','จัดส่ง','ส่งมอบสำเร็จ'],at={'เปิดจอง':0,'กำลังผลิต':1,'จัดส่ง':2,'ส่งสำเร็จ':4};
  ui.tracking=w=>`<h3>${ui.esc(w.name)}</h3><p>ชำระแล้ว ${w.paid} จาก ${w.goal} ชิ้น</p>${ui.meter(w)}${w.status in at?ui.stepper(steps.map((s,i)=>[s,i<at[w.status]?'เสร็จ':i===at[w.status]?'กำลังดำเนินการ':'รอ'])):`<p>${ui.status(w.status)} แคมเปญไม่ถึงเป้าหรือไปต่อไม่ได้ ผู้ซื้อได้รับเงินคืน</p>`}`;
  const canReview=o=>App.work(o.work).status==='ส่งสำเร็จ'&&!o.reviewed&&!o.refund;
  const reviewForm=o=>`<form class="form" data-submit="review"><h3>${ui.esc(App.work(o.work).name)} (${o.id})</h3><input type="hidden" name="order" value="${o.id}">${[['score','คะแนนผลงาน'],['shopScore','คะแนนร้านผลิต']].map(([n,l])=>`<label>${l}<select name="${n}" required>${ui.options(['5','4','3','2','1'],'เลือกคะแนน')}</select></label>`).join('')}<label>ความเห็น<input name="text" required maxlength="300"></label><button class="btn">ส่งรีวิว</button></form>`;
  const refundForm=picked=>{
    const list=data.orders.filter(o=>!o.refund);
    return list.length?`<form class="form" data-submit="refund"><label>คำสั่งซื้อ<select name="order" required>${ui.options(list.map(o=>[o.id,`${o.id} ${App.work(o.work).name}`]),'เลือกคำสั่งซื้อ').replace(`value="${ui.esc(picked)}"`,'$& selected')}</select></label><label>เหตุผล<input name="reason" required maxlength="300"></label><button class="btn danger">ขอคืนเงิน</button></form>`:'<p class="muted">ไม่มีคำสั่งซื้อที่ขอคืนเงินได้</p>';
  };
  const order=App.view('order',''),tracking=App.view('tracking',''),refund=App.view('refund','');
  App.routes.order=id=>{
    const o=id?data.orders.find(x=>x.id===id):data.orders[0];
    if(!o){order.innerHTML=ui.panel('ไม่พบคำสั่งซื้อนี้','');return}
    const w=App.work(o.work);
    order.innerHTML=ui.panel(`คำสั่งซื้อ ${o.id}`,ui.table([['สินค้า','ยอด','การชำระ','สถานะ'],[ui.esc(w.name),ui.baht(o.amount),o.pay,status(o)]])+`<p class="links"><a href="#product/${w.id}">ดูสินค้า</a>${o.refund?'':`<a href="#refund/${o.id}">ขอคืนเงิน</a>`}</p>`)+ui.panel('ติดตามแคมเปญ',ui.tracking(w))+(canReview(o)?ui.panel('รีวิวงานนี้',reviewForm(o)):'');
  };
  App.routes.tracking=id=>{const w=App.work(id||'cat-pilot');tracking.innerHTML=ui.panel('ติดตามแคมเปญ',w?.goal?ui.tracking(w):'<p>ผลงานนี้ยังไม่เปิดจอง</p>')};
  App.routes.refund=id=>{refund.innerHTML=ui.panel('Refund Policy','<p>ร่างตัวอย่าง: แคมเปญไม่ถึงเป้าคืนเงินผู้ซื้อ กรณีอื่นทีมงานพิจารณาตามเหตุผล</p>')+ui.panel('ขอคืนเงิน',refundForm(id))};
  App.live.myOrders=()=>ui.table([['เลขที่','สินค้า','ยอด','สถานะ'],...data.orders.map(o=>[`<a href="#order/${o.id}"><u>${o.id}</u></a>`,ui.esc(App.work(o.work).name),ui.baht(o.amount),status(o)])]);
  App.live.orderTracking=()=>[...new Set(data.orders.filter(o=>o.refund!=='done').map(o=>o.work))].map(id=>ui.tracking(App.work(id))).join('')||'<p class="muted">ยังไม่มีคำสั่งซื้อ</p>';
  App.live.refundForm=()=>refundForm('');
  App.live.reviewForms=()=>data.orders.filter(canReview).map(reviewForm).join('')||'<p class="muted">รีวิวได้หลังได้รับสินค้า ตอนนี้ไม่มีงานที่รอรีวิว</p>';
  App.live.following=()=>{const list=Object.keys(data.designers).filter(n=>data.designers[n].followed);return list.length?ui.table([['ดีไซเนอร์','การติดตาม'],...list.map(n=>[ui.designerLink(n),ui.followBtn(n)])]):'<p class="muted">ยังไม่ได้ติดตามใคร</p><p class="links"><a href="#feed">ค้นหาดีไซเนอร์ในฟีด</a></p>'};
  App.live.refundAdmin=()=>{const list=data.orders.filter(o=>o.refund);return list.length?ui.table([['คำสั่งซื้อ','เหตุผล','สถานะ','การจัดการ'],...list.map(o=>[o.id,ui.esc(o.reason||''),status(o),o.refund==='done'?'':`<button data-action="approveRefund" data-id="${o.id}">อนุมัติ</button>`])]):'<p class="muted">ไม่มีคำขอ</p>'};
  App.submits.refund=d=>{const o=data.orders.find(x=>x.id===d.get('order'));o.refund='requested';o.reason=d.get('reason');location.hash='order/'+o.id;App.refresh();ui.toast('ส่งคำขอแล้ว ทีมงานกำลังพิจารณา')};
  App.actions.approveRefund=b=>{const o=data.orders.find(x=>x.id===b.dataset.id),w=App.work(o.work);o.refund='done';if(w.status==='เปิดจอง')w.paid--;App.refresh();ui.toast(`คืนเงิน ${o.id} แล้ว (จำลอง)`)};
  // หนึ่งรีวิวต่อหนึ่งงานที่ส่งมอบแล้ว
  App.submits.review=d=>{
    const o=data.orders.find(x=>x.id===d.get('order'));if(!canReview(o))return;
    const w=App.work(o.work),s=data.shops.find(x=>x.name===w.shop);o.reviewed=true;
    data.designers[w.by].reviews.unshift({by:data.me.buyer,score:+d.get('score'),text:d.get('text'),work:w.name});
    s.score=(s.score*s.reviews+ +d.get('shopScore'))/(s.reviews+1);s.reviews++;
    App.refresh();ui.toast('ส่งรีวิวแล้ว ขอบคุณ');
  };
};
