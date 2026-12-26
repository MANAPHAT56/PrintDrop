// หน้าจอเนื้อหาคงที่: คำสั่งซื้อและการติดต่อ

App.view('notifications',`
<section class="panel"><h2>Notification Center</h2>
<div class="scroll"><table><tbody><tr><th>เรื่อง</th><th>ช่องทาง</th></tr>
<tr><td>ชำระเงินสำเร็จ</td><td>อีเมล</td></tr>
<tr><td>แคมเปญใกล้ครบเป้า</td><td>LINE</td></tr></tbody></table></div></section>
`);

App.view('chat',`
<section class="panel"><h2>Chat / Negotiation</h2>
<p><b>LayerLab:</b> ถ้าสั่ง 50 ชิ้น ต้นทุน ฿420</p><br><p><b>Mali Studio:</b> ขอระยะผลิต 30 วันได้ไหม</p><br><div class="form"><label>ข้อความ<input></label><button class="btn">ส่ง</button></div></section>
`);
