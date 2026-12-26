// หน้าจอเนื้อหาคงที่: บริการและไฟล์

App.view('services',`
<section class="panel"><h2>บริการ</h2>
<div class="scroll"><table><tbody><tr><th>บริการ</th><th>วิธีใช้</th></tr>
<tr><td>รับพิมพ์ 3D ตามไฟล์</td><td>ส่งไฟล์แล้วรอใบเสนอราคา</td></tr>
<tr><td>ขายไฟล์โมเดล 3D</td><td>เลือกไฟล์และชำระเงิน</td></tr>
<tr><td>บริการยิงโฆษณา</td><td>เลือกแคมเปญและงบ</td></tr></tbody></table></div><br><div class="form"><label>ไฟล์โมเดล<input type="file"></label><label>วัสดุ<input></label><label>จำนวน<input></label><button class="btn">ขอราคา</button></div></section>
`);

App.view('printfile',`
<section class="panel"><h2>รับพิมพ์ตามไฟล์</h2>
<div class="form"><label>ไฟล์ STL / 3MF / OBJ / STEP<input type="file"></label><label>วัสดุ (FDM หรือเรซิน)<input></label><label>สี<input></label><label>จำนวน<input></label><button class="btn">ส่งขอราคา</button></div><br><div class="scroll"><table><tbody><tr><th>ร้าน</th><th>ราคา</th><th>เวลาส่ง</th></tr>
<tr><td>LayerLab</td><td>฿650</td><td>7 วัน</td></tr>
<tr><td>PrintHouse</td><td>฿590</td><td>10 วัน</td></tr></tbody></table></div><br><p><a class="btn" href="#checkout">เลือกร้านและชำระเงิน</a></p><br><ol class="stepper"><li class="ok" data-i="1"><b>จับคู่ร้าน</b><span class="st ok">เสร็จ</span></li>
<li class="info" data-i="2"><b>กำลังพิมพ์</b><span class="st info">กำลังทำ</span></li>
<li class="" data-i="3"><b>จัดส่ง</b><span class="st warn">รอ</span></li></ol><br><div class="form"><label>คะแนนร้าน 1-5<input></label><label>ความเห็น<input></label><button class="btn">รีวิวร้าน</button></div></section>
`);

App.view('models',`
<section class="panel"><h2>3D Model Marketplace</h2>
<div class="scroll"><table><tbody><tr><th>โมเดล</th><th>ดีไซเนอร์</th><th>ราคา</th></tr>
<tr><td>แมวนักบิน STL</td><td>Mali Studio</td><td>฿150</td></tr>
<tr><td>มังกรตั้งโต๊ะ STL</td><td>Nim.3D</td><td>฿220</td></tr></tbody></table></div><br><p><a class="btn" href="#checkout">ซื้อไฟล์</a></p></section>
`);

App.view('license',`
<section class="panel"><h2>สิทธิ์ใช้งานไฟล์โมเดล</h2>
<div class="scroll"><table><tbody><tr><th>แบบสิทธิ์</th><th>ใช้ได้</th></tr>
<tr><td>ส่วนตัว</td><td>พิมพ์ใช้เอง</td></tr>
<tr><td>เชิงพาณิชย์</td><td>พิมพ์ขายตามเงื่อนไข</td></tr></tbody></table></div><br><p><a class="btn" href="#checkout">ซื้อสิทธิ์ดาวน์โหลด</a></p></section>
`);

App.view('estimate',`
<section class="panel"><h2>ประเมินต้นทุนพิมพ์ 3D</h2>
<div class="form"><label>ไฟล์โมเดล<input type="file"></label><label>วัสดุ<input></label><label>ขนาด<input></label><label>จำนวน<input></label><button class="btn">ประเมินราคา</button></div><br><div class="grid"><div class="card"><p class="muted">ต้นทุนโดยประมาณต่อชิ้น</p>
<h2>฿420</h2></div></div></section>
`);

