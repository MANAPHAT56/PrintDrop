App.renderLayout=()=>{
  const links=list=>list.map(([id,label])=>`<a href="#${id}">${label}</a>`).join('');
  $('header').innerHTML=`<a class="logo" href="#home">PrintDrop</a><nav class="nav-links">${links(App.data.nav)}</nav><a class="btn alt" href="#login">เข้าสู่ระบบ</a>`;
  $('footer').innerHTML=`<div class="foot">${App.data.footer.map(([title,list])=>`<div><h3>${title}</h3>${links(list)}</div>`).join('')}</div>ข้อมูลในหน้านี้เป็นตัวอย่างสำหรับ mockup`;
};
