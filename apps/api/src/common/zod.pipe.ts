import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}
  transform(value: unknown): T {
    const r = this.schema.safeParse(value ?? {});
    if (r.success) return r.data;
    // ข้อความของกฎที่เขียนเองบอกผู้ใช้ได้ว่าช่องไหนผิด
    const custom = r.error.issues.find((i) => i.code === 'custom')?.message;
    throw new BadRequestException({ message: custom ?? 'ข้อมูลไม่ถูกต้อง', issues: r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) });
  }
}
