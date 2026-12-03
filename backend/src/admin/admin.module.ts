import { Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { OrderStatus, UserRole } from '@prisma/client';
import { IsBoolean } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

export class ToggleCustomerStatusDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardAnalytics() {
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      orders,
      recentOrders,
      lowStockVariants,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
      this.prisma.product.count(),
      this.prisma.order.findMany({
        where: { orderStatus: { not: OrderStatus.CANCELLED } },
        select: { totalAmount: true, createdAt: true, paymentStatus: true },
      }),
      this.prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: true,
        },
      }),
      this.prisma.productVariant.findMany({
        where: { stock: { lte: 15 }, isActive: true },
        take: 8,
        orderBy: { stock: 'asc' },
        include: { product: { select: { id: true, name: true, slug: true } } },
      }),
    ]);

    const totalSales = Number(
      orders.reduce((sum, o) => sum + Number(o.totalAmount), 0).toFixed(2),
    );

    // Group revenue by month (last 6 months)
    const monthlyMap = new Map<string, { label: string; revenue: number; orders: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, { label, revenue: 0, orders: 0 });
    }

    for (const order of orders) {
      const d = new Date(order.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = monthlyMap.get(key);
      if (entry) {
        entry.revenue = Number((entry.revenue + Number(order.totalAmount)).toFixed(2));
        entry.orders += 1;
      }
    }

    return {
      kpis: {
        totalSales,
        totalOrders,
        totalCustomers,
        totalProducts,
      },
      revenueSeries: Array.from(monthlyMap.values()),
      recentOrders,
      lowStockVariants,
    };
  }

  async getCustomers() {
    const customers = await this.prisma.user.findMany({
      where: { role: UserRole.CUSTOMER },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        createdAt: true,
        orders: {
          select: { id: true, totalAmount: true, orderStatus: true },
        },
      },
    });

    return customers.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      isActive: c.isActive,
      createdAt: c.createdAt,
      orderCount: c.orders.length,
      totalSpent: Number(
        c.orders
          .filter((o) => o.orderStatus !== OrderStatus.CANCELLED)
          .reduce((sum, o) => sum + Number(o.totalAmount), 0)
          .toFixed(2),
      ),
    }));
  }

  async toggleCustomerStatus(id: string, isActive: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.role !== UserRole.CUSTOMER) {
      throw new NotFoundException('Customer not found');
    }
    return this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, name: true, email: true, isActive: true },
    });
  }
}

@ApiTags('Admin Analytics & Customers')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('analytics')
  @ApiOperation({ summary: 'Get sales, orders, customers, products & revenue chart data (Admin)' })
  getAnalytics() {
    return this.adminService.getDashboardAnalytics();
  }

  @Get('customers')
  @ApiOperation({ summary: 'List all customers with order metrics (Admin)' })
  getCustomers() {
    return this.adminService.getCustomers();
  }

  @Patch('customers/:id/status')
  @ApiOperation({ summary: 'Activate or suspend a customer account (Admin)' })
  toggleCustomerStatus(@Param('id') id: string, @Body() dto: ToggleCustomerStatusDto) {
    return this.adminService.toggleCustomerStatus(id, dto.isActive);
  }
}

@Module({
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
