import { Body, type CanActivate, ConflictException, Controller, createParamDecorator, type ExecutionContext, ForbiddenException, Get, HttpCode, Inject, Injectable, NotFoundException, Post, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { becomeDesignerInput, type Me, type Role } from '@printdrop/shared';
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify, type JWTPayload, SignJWT } from 'jose';
import { z } from 'zod';
import { CONFIG, type Config } from '../config.js';
import { isUniqueViolation, PrismaService } from '../common/prisma.service.js';
import { ZodPipe } from '../common/zod.pipe.js';

const ROLES_KEY = 'roles', DEV_ISSUER = 'printdrop-dev', AUDIENCE = 'authenticated';
/** ต้องเข้าสู่ระบบ ถ้าระบุบทบาทต้องตรงอย่างน้อยหนึ่งบทบาท */
export const Auth = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const User = createParamDecorator((_: unknown, ctx: ExecutionContext): Me | undefined => ctx.switchToHttp().getRequest().user);

@Injectable()
export class AuthService {
  private readonly secret: Uint8Array;
  private readonly jwks?: ReturnType<typeof createRemoteJWKSet>;
  constructor(@Inject(CONFIG) private readonly config: Config, private readonly db: PrismaService) {
    this.secret = new TextEncoder().encode(config.devJwtSecret);
    if (config.supabaseUrl) this.jwks = createRemoteJWKSet(new URL(config.supabaseUrl + '/auth/v1/.well-known/jwks.json'));
  }

  private async claims(token: string): Promise<JWTPayload> {
    if (this.config.devAuth && decodeProtectedHeader(token).alg === 'HS256')
      return (await jwtVerify(token, this.secret, { algorithms: ['HS256'], issuer: DEV_ISSUER, audience: AUDIENCE })).payload;
    if (!this.jwks) throw new Error('no verifier');
    return (await jwtVerify(token, this.jwks, { algorithms: ['ES256', 'RS256'], issuer: this.config.supabaseUrl + '/auth/v1', audience: AUDIENCE })).payload;
  }

  /** role อ่านจากฐานข้อมูลเสมอ เพราะผู้ใช้แก้ metadata ใน JWT ของ Supabase เองได้ */
  async verify(token: string): Promise<Me> {
    let payload: JWTPayload;
    try { payload = await this.claims(token); } catch { throw new UnauthorizedException('เข้าสู่ระบบใหม่อีกครั้ง'); }
    const id = z.uuid().safeParse(payload.sub);
    if (!id.success) throw new UnauthorizedException('เข้าสู่ระบบใหม่อีกครั้ง');
    const select = { id: true, name: true, role: true } as const, where = { id: id.data };
    const found = await this.db.user.findUnique({ where, select });
    if (found) return found;
    if (payload.iss === DEV_ISSUER) throw new UnauthorizedException('ไม่พบบัญชีตัวอย่าง');
    const name = z.object({ name: z.string().trim().min(1).transform((v) => [...v].slice(0, 60).join('')) }).safeParse(payload.user_metadata);
    try { return await this.db.user.create({ data: { id: id.data, name: name.success ? name.data.name : 'สมาชิกใหม่' }, select }); }
    catch (e) { if (isUniqueViolation(e)) return this.db.user.findUniqueOrThrow({ where, select }); throw e; }
  }

  /** ดีไซเนอร์ทำได้ทุกอย่างที่ผู้ซื้อทำได้ จึงเปลี่ยนบทบาทโดยไม่เสียสิทธิ์เดิม เรียกซ้ำไม่ทับข้อมูล */
  async becomeDesigner(user: Me, bio: string) {
    const { count } = await this.db.user.updateMany({ where: { id: user.id, role: 'BUYER', OR: [{ shop: null }, { shop: { rejection: { not: null } } }] }, data: { role: 'DESIGNER', bio } });
    if (!count && user.role === 'BUYER') throw new ConflictException('คุณมีใบสมัครเปิดร้านรอตรวจอยู่ หนึ่งบัญชีเป็นได้อย่างเดียว');
  }

  devToken(userId: string) {
    if (!this.config.devAuth) throw new NotFoundException();
    return new SignJWT().setProtectedHeader({ alg: 'HS256' }).setSubject(userId).setIssuer(DEV_ISSUER).setAudience(AUDIENCE).setIssuedAt().setExpirationTime('8h').sign(this.secret);
  }
  devUsers() {
    if (!this.config.devAuth) throw new NotFoundException();
    return this.db.user.findMany({ where: { NOT: { name: { startsWith: 'ผู้ซื้อตัวอย่าง' } } }, select: { id: true, name: true, role: true }, orderBy: { id: 'asc' }, take: 20 });
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService, private readonly reflector: Reflector) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest(), roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (token) req.user = await this.auth.verify(token);
    if (!roles) return true;
    if (!req.user) throw new UnauthorizedException('กรุณาเข้าสู่ระบบ');
    if (roles.length && !roles.includes(req.user.role)) throw new ForbiddenException('บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้');
    return true;
  }
}

const devLogin = z.object({ userId: z.uuid() });
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Get('health') health() { return { ok: true }; }
  @Get('me') @Auth() me(@User() user: Me) { return user; }
  @Post('me/designer') @HttpCode(204) @Auth('BUYER', 'DESIGNER') becomeDesigner(@Body(new ZodPipe(becomeDesignerInput)) b: z.infer<typeof becomeDesignerInput>, @User() user: Me) { return this.auth.becomeDesigner(user, b.bio); }
  @Get('auth/dev-users') devUsers() { return this.auth.devUsers(); }
  @Post('auth/dev-login') async devLogin(@Body(new ZodPipe(devLogin)) body: z.infer<typeof devLogin>) { return { token: await this.auth.devToken(body.userId) }; }
}
