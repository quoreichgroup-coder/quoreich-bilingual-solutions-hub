import { Injectable, OnModuleDestroy } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailerService implements OnModuleDestroy {
  private transporter: nodemailer.Transporter | null = null;
  private transporterKey: string | null = null;

  onModuleDestroy(): void {
    this.transporter?.close();
    this.transporter = null;
    this.transporterKey = null;
  }

  private getTransporter(config: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
  }): nodemailer.Transporter {
    const key = `${config.host}:${config.port}:${config.secure}:${config.user}`;
    if (this.transporter && this.transporterKey === key) {
      return this.transporter;
    }
    this.transporter?.close();
    this.transporter = nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
    });
    this.transporterKey = key;
    return this.transporter;
  }

  async send(message: {
    /** Defaults to the company mailbox. */
    to?: string;
    replyTo?: string;
    subject: string;
    text: string;
  }): Promise<void> {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS;
    const from = process.env.CONTACT_EMAIL_FROM?.trim();
    const company = process.env.CONTACT_EMAIL_TO?.trim();
    const portValue = process.env.SMTP_PORT || '587';
    const port = Number(portValue);

    if (!host || !user || !pass || !from || !company) {
      throw new Error('Email delivery is not configured.');
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('SMTP_PORT must be an integer between 1 and 65535.');
    }

    const transporter = this.getTransporter({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true',
      user,
      pass,
    });

    await transporter.sendMail({
      ...message,
      from: { name: 'QUOREICH GROUP', address: from },
      to: message.to ?? company,
      replyTo: message.replyTo ?? company,
    });
  }
}
