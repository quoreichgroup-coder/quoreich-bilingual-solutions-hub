import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  Logger,
  Header,
  Query,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { MinioService, UploadedImage } from '../minio/minio.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiBody,
  ApiConsumes,
  ApiExcludeEndpoint,
} from '@nestjs/swagger';

const imageUploadOptions = {
  limits: { files: 5, fileSize: 5 * 1024 * 1024 },
  fileFilter: (
    _request: unknown,
    file: { mimetype: string },
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
        file.mimetype,
      )
    ) {
      callback(new BadRequestException('Unsupported image type'), false);
      return;
    }
    callback(null, true);
  },
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] || character,
  );

@ApiTags('products')
@ApiCookieAuth('session')
@Controller('products')
export class ProductsController {
  private readonly logger = new Logger(ProductsController.name);

  constructor(
    private readonly productService: ProductsService,
    private readonly minioService: MinioService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  @ApiResponse({ status: 200, description: 'List of products returned' })
  async findAll() {
    return this.productService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product by id' })
  @ApiResponse({ status: 200, description: 'Product details' })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.productService.findOne(id);
  }

  @Get(':id/share')
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('X-Robots-Tag', 'index, follow')
  @ApiExcludeEndpoint()
  async share(
    @Param('id', ParseIdPipe) id: number,
    @Query('lang') requestedLanguage?: string,
  ) {
    const product = await this.productService.findOne(id);
    const language = requestedLanguage === 'fr' ? 'fr' : 'en';
    const title = `${product.name} | Quoreich`;
    const description =
      product.description?.trim() ||
      (language === 'fr'
        ? `${product.name} — sélectionné avec soin par Quoreich.`
        : `${product.name} — thoughtfully selected by Quoreich.`);
    const frontendUrl = new URL(
      '/',
      process.env.MARKETPLACE_FRONTEND_URL || 'http://localhost:5174',
    );
    frontendUrl.searchParams.set('product', String(product.id));
    const shareUrl = new URL(
      `/api/v1/products/${product.id}/share`,
      process.env.MARKETPLACE_FRONTEND_URL || 'http://localhost:5174',
    );
    if (language === 'fr') shareUrl.searchParams.set('lang', language);
    const imageUrl = product.images[0]?.url;
    const imageTag = imageUrl
      ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" /><meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`
      : '';
    const pageTitle = escapeHtml(title);
    const safeDescription = escapeHtml(description);
    const safeFrontendUrl = escapeHtml(frontendUrl.toString());
    const safeShareUrl = escapeHtml(shareUrl.toString());
    const safeLanguage = language === 'fr' ? 'fr_FR' : 'en_US';
    const redirectLabel =
      language === 'fr'
        ? 'Voir le produit sur Quoreich'
        : 'View this product on Quoreich';

    return `<!doctype html>
<html lang="${language}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="index, follow" />
    <meta property="og:type" content="product" />
    <meta property="og:locale" content="${safeLanguage}" />
    <meta property="og:title" content="${pageTitle}" />
    <meta property="og:description" content="${safeDescription}" />
    <meta property="og:url" content="${safeShareUrl}" />
    <meta name="twitter:card" content="${imageUrl ? 'summary_large_image' : 'summary'}" />
    <meta name="twitter:title" content="${pageTitle}" />
    <meta name="twitter:description" content="${safeDescription}" />
    ${imageTag}
    <link rel="canonical" href="${safeFrontendUrl}" />
    <meta http-equiv="refresh" content="0;url=${safeFrontendUrl}" />
    <title>${pageTitle}</title>
  </head>
  <body>
    <p><a href="${safeFrontendUrl}">${escapeHtml(redirectLabel)}</a></p>
  </body>
</html>`;
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FilesInterceptor('files', 5, imageUploadOptions))
  @ApiOperation({ summary: 'Create a new product' })
  @ApiResponse({ status: 201, description: 'Product created' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        price: { type: 'number', description: 'US dollars' },
        priceXof: { type: 'integer', description: 'CFA francs' },
        stock: { type: 'integer' },
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
      required: ['name', 'price', 'priceXof', 'stock'],
    },
  })
  async create(
    @Body() dto: CreateProductDto,
    @UploadedFiles() files: UploadedImage[] = [],
  ) {
    const urls = await this.uploadFiles(files);
    try {
      return await this.productService.create(dto, urls);
    } catch (error) {
      await this.cleanupUploadedFiles(urls, error);
      throw error;
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FilesInterceptor('files', 5, imageUploadOptions))
  @ApiOperation({ summary: 'Update a product' })
  @ApiResponse({ status: 200, description: 'Product updated' })
  @ApiConsumes('multipart/form-data')
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateProductDto,
    @UploadedFiles() files: UploadedImage[] = [],
  ) {
    const product = await this.productService.findOne(id);
    if (product.images.length + files.length > 5) {
      throw new BadRequestException('A product can have at most 5 images');
    }
    const urls = await this.uploadFiles(files);
    try {
      return await this.productService.update(id, dto, urls);
    } catch (error) {
      await this.cleanupUploadedFiles(urls, error);
      throw error;
    }
  }

  @Delete(':id/images/:imageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async removeImage(
    @Param('id', ParseIdPipe) productId: number,
    @Param('imageId', ParseIdPipe) imageId: number,
  ) {
    const image = await this.productService.findImage(productId, imageId);
    const removed = await this.productService.removeImage(productId, imageId);
    await this.deleteProductImages([image.url]);
    return removed;
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Delete a product' })
  @ApiResponse({ status: 200, description: 'Product deleted' })
  async remove(@Param('id', ParseIdPipe) id: number) {
    const product = await this.productService.findOne(id);
    const removed = await this.productService.remove(id);
    await this.deleteProductImages(product.images.map((image) => image.url));
    return removed;
  }

  private async uploadFiles(files: UploadedImage[]): Promise<string[]> {
    const urls: string[] = [];
    try {
      for (const file of files) {
        urls.push(await this.minioService.upload(file));
      }
      return urls;
    } catch (error) {
      await this.cleanupUploadedFiles(urls, error);
      throw error;
    }
  }

  private async cleanupUploadedFiles(
    urls: string[],
    cause: unknown,
  ): Promise<void> {
    const results = await Promise.allSettled(
      urls.map((url) => this.minioService.deleteByUrl(url)),
    );
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length) {
      this.logger.error(
        `Failed to clean up ${failures.length} uploaded image(s) after an operation failed`,
        cause instanceof Error ? cause.stack : undefined,
      );
    }
  }

  private async deleteProductImages(urls: string[]): Promise<void> {
    const results = await Promise.allSettled(
      urls.map((url) => this.minioService.deleteByUrl(url)),
    );
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length) {
      this.logger.error(
        `Failed to delete ${failures.length} product image(s) from MinIO (orphaned object cleanup needed)`,
      );
    }
  }
}
