import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { contactClickInput, declineInput, listPremiumQuery, type Me, moderateShopInput, pageQuery, premiumPostInput, premiumQuoteInput, premiumRequestInput, premiumTemplateInput, type PremiumTemplateInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { PremiumService } from './premium.service.js';

type Page = z.infer<typeof pageQuery>;
/** ทีมงานตรวจโพสต์ได้ แต่ส่งคำขอและอ่านคำขอของลูกค้าไม่ได้ */
const CUSTOMER = ['BUYER', 'DESIGNER', 'SHOP'] as const;
@Controller('premium')
export class PremiumController {
  constructor(private readonly premium: PremiumService) {}
  @Get('posts') list(@Query(new ZodPipe(listPremiumQuery)) q: z.infer<typeof listPremiumQuery>, @User() user?: Me) { return this.premium.list(q, user); }
  @Get('posts/mine') @Auth('SHOP') mine(@User() user: Me) { return this.premium.mine(user); }
  @Get('posts/pending') @Auth('ADMIN') pending(@User() user: Me) { return this.premium.pending(user); }
  @Get('posts/:id') post(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { return this.premium.post(id, user); }
  @Post('posts') @Auth('SHOP') create(@Body(new ZodPipe(premiumPostInput)) b: z.infer<typeof premiumPostInput>, @User() user: Me) { return this.premium.create(b, user); }
  @Put('posts/:id') @HttpCode(204) @Auth('SHOP') update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(premiumPostInput)) b: z.infer<typeof premiumPostInput>, @User() user: Me) { return this.premium.update(id, b, user); }
  @Delete('posts/:id') @HttpCode(204) @Auth('SHOP') remove(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.premium.remove(id, user); }
  @Post('posts/:id/moderate') @HttpCode(204) @Auth('ADMIN') moderate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moderateShopInput)) b: z.infer<typeof moderateShopInput>) { return this.premium.moderate(id, b); }

  @Get('template') @Auth('SHOP') template(@User() user: Me) { return this.premium.template(user); }
  @Put('template') @HttpCode(204) @Auth('SHOP') save(@Body(new ZodPipe(premiumTemplateInput)) b: PremiumTemplateInput, @User() user: Me) { return this.premium.saveTemplate(b, user); }
  @Get('shops') shops() { return this.premium.openShops(); }
  @Get('shops/:id') shop(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { return this.premium.shop(id, user); }
  @Post('shops/:id/contact') @HttpCode(204) contacted(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(contactClickInput)) b: z.infer<typeof contactClickInput>) { return this.premium.contacted(id, b.channel); }
  @Get('stats') @Auth('ADMIN') stats() { return this.premium.stats(); }
  @Get('stats/mine') @Auth('SHOP') myStats(@User() user: Me) { return this.premium.myStats(user); }

  @Post('requests') @Auth(...CUSTOMER) request(@Body(new ZodPipe(premiumRequestInput)) b: z.infer<typeof premiumRequestInput>, @User() user: Me) { return this.premium.request(b, user); }
  @Get('requests/mine') @Auth(...CUSTOMER) sent(@Query(new ZodPipe(pageQuery)) q: Page, @User() user: Me) { return this.premium.sent(q.page, user); }
  @Get('requests/received') @Auth('SHOP') received(@Query(new ZodPipe(pageQuery)) q: Page, @User() user: Me) { return this.premium.received(q.page, user); }
  @Get('requests/:id') @Auth(...CUSTOMER) view(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.premium.view(id, user); }
  @Post('requests/:id/quote') @HttpCode(204) @Auth('SHOP') quote(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(premiumQuoteInput)) b: z.infer<typeof premiumQuoteInput>, @User() user: Me) { return this.premium.quote(id, b, user); }
  @Post('requests/:id/decline') @HttpCode(204) @Auth('SHOP') decline(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(declineInput)) b: z.infer<typeof declineInput>, @User() user: Me) { return this.premium.decline(id, b, user); }
  @Post('requests/:id/cancel') @HttpCode(204) @Auth(...CUSTOMER) cancel(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.premium.cancel(id, user); }
}
