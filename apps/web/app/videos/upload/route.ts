import { MAX_CLIP_BYTES } from '@printdrop/shared';
import { forwardUpload } from '@/lib/forward-upload';

export async function POST(request: Request) { return forwardUpload(request, '/clips', MAX_CLIP_BYTES, 'วิดีโอใหญ่เกิน 50 MB'); }
