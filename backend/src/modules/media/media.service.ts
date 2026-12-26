import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Role } from '../../common/enums/role.enum';
import { ActiveUserData, PaginatedResult } from '../../common/interfaces';
import { createPaginatedResponse } from '../../common/utils/pagination.util';
import { PrismaService } from '../../database/prisma.service';
import {
  MediaCategory,
  Prisma,
  StorageProvider,
} from '../../generated/prisma/client';
import { MediaQueryDto } from './dto';
import { EXTENSIONS, MEDIA_RULES, detectMimeType } from './media-rules';
import { CloudinaryStorageService } from './storage/cloudinary-storage.service';
import { MinioStorageService } from './storage/minio-storage.service';

/** The parts of a multer file the service needs. */
export interface IncomingFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

type MediaAssetRow = Prisma.MediaAssetGetPayload<object>;

export interface MediaAssetResponse {
  id: string;
  category: MediaCategory;
  /**
   * What to send wherever the API asks for a file reference: the public
   * URL for listing images (ListingImage.fileRef), the asset id for
   * private files (Company.proofDocumentRef, signatures).
   */
  fileRef: string;
  /** Public URL, or a short-lived signed URL for private files. */
  url: string | null;
  urlExpiresAt: Date | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}

/** A stored file's row, with its id already chosen. */
export type ProofDocumentRow = Prisma.MediaAssetUncheckedCreateInput & {
  id: string;
};

