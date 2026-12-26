// ตัวรับคลิกตัวเดียว: ปุ่มที่มี data-action เรียก App.actions ที่เหลือแสดงว่าเป็นตัวอย่าง
addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const fn=App.actions[b.dataset.action];
  if(fn)return fn(b);
  if(!b.closest('form[data-submit]'))b.textContent='ตัวอย่าง mockup';
});
// ฟอร์มที่มี data-submit เรียก App.submits หลังผ่านการตรวจช่องบังคับของเบราว์เซอร์
addEventListener('submit',e=>{
  e.preventDefault();
  App.submits[e.target.dataset.submit]?.(new FormData(e.target),e.target,e.submitter);
});
