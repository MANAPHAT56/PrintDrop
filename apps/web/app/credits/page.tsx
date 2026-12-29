import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'เครดิตภาพ' };
const photos = [
  ['cat', 'Laser Cat - MakerBot Replicator 2 v01', '9672622109'],
  ['frog', '3D printed blue treefrog', '8591721421'],
  ['monster', 'CreativeTools.se - PackshotCreator - 3D printed monster figure', '4325048685'],
  ['pumpkin', 'CreativeTools.se - PackshotCreator - ZPrinter - 3D printed pumpkin', '5169648903'],
];
export default function Credits() {
  return (
    <>
      <h1 className="pt-4">เครดิตภาพ</h1>
      <p className="mb-6 text-gray">ภาพผลงานตัวอย่างถ่ายโดย Creative Tools ใช้ตามสัญญา <a className="link" href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> ย่อขนาด ลบ metadata อาจถูกตัดขอบเมื่อแสดงผล และบางภาพ (แมวกับมอนสเตอร์) ตัดมุมใกล้แยกเป็นภาพเพิ่ม เจ้าของภาพไม่ได้เกี่ยวข้องกับ PrintDrop</p>
      <ul className="grid gap-4 sm:grid-cols-2">{photos.map(([file, title, id]) => <li key={file} className="panel flex items-center gap-4"><img src={`/art/${file}.jpg`} alt="" className="size-20 rounded-field bg-line object-cover" /><a className="link min-w-0 wrap-anywhere" href={`https://www.flickr.com/photos/creative_tools/${id}/`}>{title}</a></li>)}</ul>
    </>
  );
}
