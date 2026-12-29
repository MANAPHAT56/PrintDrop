import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { commentInput, createDesignInput, listDesignsQuery, type Me, moderateInput, openDateInput, pageQuery, revokeTrophyInput, shareInput, type Trophy, trophyKey, updateDesignInput } from '@printdrop/shared';
import type { z } from 'zod';
import { Auth, User } from '../auth/auth.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { DesignsService } from './designs.service.js';

@Controller()
export class DesignsController {
  constructor(private readonly designs: DesignsService) {}
  @Get('designs') list(@Query(new ZodPipe(listDesignsQuery)) q: z.infer<typeof listDesignsQuery>, @User() user?: Me) { return this.designs.list(q, user); }
  @Get('designs/mine') @Auth('DESIGNER') mine(@Query(new ZodPipe(pageQuery)) q: z.infer<typeof pageQuery>, @User() user: Me) { return this.designs.mine(q.page, user); }
  @Get('designs/pending') @Auth('ADMIN') pending() { return this.designs.pending(); }
  @Get('designs/:slug') detail(@Param('slug') slug: string, @User() user?: Me) { return this.designs.detail(slug, user); }
  @Post('designs') @Auth('DESIGNER') create(@Body(new ZodPipe(createDesignInput)) b: z.infer<typeof createDesignInput>, @User() user: Me) { return this.designs.create(b, user); }
  @Put('designs/:id') @HttpCode(204) @Auth('DESIGNER') update(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateDesignInput)) b: z.infer<typeof updateDesignInput>, @User() user: Me) { return this.designs.update(id, b, user); }
  @Delete('designs/:id') @HttpCode(204) @Auth('DESIGNER') remove(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.remove(id, user); }
  @Post('designs/:id/moderate') @HttpCode(204) @Auth('ADMIN') moderate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(moderateInput)) b: z.infer<typeof moderateInput>) { return this.designs.moderate(id, b); }
  @Put('designs/:id/open-date') @HttpCode(204) @Auth('DESIGNER') openDate(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(openDateInput)) b: z.infer<typeof openDateInput>, @User() user: Me) { return this.designs.setOpenDate(id, b, user); }
  @Post('designs/:id/advance') @HttpCode(200) @Auth('DESIGNER') advance(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.advance(id, user); }
  @Put('designs/:id/like') @HttpCode(204) @Auth() like(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.like(id, user, true); }
  @Delete('designs/:id/like') @HttpCode(204) @Auth() unlike(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.like(id, user, false); }
  @Put('designs/:id/interest') @HttpCode(204) @Auth() want(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.interest(id, user, true); }
  @Delete('designs/:id/interest') @HttpCode(204) @Auth() unwant(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.interest(id, user, false); }
  @Post('designs/:id/shares') @HttpCode(204) share(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(shareInput)) b: z.infer<typeof shareInput>) { return this.designs.share(id, b.channel); }
  @Post('designs/:id/comments') @Auth() comment(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(commentInput)) b: z.infer<typeof commentInput>, @User() user: Me) { return this.designs.comment(id, b.text, user); }
  @Delete('comments/:id') @HttpCode(204) @Auth() deleteComment(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.deleteComment(id, user); }
  @Get('designers/:id') profile(@Param('id', ParseUUIDPipe) id: string, @User() user?: Me) { return this.designs.profile(id, user); }
  @Get('designers/:id/partners/:shopId') partnerWork(@Param('id', ParseUUIDPipe) id: string, @Param('shopId', ParseUUIDPipe) shopId: string, @User() user?: Me) { return this.designs.partnerWork(id, shopId, user); }
  @Put('designers/:id/trophies/:trophy/revocation') @HttpCode(204) @Auth('ADMIN') revoke(@Param('id', ParseUUIDPipe) id: string, @Param('trophy', new ZodPipe(trophyKey)) trophy: Trophy, @Body(new ZodPipe(revokeTrophyInput)) b: z.infer<typeof revokeTrophyInput>, @User() user: Me) { return this.designs.revokeTrophy(id, trophy, b.reason, user); }
  @Delete('designers/:id/trophies/:trophy/revocation') @HttpCode(204) @Auth('ADMIN') restore(@Param('id', ParseUUIDPipe) id: string, @Param('trophy', new ZodPipe(trophyKey)) trophy: Trophy) { return this.designs.restoreTrophy(id, trophy); }
  @Put('designers/:id/follow') @HttpCode(204) @Auth() follow(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.follow(id, user, true); }
  @Delete('designers/:id/follow') @HttpCode(204) @Auth() unfollow(@Param('id', ParseUUIDPipe) id: string, @User() user: Me) { return this.designs.follow(id, user, false); }
}
