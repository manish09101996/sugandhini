import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.configService.get<number>('SMTP_PORT') || 587),
        secure: Number(this.configService.get<number>('SMTP_PORT')) === 465,
        auth: { user, pass },
      });
    }
  }

  async sendEmail(to: string, subject: string, html: string) {
    const from =
      this.configService.get<string>('SMTP_FROM') ||
      'Sugandhini Spices <care@sugandhinispices.com>';

    if (!this.transporter) {
      this.logger.log(`[Mail Dev Preview] To: ${to} | Subject: ${subject}`);
      return { delivered: false, preview: true };
    }

    try {
      const info = await this.transporter.sendMail({ from, to, subject, html });
      return { delivered: true, messageId: info.messageId };
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}`, error);
      return { delivered: false };
    }
  }

  async sendOrderConfirmation(
    to: string,
    customerName: string,
    orderNumber: string,
    totalAmount: number,
  ) {
    const html = `
      <div style="font-family: Georgia, serif; background: #FFF9E9; padding: 32px; color: #003B1F;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #D4A72C; padding: 32px;">
          <h1 style="margin: 0; color: #003B1F; font-size: 26px;">Sugandhini Spices</h1>
          <p style="margin: 4px 0 24px; color: #D4A72C; font-style: italic;">Pure Flavours, Naturally Yours.</p>
          <p>Namaste ${customerName},</p>
          <p>Thank you for your order <strong>#${orderNumber}</strong>.</p>
          <p>Order Total: <strong>₹${totalAmount.toFixed(2)}</strong></p>
          <p>Our spice artisans are carefully packing your order for freshness.</p>
          <hr style="border: none; border-top: 1px solid #E8DFC5; margin: 24px 0;" />
          <p style="font-size: 12px; color: #4E5D52;">Sugandhini Spices • Heritage Quality Indian Spices</p>
        </div>
      </div>
    `;
    return this.sendEmail(to, `Order Confirmed — #${orderNumber} | Sugandhini Spices`, html);
  }

  async sendOrderStatusUpdate(
    to: string,
    customerName: string,
    orderNumber: string,
    status: string,
    trackingNumber?: string | null,
  ) {
    const trackingLine = trackingNumber
      ? `<p>Tracking Number: <strong>${trackingNumber}</strong></p>`
      : '';
    const html = `
      <div style="font-family: Georgia, serif; background: #FFF9E9; padding: 32px; color: #003B1F;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #D4A72C; padding: 32px;">
          <h2 style="color: #003B1F;">Order Status Update</h2>
          <p>Namaste ${customerName},</p>
          <p>Your order <strong>#${orderNumber}</strong> is now: <strong>${status}</strong>.</p>
          ${trackingLine}
          <p>Thank you for choosing Sugandhini Spices.</p>
        </div>
      </div>
    `;
    return this.sendEmail(to, `Order #${orderNumber} is ${status} | Sugandhini Spices`, html);
  }
}