App.view('matching',`
<section class="panel"><h2>จับคู่ร้านผลิตอัตโนมัติ</h2>
<div class="form"><label>กระบวนการ (3D Print / CNC / Laser / Injection)<input></label><label>วัสดุ<input></label><label>จำนวน<input></label><button class="btn">ค้นหาร้าน</button></div><br><div class="scroll"><table><tbody><tr><th>ร้าน</th><th>แบ่งผลิต</th><th>ระยะเวลา</th></tr>
<tr><td>LayerLab</td><td>30 ชิ้น</td><td>21 วัน</td></tr>
<tr><td>PrintHouse</td><td>20 ชิ้น</td><td>21 วัน</td></tr></tbody></table></div></section>
`);

App.view('analytics',`
<section class="panel"><h2>Manufacturer Analytics</h2>
<div class="grid"><div class="card"><p class="muted">งานเสร็จตรงเวลา</p>
<h2>92%</h2></div>
<div class="card"><p class="muted">ผ่าน QC</p>
<h2>97%</h2></div>
<div class="card"><p class="muted">งานเดือนนี้</p>
<h2>8</h2></div></div></section>
`);

App.view('assistant',`
<section class="panel"><h2>AI Design Assistant</h2>
<p><b>ผู้ช่วย:</b> บอกไอเดียของคุณ แล้วจะช่วยเช็กว่าผลิตได้อย่างไร</p><br><div class="form"><label>ไอเดียของคุณ<input></label><button class="btn">ส่ง</button></div></section>
`);

App.view('adreport',`
<section class="panel"><h2>รายงานโฆษณา (ตัวอย่างสมมติ)</h2>
<div class="grid"><div class="card"><p class="muted">เงินที่ใช้</p>
<h2>฿5000</h2></div>
<div class="card"><p class="muted">คลิก</p>
<h2>820</h2></div>
<div class="card"><p class="muted">จองจ่ายจริง</p>
<h2>25</h2></div>
<div class="card"><p class="muted">ต้นทุนต่อการจอง</p>
<h2>฿200</h2></div></div><br><p>ค่าแอดที่ใช้ไปแล้วไม่คืน และไม่รับประกันยอดขาย</p></section>
`);

App.view('files',`
<section class="panel"><h2>สิทธิ์และประวัติการเข้าถึงไฟล์</h2>
<div class="scroll"><table><tbody><tr><th>ระดับ</th><th>ผู้เห็น</th><th>ข้อมูล</th></tr>
<tr><td>Public</td><td>ทุกคน</td><td>ภาพติดลายน้ำและรายละเอียด</td></tr>
<tr><td>Quotation</td><td>ร้านที่ยืนยันและเซ็น NDA</td><td>ข้อมูลสำหรับเสนอราคา</td></tr>
<tr><td>Production</td><td>ร้านที่ได้รับเลือก</td><td>ไฟล์ผลิตตามขอบเขต</td></tr></tbody></table></div><br><div class="scroll"><table><tbody><tr><th>เวลา</th><th>ผู้เปิด</th><th>ไฟล์</th><th>เจ้าของผลงาน</th></tr>
<tr><td>24 ธ.ค. 14:02</td><td>LayerLab</td><td>cat.stl</td><td>Mali Studio</td></tr></tbody></table></div><br><p>จำกัดการดาวน์โหลดตามสิทธิ์ของแต่ละระดับ</p></section>
`);

App.view('nda',`
<section class="panel"><h2>NDA ข้อตกลงรักษาความลับ</h2>
<p>ร่างตัวอย่าง: ร้านผลิตใช้ข้อมูลเพื่อเสนอราคาและผลิตเท่านั้น ห้ามเผยแพร่หรือทำซ้ำ</p><br><div class="form"><label>ชื่อร้าน<input></label><label>ผู้ลงนาม<input></label><button class="btn">ยอมรับ NDA</button></div></section>
`);
