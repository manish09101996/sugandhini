import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { CartService } from './cart.service';
import {
  AddToCartDto,
  CartSummaryQueryDto,
  MergeCartDto,
  UpdateCartItemDto,
} from './dto/cart.dto';

@ApiTags('Cart')
@ApiBearerAuth()
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated user cart with pricing breakdown' })
  getCart(@CurrentUser() user: AuthUserPayload, @Query() query: CartSummaryQueryDto) {
    return this.cartService.getCartWithSummary(
      user.sub,
      query.couponCode,
      query.paymentMethod === 'COD' ? 'COD' : 'RAZORPAY',
    );
  }

  @Post('items')
  @ApiOperation({ summary: 'Add a product weight variant to cart' })
  addItem(@CurrentUser() user: AuthUserPayload, @Body() dto: AddToCartDto) {
    return this.cartService.addItem(user.sub, dto);
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity' })
  updateItem(
    @CurrentUser() user: AuthUserPayload,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(user.sub, itemId, dto.quantity);
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove item from cart' })
  removeItem(@CurrentUser() user: AuthUserPayload, @Param('itemId') itemId: string) {
    return this.cartService.removeItem(user.sub, itemId);
  }

  @Post('merge')
  @ApiOperation({ summary: 'Merge guest local cart items after login' })
  merge(@CurrentUser() user: AuthUserPayload, @Body() dto: MergeCartDto) {
    return this.cartService.mergeGuestCart(user.sub, dto);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear all items in cart' })
  clear(@CurrentUser() user: AuthUserPayload) {
    return this.cartService.clearCart(user.sub);
  }
}