export interface ValidatedFile {
  file: IncomingFile;
  mimeType: string;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryStorageService,
    private readonly minio: MinioStorageService,
  ) {}

  async upload(
    user: ActiveUserData,
    file: IncomingFile | undefined,
    category: MediaCategory,
  ): Promise<MediaAssetResponse> {
    if (!file) {
      throw new BadRequestException('A file is required (form field "file")');
    }
    const [validated] = this.validate(user, [file], category);
    const [asset] = await this.storeAll(user.id, [validated], category);
    return this.toResponse(asset, true);
  }

  /** Bulk listing photos. Every file is checked before any is stored. */
  async uploadMany(
    user: ActiveUserData,
    files: IncomingFile[] | undefined,
  ): Promise<MediaAssetResponse[]> {
    if (!files?.length) {
      throw new BadRequestException(
        'At least one file is required (form field "files")',
      );
    }
    const category = MediaCategory.LISTING_IMAGE;
    const validated = this.validate(user, files, category);
    const assets = await this.storeAll(user.id, validated, category);
    return Promise.all(assets.map((asset) => this.toResponse(asset, true)));
  }

  /** Owner or admin only; anyone else gets 404 so IDs can't be probed. */
  async findOne(id: string, user: ActiveUserData): Promise<MediaAssetResponse> {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset || (asset.ownerId !== user.id && user.role !== Role.ADMIN)) {
      throw new NotFoundException('File not found');
    }
    return this.toResponse(asset, true);
  }

  /** Admin view of every asset. Private files list without a signed URL. */
  async findAll(
    query: MediaQueryDto,
  ): Promise<PaginatedResult<MediaAssetResponse & { owner: unknown }>> {
    const { page = 1, limit = 10, category, ownerId } = query;
    const where: Prisma.MediaAssetWhereInput = {
      ...(category && { category }),
      ...(ownerId && { ownerId }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.mediaAsset.findMany({
        where,
        include: {
          owner: {
            select: { id: true, fullName: true, email: true, role: true },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.mediaAsset.count({ where }),
    ]);

    const responses = await Promise.all(
      items.map(async ({ owner, ...asset }) => ({
        ...(await this.toResponse(asset, false)),
        owner,
      })),
    );
    return createPaginatedResponse(responses, total, page, limit);
  }

  /**
   * For other modules: the asset must exist, belong to the user and be of
   * the expected category (e.g. a company's own PROOF_DOC).
   */
  async getOwnedAsset(
    id: string,
    ownerId: string,
    category: MediaCategory,
  ): Promise<MediaAssetRow> {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, ownerId, category },
    });
    if (!asset) {
      throw new BadRequestException(
        `No ${category} upload with this id belongs to you`,
      );
    }
    return asset;
  }

  /** Company sign-up: checks the proof document before anything is saved. */
  checkProofDocument(file: IncomingFile | undefined): ValidatedFile {
    if (!file) {
      throw new BadRequestException('proofDocument is required');
    }
    return this.checkFile(file, MediaCategory.PROOF_DOC);
  }

  /**
   * Stores the proof document of an account that is about to be created and
   * returns the row to insert together with that account.
   */
  async storeProofDocument(
    ownerId: string,
    { file, mimeType }: ValidatedFile,
  ): Promise<ProofDocumentRow> {
    const category = MediaCategory.PROOF_DOC;
    const provider = MEDIA_RULES[category].provider;
    try {
      const { key, publicUrl } = await this.put(
        provider,
        ownerId,
        category,
        file,
        mimeType,
      );
      return {
        id: randomUUID(),
        ownerId,
        category,
        provider,
        storageKey: key,
        publicUrl,
        originalName: cleanFileName(file.originalname),
        mimeType,
        sizeBytes: file.size,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(`Upload failed: ${(error as Error).message}`);
      throw new BadGatewayException('File storage failed, please try again');
    }
  }

  /** Removes a stored proof document whose account could not be created. */
  async discardProofDocument(row: ProofDocumentRow): Promise<void> {
    await this.removeStored(row.provider, [row.storageKey]);
  }

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------

  private validate(
    user: ActiveUserData,
    files: IncomingFile[],
    category: MediaCategory,
  ): ValidatedFile[] {
    const rule = MEDIA_RULES[category];

    if (!rule.roles.includes(user.role)) {
      throw new ForbiddenException(`Your role cannot upload ${category} files`);
    }

    return files.map((file) => this.checkFile(file, category));
  }

  private checkFile(file: IncomingFile, category: MediaCategory) {
    const rule = MEDIA_RULES[category];
    if (file.size > rule.maxBytes) {
      throw new PayloadTooLargeException(
        `${file.originalname} is larger than ${rule.maxBytes / (1024 * 1024)} MB`,
      );
    }
    const mimeType = detectMimeType(file.buffer);
    if (!mimeType || !rule.mimeTypes.includes(mimeType)) {
      throw new BadRequestException(
        `${file.originalname} is not an allowed file type for ${category} (allowed: ${rule.mimeTypes.join(', ')})`,
      );
    }
    return { file, mimeType };
  }

  /**
   * Uploads to storage, then records the rows. If anything fails, files
   * already stored are removed so storage and the DB stay in sync.
   */
  private async storeAll(
    ownerId: string,
    files: ValidatedFile[],
    category: MediaCategory,
  ): Promise<MediaAssetRow[]> {
    const provider = MEDIA_RULES[category].provider;
    const stored: { key: string; publicUrl: string | null }[] = [];

    try {
      for (const { file, mimeType } of files) {
        stored.push(
          await this.put(provider, ownerId, category, file, mimeType),
        );
      }

      return await this.prisma.$transaction(
        files.map(({ file, mimeType }, i) =>
          this.prisma.mediaAsset.create({
            data: {
              ownerId,
              category,
              provider,
              storageKey: stored[i].key,
              publicUrl: stored[i].publicUrl,
              originalName: cleanFileName(file.originalname),
              mimeType,
              sizeBytes: file.size,
            },
          }),
        ),
      );
    } catch (error) {
      await this.removeStored(
        provider,
        stored.map(({ key }) => key),
      );
      if (error instanceof HttpException) throw error;
      this.logger.error(`Upload failed: ${(error as Error).message}`);
      throw new BadGatewayException('File storage failed, please try again');
    }
  }

  private async put(
    provider: StorageProvider,
    ownerId: string,
    category: MediaCategory,
    file: IncomingFile,
    mimeType: string,
  ): Promise<{ key: string; publicUrl: string | null }> {
    if (provider === StorageProvider.CLOUDINARY) {
      const { key, url } = await this.cloudinary.upload(
        file.buffer,
        'listings',
      );
      return { key, publicUrl: url };
    }

    // Random key: nothing about the owner's file name leaks into the URL
    const key = `${category.toLowerCase()}/${ownerId}/${randomUUID()}.${EXTENSIONS[mimeType]}`;
    await this.minio.put(key, file.buffer, mimeType);
    return { key, publicUrl: null };
  }

  /** Best effort: a failed clean-up is logged, never thrown. */
  private async removeStored(
    provider: StorageProvider,
    keys: string[],
  ): Promise<void> {
    await Promise.all(
      keys.map((key) =>
        this.removeFromStorage(provider, key).catch((error) =>
          this.logger.error(
            `Could not clean up ${provider} file ${key}: ${(error as Error).message}`,
          ),
        ),
      ),
    );
  }

  private removeFromStorage(provider: StorageProvider, key: string) {
    return provider === StorageProvider.CLOUDINARY
      ? this.cloudinary.remove(key)
      : this.minio.remove(key);
  }

  private async toResponse(
    asset: MediaAssetRow,
    withSignedUrl: boolean,
  ): Promise<MediaAssetResponse> {
    const isPublic = asset.publicUrl !== null;
    let url = asset.publicUrl;
    let urlExpiresAt: Date | null = null;

    if (!isPublic && withSignedUrl) {
      url = await this.minio.signedUrl(asset.storageKey);
      urlExpiresAt = new Date(
        Date.now() + this.minio.signedUrlTtlSeconds * 1000,
      );
    }

    return {
      id: asset.id,
      category: asset.category,
      fileRef: asset.publicUrl ?? asset.id,
      url,
      urlExpiresAt,
      originalName: asset.originalName,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      createdAt: asset.createdAt,
    };
  }
}

/** Drops any path and control characters; keeps names a sane length. */
function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'file';
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return (cleaned || 'file').slice(0, 255);
}
