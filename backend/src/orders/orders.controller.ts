import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuthUserPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateOrderDto, OrderQueryDto, UpdateOrderAdminDto } from './dto/orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Place a new order from cart (COD or Razorpay)' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(user.sub, dto);
  }

  @Get('my')
  @ApiOperation({ summary: 'List authenticated customer orders' })
  findMyOrders(@CurrentUser() user: AuthUserPayload) {
    return this.ordersService.findMyOrders(user.sub);
  }

  @Roles(UserRole.ADMIN)
  @Get('admin/all')
  @ApiOperation({ summary: 'List all orders for fulfillment (Admin)' })
  findAllAdmin(@Query() query: OrderQueryDto) {
    return this.ordersService.findAllAdmin(query);
  }

  @Roles(UserRole.ADMIN)
  @Patch('admin/:id/status')
  @ApiOperation({ summary: 'Update order, payment, and shipping status (Admin)' })
  updateOrderAdmin(@Param('id') id: string, @Body() dto: UpdateOrderAdminDto) {
    return this.ordersService.updateOrderAdmin(id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order details by ID or orderNumber' })
  findOne(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.ordersService.findOrderById(user.sub, user.role, id);
  }

  @Get(':id/invoice')
  @ApiOperation({ summary: 'Get structured GST invoice data for order' })
  getInvoice(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.ordersService.getInvoiceData(user.sub, user.role, id);
  }
}
