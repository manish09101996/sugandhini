import { Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async getWishlist(userId: string) {
    return this.prisma.wishlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          include: {
            category: true,
            images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
            variants: { where: { isActive: true }, orderBy: { weightGrams: 'asc' } },
          },
        },
      },
    });
  }

  async toggle(userId: string, productId: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('Product not found');

    const existing = await this.prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });

    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
      return { saved: false, items: await this.getWishlist(userId) };
    }

    await this.prisma.wishlistItem.create({ data: { userId, productId } });
    return { saved: true, items: await this.getWishlist(userId) };
  }

  async remove(userId: string, productId: string) {
    await this.prisma.wishlistItem.deleteMany({ where: { userId, productId } });
    return { items: await this.getWishlist(userId) };
  }
}

@ApiTags('Wishlist')
@ApiBearerAuth()
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated user wishlist' })
  getWishlist(@CurrentUser() user: AuthUserPayload) {
    return this.wishlistService.getWishlist(user.sub);
  }

  @Post(':productId')
  @ApiOperation({ summary: 'Toggle product in wishlist' })
  toggle(@CurrentUser() user: AuthUserPayload, @Param('productId') productId: string) {
    return this.wishlistService.toggle(user.sub, productId);
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Remove product from wishlist' })
  remove(@CurrentUser() user: AuthUserPayload, @Param('productId') productId: string) {
    return this.wishlistService.remove(user.sub, productId);
  }
}

@Module({
  controllers: [WishlistController],
  providers: [WishlistService],
  exports: [WishlistService],
})
export class WishlistModule {}
