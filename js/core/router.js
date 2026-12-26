// รูปแบบลิงก์: #หน้า หรือ #หน้า/รหัส เช่น #product/cat-pilot
{const parse=()=>{
  const [h,raw='']=location.hash.slice(1).split('/');
  let param='';try{param=decodeURIComponent(raw)}catch{}
  return{h,id:document.getElementById('v-'+h)?h:'home',param};
};
// วาดหน้าปัจจุบันใหม่จากข้อมูลล่าสุด
App.refresh=()=>{
  const {id,param}=parse();
  App.routes[id]?.(param);
  $$('[data-live]',$('#v-'+id)).forEach(el=>el.innerHTML=App.live[el.dataset.live]());
};
App.route=()=>{
  const {h,id}=parse();
  $$('.view').forEach(v=>v.hidden=v.id!=='v-'+id);
  $$('.nav-links a').forEach(a=>a.getAttribute('href')==='#'+h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  App.refresh();
  const anchor=h==='how'&&document.getElementById('how');
  anchor?anchor.scrollIntoView():scrollTo(0,0);
}}
