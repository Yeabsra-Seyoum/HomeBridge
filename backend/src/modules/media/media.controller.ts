/// <reference types="multer" />
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData } from '../../common/interfaces';
import { MediaCategory } from '../../generated/prisma/enums';
import { MediaQueryDto, UploadMediaDto } from './dto';
import { MAX_BULK_FILES, MAX_UPLOAD_BYTES, MEDIA_RULES } from './media-rules';
import { MediaService } from './media.service';

// JwtAuthGuard and RolesGuard are registered globally in AppModule.
@ApiTags('Media')
@ApiBearerAuth('JWT-auth')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'category'],
      properties: {
        file: { type: 'string', format: 'binary' },
        category: { type: 'string', enum: Object.values(MediaCategory) },
      },
    },
  })
  @ApiOperation({
    summary: 'Upload a single file',
    description:
      'LISTING_IMAGE (agent/company, JPEG/PNG/WebP ≤ 5 MB, public CDN URL), ' +
      'PROOF_DOC (company, PDF/JPEG/PNG ≤ 10 MB, private), ' +
      'SIGNATURE (buyer/agent, PNG/JPEG ≤ 2 MB, private). ' +
      'Send the returned fileRef wherever the API asks for a file reference.',
  })
  upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadMediaDto,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.mediaService.upload(user, file, dto.category);
  }

  @Post('upload-multiple')
  @Roles(Role.AGENT, Role.COMPANY)
  @UseInterceptors(
    FilesInterceptor('files', MAX_BULK_FILES, {
      limits: {
        fileSize: MEDIA_RULES[MediaCategory.LISTING_IMAGE].maxBytes,
        // Gives "Too many files" instead of multer's "Unexpected field"
        files: MAX_BULK_FILES,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['files'],
      properties: {
        files: {
          type: 'array',
          maxItems: MAX_BULK_FILES,
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiOperation({
    summary: `Bulk upload listing photos (max ${MAX_BULK_FILES})`,
    description:
      'All files are checked before any is stored; if one fails, none are kept.',
  })
  uploadMany(
    @UploadedFiles() files: Express.Multer.File[] | undefined,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.mediaService.uploadMany(user, files);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'List every uploaded file (admin)',
    description:
      'Private files are listed without a URL; open one with GET /media/:id.',
  })
  findAll(@Query() query: MediaQueryDto) {
    return this.mediaService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a file and its URL',
    description:
      'Owner or admin only. Private files get a signed URL that expires (urlExpiresAt).',
  })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: ActiveUserData,
  ) {
    return this.mediaService.findOne(id, user);
  }
}
