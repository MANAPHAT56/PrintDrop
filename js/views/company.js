// หน้าจอเนื้อหาคงที่: บัญชี ข้อมูลองค์กร นโยบาย

App.view('about',`
<section class="panel"><h2>About Us</h2>
<p>แพลตฟอร์มที่เปลี่ยนดีไซน์เป็นสินค้าจริง เชื่อมดีไซเนอร์ ร้านผลิต และผู้ซื้อ</p></section>
`);

App.view('faq',`
<section class="panel"><h2>FAQ</h2>
<p><b>ยอดไม่ถึงเป้าทำอย่างไร</b> ยกเลิกแคมเปญและคืนเงิน</p><br><p><b>ยอด Like นับเป็นยอดจองไหม</b> ไม่นับ นับเฉพาะรายการที่ชำระเงินสำเร็จ</p></section>
`);

App.view('contact',`
<section class="panel"><h2>Contact</h2>
<div class="form"><label>ชื่อ<input></label><label>อีเมล<input></label><label>ข้อความ<input></label><button class="btn">ส่งข้อความ</button></div></section>
`);

App.view('terms',`
<section class="panel"><h2>Terms &amp; Conditions</h2>
<p>ร่างตัวอย่าง: ดีไซเนอร์ต้องเป็นเจ้าของสิทธิ์ในผลงาน ร้านผลิตใช้ไฟล์ตามขอบเขตที่กำหนด</p></section>
`);

App.view('privacy',`
<section class="panel"><h2>Privacy Policy</h2>
<p>ร่างตัวอย่าง: ใช้ข้อมูลส่วนตัวเพื่อดำเนินคำสั่งซื้อและจัดส่ง</p></section>
`);

App.view('login',`
<section class="panel"><h2>เข้าสู่ระบบ / สมัครสมาชิก</h2>
<div class="form"><label>อีเมล<input></label><label>รหัสผ่าน<input type="password"></label><button class="btn">เข้าสู่ระบบ</button></div><br><div class="form"><label>ชื่อ<input></label><label>อีเมล<input></label><label>รหัสผ่าน<input type="password"></label><button class="btn">สมัครสมาชิก</button></div></section>
`);
