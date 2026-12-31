import { MAX_PRODUCTION_BYTES } from '@printdrop/shared';
import { forwardUpload } from '@/lib/forward-upload';

export async function POST(request: Request, { params }: { params: Promise<{ job: string }> }) {
  return forwardUpload(request, `/hire/jobs/${encodeURIComponent((await params).job)}/files`, MAX_PRODUCTION_BYTES, 'ไฟล์ใหญ่เกิน 50 MB');
}
