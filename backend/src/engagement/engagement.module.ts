import { Body, Controller, Get, Injectable, Module, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { ContactStatus, UserRole } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { Public, Roles } from '../common/decorators/roles.decorator';
import { sanitizeText } from '../common/utils/sanitize.util';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';

export class ContactSubmissionDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  subject: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  message: string;
}

export class NewsletterSubscribeDto {
  @ApiProperty()
  @IsEmail()
  email: string;
}

export class UpdateContactStatusDto {
  @ApiProperty({ enum: ContactStatus })
  @IsEnum(ContactStatus)
  status: ContactStatus;
}

@Injectable()
export class EngagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async submitContact(dto: ContactSubmissionDto) {
    const record = await this.prisma.contactMessage.create({
      data: {
        name: sanitizeText(dto.name),
        email: dto.email.toLowerCase().trim(),
        phone: dto.phone ? sanitizeText(dto.phone) : null,
        subject: sanitizeText(dto.subject),
        message: sanitizeText(dto.message),
      },
    });

    await this.mailService.sendEmail(
      record.email,
      `We received your message: ${record.subject} | Sugandhini Spices`,
      `<p>Namaste ${record.name},</p><p>Thank you for reaching out to Sugandhini Spices. Our concierge team will respond within 24 business hours.</p>`,
    );

    return { message: 'Thank you for contacting us. We will reply shortly.', id: record.id };
  }

  async listContacts() {
    return this.prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateContactStatus(id: string, status: ContactStatus) {
    return this.prisma.contactMessage.update({ where: { id }, data: { status } });
  }

  async subscribeNewsletter(emailInput: string) {
    const email = emailInput.toLowerCase().trim();
    await this.prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email, isActive: true },
      update: { isActive: true },
    });
    return { message: 'Welcome to the Sugandhini Spice Circle!' };
  }

  async listSubscribers() {
    return this.prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } });
  }
}

@ApiTags('Contact & Newsletter')
@Controller()
export class EngagementController {
  constructor(private readonly engagementService: EngagementService) {}

  @Public()
  @Post('contact')
  @ApiOperation({ summary: 'Submit a Contact Us inquiry' })
  submitContact(@Body() dto: ContactSubmissionDto) {
    return this.engagementService.submitContact(dto);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('contact/admin')
  @ApiOperation({ summary: 'List Contact Us inquiries (Admin)' })
  listContacts() {
    return this.engagementService.listContacts();
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch('contact/admin/:id')
  @ApiOperation({ summary: 'Update inquiry status (Admin)' })
  updateContactStatus(@Param('id') id: string, @Body() dto: UpdateContactStatusDto) {
    return this.engagementService.updateContactStatus(id, dto.status);
  }

  @Public()
  @Post('newsletter/subscribe')
  @ApiOperation({ summary: 'Subscribe to Sugandhini newsletter' })
  subscribe(@Body() dto: NewsletterSubscribeDto) {
    return this.engagementService.subscribeNewsletter(dto.email);
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Get('newsletter/admin')
  @ApiOperation({ summary: 'List newsletter subscribers (Admin)' })
  listSubscribers() {
    return this.engagementService.listSubscribers();
  }
}

@Module({
  controllers: [EngagementController],
  providers: [EngagementService],
})
export class EngagementModule {}
