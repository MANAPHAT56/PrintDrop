App.initCheckout=()=>{
  const {ui,data}=App,view=App.view('checkout',''),result=App.view('result','');
  const radios=(name,list)=>list.map(([v,t],i)=>`<label><input type="radio" name="${name}" value="${v}" ${i?'':'checked'}> ${t}</label>`).join('');
  const amounts=w=>({full:['เต็มจำนวน',w.price],deposit:['มัดจำ (ตัวอย่าง 50%)',Math.round(w.price/2)]});
  App.routes.checkout=id=>{
    const w=App.work(id||'cat-pilot');
    if(!w||w.status!=='เปิดจอง'){view.innerHTML=ui.panel('ผลงานนี้ยังไม่เปิดจอง','<a class="btn" href="#explore">ดูแคมเปญที่เปิดจอง</a>');return}
    view.innerHTML=ui.panel('Checkout (ระบบจำลอง ไม่มีการตัดเงินจริง)',ui.table([['สินค้า','จำนวน','ยอด'],[ui.esc(w.name),'1',ui.baht(w.price)]])+`<form class="pay" data-submit="pay"><input type="hidden" name="work" value="${w.id}"><label>ที่อยู่จัดส่ง<input name="address" required></label><b>รูปแบบการชำระ</b>${radios('amount',Object.entries(amounts(w)).map(([k,[t,n]])=>[k,`${t} ${ui.baht(n)}`]))}<b>วิธีชำระเงิน</b>${radios('method',['PromptPay QR','บัตรเครดิต / เดบิต'].map(m=>[m,m]))}<button class="btn" value="ok">จำลองจ่ายสำเร็จ</button><button class="danger" value="fail">จำลองจ่ายไม่สำเร็จ</button></form>`);
  };
  let last;
  App.routes.result=()=>{
    result.innerHTML=!last?ui.panel('ยังไม่มีรายการชำระเงิน','<a class="btn" href="#explore">ดูแคมเปญที่เปิดจอง</a>'):last.order?
      ui.panel('ชำระเงินสำเร็จ (จำลอง)',`<p>คำสั่งซื้อ ${last.order.id} · ${last.order.pay} ${ui.baht(last.order.amount)} · ผ่าน ${last.order.method}</p><p class="links"><a class="btn" href="#order/${last.order.id}">ดูคำสั่งซื้อ</a></p>`):
      ui.panel('ชำระเงินไม่สำเร็จ (จำลอง)',`<p>ยังไม่มีการตัดเงิน และยอดจองยังไม่ถูกนับ</p><p class="links"><a class="btn" href="#checkout/${last.work}">ลองใหม่</a></p>`);
  };
  // ยอดจองเพิ่มเฉพาะเมื่อชำระเงินสำเร็จ
  App.submits.pay=(d,form,button)=>{
    const w=App.work(d.get('work'));last={work:w.id};
    if(button?.value!=='fail'){
      const [pay,amount]=amounts(w)[d.get('amount')];
      last.order={id:'PD-'+(1043+data.orders.length-2),work:w.id,amount,pay,method:d.get('method')};
      data.orders.unshift(last.order);w.paid++;
    }
    location.hash='result';
  };
};
