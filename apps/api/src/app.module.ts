import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController, AuthGuard, AuthService } from './auth/auth.js';
import { CampaignsController, CampaignsService } from './campaigns/campaigns.js';
import { ClipsController, ClipsService } from './clips/clips.js';
import { VideoStorage } from './clips/video.js';
import { PrismaService } from './common/prisma.service.js';
import { CONFIG, type Config } from './config.js';
import { DesignsController } from './designs/designs.controller.js';
import { DesignsService } from './designs/designs.service.js';
import { Attachments, AttachmentsController } from './files/attachments.js';
import { FilesController, ImageStorage, PrivateStorage } from './files/files.js';
import { HireController } from './hire/hire.controller.js';
import { HireService } from './hire/hire.service.js';
import { OrdersController, OrdersService } from './orders/orders.js';
import { PaymentsController, PaymentsService } from './payments/payments.js';
import { DisabledPaymentProvider, MockPaymentProvider, PAYMENT_PROVIDER } from './payments/provider.js';
import { StripePaymentProvider } from './payments/stripe.js';
import { PremiumController } from './premium/premium.controller.js';
import { PremiumService } from './premium/premium.service.js';
import { ProductionController, ProductionService } from './production/production.js';
import { ProductionStorage } from './production/storage.js';
import { ReportsController, ReportsService } from './reports/reports.js';
import { ReviewsController, ReviewsService } from './reviews/reviews.js';
import { ShopsController, ShopsService } from './shops/shops.js';

@Global()
@Module({})
export class CoreModule {
  static with(config: Config): DynamicModule { return { module: CoreModule, providers: [{ provide: CONFIG, useValue: config }, PrismaService], exports: [CONFIG, PrismaService] }; }
}
@Module({ controllers: [AuthController], providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }] })
export class AuthModule {}
@Module({ controllers: [FilesController, AttachmentsController], providers: [ImageStorage, PrivateStorage, Attachments], exports: [ImageStorage, PrivateStorage, Attachments] })
export class FilesModule {}
@Module({ imports: [FilesModule], controllers: [DesignsController], providers: [DesignsService], exports: [DesignsService] })
export class DesignsModule {}
@Module({ imports: [DesignsModule], controllers: [ClipsController], providers: [ClipsService, VideoStorage] })
export class ClipsModule {}
@Module({ controllers: [ProductionController], providers: [ProductionService, ProductionStorage], exports: [ProductionStorage] })
export class ProductionModule {}
@Module({ controllers: [ShopsController], providers: [ShopsService] })
export class ShopsModule {}
@Module({
  controllers: [PaymentsController], exports: [PaymentsService],
  providers: [PaymentsService, { provide: PAYMENT_PROVIDER, inject: [CONFIG], useFactory: (c: Config) => (c.stripe ? new StripePaymentProvider(c.stripe) : c.mockPayments ? new MockPaymentProvider() : new DisabledPaymentProvider()) }],
})
export class PaymentsModule {}
@Module({ imports: [PaymentsModule], controllers: [CampaignsController], providers: [CampaignsService] })
export class CampaignsModule {}
@Module({ imports: [PaymentsModule, DesignsModule], controllers: [OrdersController], providers: [OrdersService] })
export class OrdersModule {}
@Module({ controllers: [ReviewsController], providers: [ReviewsService] })
export class ReviewsModule {}
@Module({ controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}
@Module({ imports: [FilesModule], controllers: [PremiumController], providers: [PremiumService] })
export class PremiumModule {}
@Module({ imports: [FilesModule, ProductionModule], controllers: [HireController], providers: [HireService] })
export class HireModule {}

@Module({})
export class AppModule {
  static with(config: Config): DynamicModule { return { module: AppModule, imports: [CoreModule.with(config), AuthModule, FilesModule, DesignsModule, ClipsModule, ProductionModule, ShopsModule, PaymentsModule, CampaignsModule, OrdersModule, ReviewsModule, ReportsModule, ...(config.premium ? [PremiumModule] : []), ...(config.hire ? [HireModule] : [])] }; }
}
