import {
  BadRequestException,
  Controller,
  Injectable,
  Module,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'fs';
import { memoryStorage } from 'multer';
import * as path from 'path';
import { Roles } from '../common/decorators/roles.decorator';

@Injectable()
export class UploadService {
  private cloudinaryEnabled = false;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      this.cloudinaryEnabled = true;
    }
  }

  async uploadImage(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, WEBP, and AVIF images are allowed');
    }

    if (this.cloudinaryEnabled) {
      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: 'sugandhini-spices', resource_type: 'image' },
            (error, res) => {
              if (error || !res) return reject(error || new Error('Upload failed'));
              resolve({ secure_url: res.secure_url, public_id: res.public_id });
            },
          );
          stream.end(file.buffer);
        },
      );
      return { url: result.secure_url, publicId: result.public_id, provider: 'cloudinary' };
    }

    // Local disk storage fallback when Cloudinary env vars are not yet configured
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const ext = path.extname(file.originalname) || '.jpg';
    const fileName = `sugandhini-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    const fullPath = path.join(uploadsDir, fileName);
    fs.writeFileSync(fullPath, file.buffer);

    return {
      url: `/uploads/${fileName}`,
      publicId: fileName,
      provider: 'local',
    };
  }
}

@ApiTags('Media Upload')
@ApiBearerAuth()
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Roles(UserRole.ADMIN)
  @Post('image')
  @ApiOperation({ summary: 'Upload product or banner image to Cloudinary (Admin)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadImage(file);
  }
}

@Module({
  controllers: [UploadController],
  providers: [UploadService],
  exports: [UploadService],
})
export class UploadModule {}
