import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as Minio from 'minio';

export type UploadedImage = {
  originalname: string;
  buffer: Buffer;
  size: number;
  mimetype: string;
};

const imageTypes = {
  'image/jpeg': {
    extension: 'jpg',
    signature: (buffer: Buffer) =>
      buffer.length > 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  'image/png': {
    extension: 'png',
    signature: (buffer: Buffer) =>
      buffer
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  'image/webp': {
    extension: 'webp',
    signature: (buffer: Buffer) =>
      buffer.length > 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP',
  },
  'image/gif': {
    extension: 'gif',
    signature: (buffer: Buffer) =>
      ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6)),
  },
} as const;

@Injectable()
export class MinioService {
  private readonly client: Minio.Client;
  private readonly bucket: string;
  private readonly publicUrl: string;
  private bucketInitialization?: Promise<void>;

  constructor() {
    const endPoint = process.env.MINIO_ENDPOINT || 'localhost';
    const port = Number.parseInt(process.env.MINIO_PORT || '9000', 10);
    const accessKey = process.env.MINIO_ACCESS_KEY;
    const secretKey = process.env.MINIO_SECRET_KEY;
    if (!accessKey || !secretKey) {
      throw new Error(
        'MINIO_ACCESS_KEY and MINIO_SECRET_KEY must be configured',
      );
    }

    this.bucket = process.env.MINIO_BUCKET || 'products';
    this.publicUrl = (
      process.env.MINIO_PUBLIC_URL || `http://${endPoint}:${port}`
    ).replace(/\/+$/, '');
    this.client = new Minio.Client({
      endPoint,
      port,
      useSSL: process.env.MINIO_SSL === 'true',
      accessKey,
      secretKey,
    });
  }

  async upload(file: UploadedImage): Promise<string> {
    const imageType = imageTypes[file.mimetype as keyof typeof imageTypes];
    if (!imageType || !imageType.signature(file.buffer)) {
      throw new BadRequestException(
        'Only valid JPEG, PNG, WebP, or GIF images are allowed',
      );
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      throw new BadRequestException(
        'Image files must be between 1 byte and 5 MB',
      );
    }

    await this.ensureBucket();
    const objectName = `${randomUUID()}.${imageType.extension}`;
    await this.client.putObject(
      this.bucket,
      objectName,
      file.buffer,
      file.size,
      { 'Content-Type': file.mimetype },
    );
    return `${this.publicUrl}/${this.bucket}/${objectName}`;
  }

  async deleteByUrl(url: string): Promise<void> {
    const prefix = `${this.publicUrl}/${this.bucket}/`;
    if (!url.startsWith(prefix)) return;
    const objectName = decodeURIComponent(url.slice(prefix.length));
    if (!objectName || objectName.includes('/') || objectName.includes('\\')) {
      throw new BadRequestException('Invalid managed image URL');
    }
    await this.client.removeObject(this.bucket, objectName);
  }

  private async ensureBucket(): Promise<void> {
    if (!this.bucketInitialization) {
      this.bucketInitialization = this.initializeBucket();
    }
    try {
      await this.bucketInitialization;
    } catch (error) {
      this.bucketInitialization = undefined;
      throw error;
    }
  }

  private async initializeBucket(): Promise<void> {
    if (!(await this.client.bucketExists(this.bucket))) {
      await this.client.makeBucket(this.bucket);
    }
    await this.client.setBucketPolicy(
      this.bucket,
      JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: '*',
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${this.bucket}/*`],
          },
        ],
      }),
    );
  }
}
