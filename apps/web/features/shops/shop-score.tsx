import type { ShopSummary } from '@printdrop/shared';

export const ShopScore = ({ shop: s }: { shop: ShopSummary }) => <p>{s.reviews ? <><span className="text-warn-solid" aria-hidden>★</span> <b>{s.average.toFixed(1)}</b> ({s.reviews} รีวิว)</> : 'ร้านใหม่ ยังไม่มีรีวิว'}</p>;
