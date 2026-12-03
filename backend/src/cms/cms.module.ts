import {
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { BannerPosition, UserRole } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';
import { Public, Roles } from '../common/decorators/roles.decorator';
import { sanitizeText } from '../common/utils/sanitize.util';
import { PrismaService } from '../prisma/prisma.service';

export class CreateBannerDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ctaText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ctaLink?: string;

  @ApiProperty()
  @IsString()
  imageUrl: string;

  @ApiPropertyOptional({ enum: BannerPosition, default: BannerPosition.HERO })
  @IsOptional()
  @IsEnum(BannerPosition)
  position?: BannerPosition;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertCmsContentDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsString()
  content: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadataJson?: any;
}

export class UpdateStoreSettingsDto {
  @IsOptional() @IsString() storeName?: string;
  @IsOptional() @IsString() tagline?: string;
  @IsOptional() @IsString() announcementText?: string;
  @IsOptional() @IsBoolean() announcementActive?: boolean;
  @IsOptional() @IsString() supportEmail?: string;
  @IsOptional() @IsString() supportPhone?: string;
  @IsOptional() @IsString() businessAddress?: string;
  @IsOptional() @IsString() gstNumber?: string;
  @IsOptional() @IsNumber() taxRatePercent?: number;
  @IsOptional() @IsNumber() shippingFlatRate?: number;
  @IsOptional() @IsNumber() freeShippingThreshold?: number;
  @IsOptional() @IsBoolean() codEnabled?: boolean;
  @IsOptional() @IsNumber() codFee?: number;
  @IsOptional() @IsBoolean() razorpayEnabled?: boolean;
  @IsOptional() @IsString() razorpayKeyId?: string;
  @IsOptional() @IsString() razorpayKeySecret?: string;
  @IsOptional() @IsString() razorpayWebhookSecret?: string;
  @IsOptional() @IsString() instagramUrl?: string;
  @IsOptional() @IsString() facebookUrl?: string;
}

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

  async getBanners(position?: BannerPosition, includeInactive = false) {
    return this.prisma.banner.findMany({
      where: {
        ...(position ? { position } : {}),
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createBanner(dto: CreateBannerDto) {
    return this.prisma.banner.create({
      data: {
        title: sanitizeText(dto.title),
        subtitle: dto.subtitle ? sanitizeText(dto.subtitle) : null,
        ctaText: dto.ctaText ? sanitizeText(dto.ctaText) : null,
        ctaLink: dto.ctaLink || null,
        imageUrl: dto.imageUrl,
        position: dto.position ?? BannerPosition.HERO,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateBanner(id: string, dto: Partial<CreateBannerDto>) {
    const existing = await this.prisma.banner.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Banner not found');

    return this.prisma.banner.update({
      where: { id },
      data: {
        title: dto.title ? sanitizeText(dto.title) : existing.title,
        subtitle:
          dto.subtitle !== undefined
            ? dto.subtitle
              ? sanitizeText(dto.subtitle)
              : null
            : existing.subtitle,
        ctaText:
          dto.ctaText !== undefined
            ? dto.ctaText
              ? sanitizeText(dto.ctaText)
              : null
            : existing.ctaText,
        ctaLink: dto.ctaLink !== undefined ? dto.ctaLink || null : existing.ctaLink,
        imageUrl: dto.imageUrl ?? existing.imageUrl,
        position: dto.position ?? existing.position,
        sortOrder: dto.sortOrder ?? existing.sortOrder,
        isActive: dto.isActive ?? existing.isActive,
      },
    });
  }

  async deleteBanner(id: string) {
    const existing = await this.prisma.banner.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Banner not found');
    await this.prisma.banner.delete({ where: { id } });
    return { message: 'Banner deleted' };
  }

  async getAllContent() {
    return this.prisma.cmsContent.findMany({ orderBy: { key: 'asc' } });
  }

  async getContentByKey(key: string) {
    const item = await this.prisma.cmsContent.findUnique({ where: { key } });
    if (!item) throw new NotFoundException(`CMS content "${key}" not found`);
    return item;
  }

  async upsertContent(key: string, dto: UpsertCmsContentDto) {
    return this.prisma.cmsContent.upsert({
      where: { key },
      create: {
        key,
        title: sanitizeText(dto.title),
        content: dto.content,
        metadataJson: dto.metadataJson ?? undefined,
      },
      update: {
        title: sanitizeText(dto.title),
        content: dto.content,
        metadataJson: dto.metadataJson ?? undefined,
      },
    });
  }

  async getSettings() {
    let settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.storeSettings.create({ data: { id: 'default' } });
    }
    const effectiveKeyId = settings.razorpayKeyId || process.env.RAZORPAY_KEY_ID || '';
    const effectiveSecret = settings.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET || '';
    const { razorpayKeySecret: _s, razorpayWebhookSecret: _w, ...publicSettings } = settings;
    return {
      ...publicSettings,
      razorpayKeyId: effectiveKeyId || null,
      razorpayConfigured: Boolean(effectiveKeyId && effectiveSecret),
    };
  }

  async getAdminSettings() {
    let settings = await this.prisma.storeSettings.findUnique({ where: { id: 'default' } });
    if (!settings) {
      settings = await this.prisma.storeSettings.create({ data: { id: 'default' } });
    }
    const effectiveKeyId = settings.razorpayKeyId || process.env.RAZORPAY_KEY_ID || '';
    const effectiveSecret = settings.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET || '';
    const effectiveWebhook =
      settings.razorpayWebhookSecret || process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const { razorpayKeySecret: _s, razorpayWebhookSecret: _w, ...rest } = settings;
    return {
      ...rest,
      razorpayKeyId: effectiveKeyId,
      hasRazorpaySecret: Boolean(effectiveSecret),
      razorpaySecretHint: effectiveSecret ? `••••${effectiveSecret.slice(-4)}` : '',
      hasWebhookSecret: Boolean(effectiveWebhook),
      webhookSecretHint: effectiveWebhook ? `••••${effectiveWebhook.slice(-4)}` : '',
      razorpayConfigured: Boolean(effectiveKeyId && effectiveSecret),
    };
  }

  async updateSettings(dto: UpdateStoreSettingsDto) {
    await this.getSettings();
    const data: Record<string, any> = { ...dto };
    // Preserve existing secrets if left blank during settings save
    if (!dto.razorpayKeySecret || dto.razorpayKeySecret.trim() === '') {
      delete data.razorpayKeySecret;
    } else {
      data.razorpayKeySecret = dto.razorpayKeySecret.trim();
    }
    if (!dto.razorpayWebhookSecret || dto.razorpayWebhookSecret.trim() === '') {
      delete data.razorpayWebhookSecret;
    } else {
      data.razorpayWebhookSecret = dto.razorpayWebhookSecret.trim();
    }
    if (dto.razorpayKeyId !== undefined) {
      data.razorpayKeyId = dto.razorpayKeyId.trim() || null;
    }

    await this.prisma.storeSettings.update({
      where: { id: 'default' },
      data,
    });
    return this.getAdminSettings();
  }
}

@ApiTags('CMS & Store Settings')
@Controller('cms')
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Public()
  @Get('banners')
  @ApiOperation({ summary: 'Get active homepage/promo banners' })
  getBanners(
    @Query('position') position?: BannerPosition,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.cmsService.getBanners(position, includeInactive === 'true');
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Post('banners')
  @ApiOperation({ summary: 'Create banner (Admin)' })
  createBanner(@Body() dto: CreateBannerDto) {
    return this.cmsService.createBanner(dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('banners/:id')
  @ApiOperation({ summary: 'Update banner (Admin)' })
  updateBanner(@Param('id') id: string, @Body() dto: Partial<CreateBannerDto>) {
    return this.cmsService.updateBanner(id, dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Delete('banners/:id')
  @ApiOperation({ summary: 'Delete banner (Admin)' })
  deleteBanner(@Param('id') id: string) {
    return this.cmsService.deleteBanner(id);
  }

  @Public()
  @Get('content')
  @ApiOperation({ summary: 'List all CMS blocks & policy pages' })
  getAllContent() {
    return this.cmsService.getAllContent();
  }

  @Public()
  @Get('content/:key')
  @ApiOperation({ summary: 'Get CMS content block by key' })
  getContentByKey(@Param('key') key: string) {
    return this.cmsService.getContentByKey(key);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('content/:key')
  @ApiOperation({ summary: 'Create or update CMS content block (Admin)' })
  upsertContent(@Param('key') key: string, @Body() dto: UpsertCmsContentDto) {
    return this.cmsService.upsertContent(key, dto);
  }

  @Public()
  @Get('settings')
  @ApiOperation({ summary: 'Get public store shipping, tax & announcement settings' })
  getSettings() {
    return this.cmsService.getSettings();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('settings/admin')
  @ApiOperation({ summary: 'Get store settings including masked Razorpay status (Admin)' })
  getAdminSettings() {
    return this.cmsService.getAdminSettings();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('settings')
  @ApiOperation({ summary: 'Update shipping, tax, Razorpay keys & store settings (Admin)' })
  updateSettings(@Body() dto: UpdateStoreSettingsDto) {
    return this.cmsService.updateSettings(dto);
  }
}

@Module({
  controllers: [CmsController],
  providers: [CmsService],
  exports: [CmsService],
})
export class CmsModule {}
