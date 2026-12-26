// หน้าจอเนื้อหาคงที่: หน้าแรก ค้นหา สินค้า

App.view('home',`
<section class="split"><div><h1>จองก่อน ผลิตจริง เมื่อคนอยากได้มากพอ</h1>
<p>ฟิกเกอร์และของสะสมพิมพ์ 3D จากดีไซเนอร์อิสระ ถ้ายอดไม่ถึงเป้า คุณได้เงินคืน</p><br><a class="btn" href="#explore">ดูแคมเปญที่เปิดจอง</a></div>
<div class="panel" data-live="hero"></div></section>
<section><h2>แคมเปญที่เปิดจอง</h2>
<div class="grid" data-live="campaigns"></div></section>
<section id="how" class="panel"><h2>จากดีไซน์ถึงมือคุณ</h2>
<ol class="steps"><li>ดีไซเนอร์ลงผลงาน แล้วร้านผลิตเสนอราคา</li>
<li>คุณจองและชำระเงิน</li>
<li>ครบเป้าจึงผลิต ตรวจคุณภาพ และจัดส่ง ไม่ครบเป้าคืนเงิน</li></ol></section>
<section class="panel"><h2>สินค้าแนะนำและกำลังมาแรง</h2>
<div class="scroll"><table><tbody><tr><th>สินค้า</th><th>กระแส</th></tr>
<tr><td>นักบินแมวฟ้า</td><td>แนะนำ</td></tr>
<tr><td>มังกรตั้งโต๊ะ</td><td><span class="st info">กำลังมาแรง</span></td></tr></tbody></table></div></section>
<section class="panel"><h2>ดีไซเนอร์ยอดนิยมและหมวดหมู่</h2>
<p class="links"><a href="#profile">Mali Studio</a><a href="#explore">ฟิกเกอร์</a><a href="#explore">ของสะสม</a></p></section>
`);

App.view('explore',`
<section><h1>ค้นหาสินค้า</h1><br><div class="filters"><input aria-label="ค้นหา" placeholder="ค้นหาผลงานหรือดีไซเนอร์"><button class="on">ทั้งหมด</button><button>ฟิกเกอร์</button><button>ของสะสม</button><select aria-label="เรียงตาม"><option>ยอดนิยม</option><option>ใกล้ปิดจอง</option></select><select aria-label="ช่วงราคา"><option>ช่วงราคา</option></select><select aria-label="สถานะ"><option>สถานะ</option></select><select aria-label="ยอดจอง"><option>ยอดจอง</option></select></div>
<div class="grid" data-live="campaigns"></div></section>
`);

App.view('viewer',`
<section class="panel"><h2>3D Model Viewer</h2>
<p></p>
<div class="art"></div>พื้นที่ตัวอย่างสำหรับหมุนและซูมโมเดล<p></p></section>
`);
