import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { PrismaService } from '../../database/prisma.service';
import { MAX_UPLOAD_BYTES, detectMimeType } from './media-rules';
import { IncomingFile, MediaService } from './media.service';
import { CloudinaryStorageService } from './storage/cloudinary-storage.service';
import { MinioStorageService } from './storage/minio-storage.service';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]);
const PDF = Buffer.from('%PDF-1.7\n');
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBPVP8 '),
]);

const file = (buffer: Buffer, name = 'photo.png', size = buffer.length) =>
  ({ originalname: name, buffer, size }) as IncomingFile;

const user = (role: Role, id = `${role.toLowerCase()}-user`) => ({
  id,
  email: `${id}@test.et`,
  role,
});

describe('detectMimeType', () => {
  it('recognises files by their bytes, not their name', () => {
    expect(detectMimeType(PNG)).toBe('image/png');
    expect(detectMimeType(JPEG)).toBe('image/jpeg');
    expect(detectMimeType(WEBP)).toBe('image/webp');
    expect(detectMimeType(PDF)).toBe('application/pdf');
    expect(detectMimeType(Buffer.from('MZ\x90\x00'))).toBeNull();
    expect(detectMimeType(Buffer.from('<svg/>'))).toBeNull();
    expect(detectMimeType(Buffer.alloc(0))).toBeNull();
  });

  it('caps multer at the largest category limit (10 MB)', () => {
    expect(MAX_UPLOAD_BYTES).toBe(10 * 1024 * 1024);
  });
});

describe('MediaService', () => {
  let service: MediaService;
  let created: Record<string, unknown>[];

  const mockPrisma = {
    mediaAsset: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const cloudinary = { upload: jest.fn(), remove: jest.fn() };
  const minio = {
    put: jest.fn(),
    remove: jest.fn(),
    signedUrl: jest.fn(),
    signedUrlTtlSeconds: 600,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    created = [];
    service = new MediaService(
      mockPrisma as unknown as PrismaService,
      cloudinary as unknown as CloudinaryStorageService,
      minio as unknown as MinioStorageService,
    );
    mockPrisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    mockPrisma.mediaAsset.create.mockImplementation(({ data }) => {
      const row = {
        id: `asset-${created.length + 1}`,
        createdAt: new Date(),
        ...data,
      };
      created.push(row);
      return Promise.resolve(row);
    });
    cloudinary.upload.mockImplementation(() =>
      Promise.resolve({
        key: 'homebridge/listings/abc',
        url: 'https://res.cloudinary.com/demo/abc.png',
      }),
    );
    minio.put.mockResolvedValue(undefined);
    minio.remove.mockResolvedValue(undefined);
    cloudinary.remove.mockResolvedValue(undefined);
    minio.signedUrl.mockResolvedValue('https://minio.local/signed');
  });

  describe('upload', () => {
    it('sends listing images to Cloudinary and returns the public URL as fileRef', async () => {
      const result = await service.upload(
        user(Role.AGENT),
        file(PNG),
        'LISTING_IMAGE',
      );

      expect(cloudinary.upload).toHaveBeenCalledWith(PNG, 'listings');
      expect(minio.put).not.toHaveBeenCalled();
      expect(created[0]).toMatchObject({
        ownerId: 'agent-user',
        category: 'LISTING_IMAGE',
        provider: 'CLOUDINARY',
        storageKey: 'homebridge/listings/abc',
        publicUrl: 'https://res.cloudinary.com/demo/abc.png',
        mimeType: 'image/png',
      });
      expect(result.fileRef).toBe('https://res.cloudinary.com/demo/abc.png');
      expect(result.url).toBe(result.fileRef);
      expect(result.urlExpiresAt).toBeNull();
    });

    it('keeps proof documents private in MinIO and returns a signed URL', async () => {
      const result = await service.upload(
        user(Role.COMPANY),
        file(PDF, 'license.pdf'),
        'PROOF_DOC',
      );

      const [key, buffer, mime] = minio.put.mock.calls[0];
      expect(key).toMatch(/^proof_doc\/company-user\/[0-9a-f-]{36}\.pdf$/);
      expect(buffer).toBe(PDF);
      expect(mime).toBe('application/pdf');
      expect(created[0]).toMatchObject({
        provider: 'MINIO',
        publicUrl: null,
        originalName: 'license.pdf',
      });
      // Private files are referenced by asset id, never by URL
      expect(result.fileRef).toBe('asset-1');
      expect(result.url).toBe('https://minio.local/signed');
      expect(result.urlExpiresAt).toBeInstanceOf(Date);
    });

    it.each([
      [Role.BUYER, 'LISTING_IMAGE'],
      [Role.AGENT, 'PROOF_DOC'],
      [Role.COMPANY, 'SIGNATURE'],
      [Role.ADMIN, 'LISTING_IMAGE'],
    ] as const)('forbids %s from uploading %s', async (role, category) => {
      await expect(
        service.upload(user(role), file(PNG), category),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(cloudinary.upload).not.toHaveBeenCalled();
      expect(minio.put).not.toHaveBeenCalled();
    });

    it('rejects a file whose bytes do not match an allowed type', async () => {
      // An executable renamed to .png
      await expect(
        service.upload(
          user(Role.AGENT),
          file(Buffer.from('MZ\x90\x00'), 'evil.png'),
          'LISTING_IMAGE',
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      // A PDF is fine as a proof doc but not as a signature
      await expect(
        service.upload(user(Role.BUYER), file(PDF), 'SIGNATURE'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('applies the per-category size limit', async () => {
      await expect(
        service.upload(
          user(Role.BUYER),
          file(PNG, 'sig.png', 3 * 1024 * 1024),
          'SIGNATURE',
        ),
      ).rejects.toBeInstanceOf(PayloadTooLargeException);
    });

    it('requires a file', async () => {
      await expect(
        service.upload(user(Role.AGENT), undefined, 'LISTING_IMAGE'),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('removes the stored file when saving the record fails', async () => {
      mockPrisma.$transaction.mockRejectedValue(new Error('db down'));

      await expect(
        service.upload(user(Role.AGENT), file(PNG), 'LISTING_IMAGE'),
      ).rejects.toBeInstanceOf(BadGatewayException);
      expect(cloudinary.remove).toHaveBeenCalledWith('homebridge/listings/abc');
    });

    it('cleans the file name', async () => {
      await service.upload(
        user(Role.AGENT),
        file(PNG, '../../etc/pass\u0000wd.png'),
        'LISTING_IMAGE',
      );
      expect(created[0].originalName).toBe('passwd.png');
    });
  });

  describe('uploadMany', () => {
    it('checks every file before storing any', async () => {
      await expect(
        service.uploadMany(user(Role.AGENT), [file(PNG), file(PDF, 'x.pdf')]),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(cloudinary.upload).not.toHaveBeenCalled();
    });

    it('uploads all images and returns them in order', async () => {
      const result = await service.uploadMany(user(Role.COMPANY), [
        file(PNG),
        file(JPEG, 'b.jpg'),
        file(WEBP, 'c.webp'),
      ]);
      expect(result.map((r) => r.mimeType)).toEqual([
        'image/png',
        'image/jpeg',
        'image/webp',
      ]);
      expect(created).toHaveLength(3);
    });

    it('removes earlier uploads when a later one fails', async () => {
      cloudinary.upload
        .mockResolvedValueOnce({ key: 'k1', url: 'u1' })
        .mockRejectedValueOnce(new Error('cloudinary timeout'));

      await expect(
        service.uploadMany(user(Role.AGENT), [file(PNG), file(PNG)]),
      ).rejects.toBeInstanceOf(BadGatewayException);
      expect(cloudinary.remove).toHaveBeenCalledWith('k1');
      expect(mockPrisma.mediaAsset.create).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    const asset = {
      id: 'asset-1',
      ownerId: 'company-user',
      category: 'PROOF_DOC',
      provider: 'MINIO',
      storageKey: 'proof_doc/company-user/x.pdf',
      publicUrl: null,
      originalName: 'license.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 10,
      createdAt: new Date(),
    };

    it('lets the owner and admins open a private file', async () => {
      mockPrisma.mediaAsset.findUnique.mockResolvedValue(asset);

      await expect(
        service.findOne('asset-1', user(Role.COMPANY)),
      ).resolves.toMatchObject({ url: 'https://minio.local/signed' });
      await expect(
        service.findOne('asset-1', user(Role.ADMIN)),
      ).resolves.toBeDefined();
      expect(minio.signedUrl).toHaveBeenCalledWith(asset.storageKey);
    });

    it('404s for anyone else', async () => {
      mockPrisma.mediaAsset.findUnique.mockResolvedValue(asset);
      await expect(
        service.findOne('asset-1', user(Role.BUYER)),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(minio.signedUrl).not.toHaveBeenCalled();
    });
  });

  it('getOwnedAsset requires the owner and the category', async () => {
    mockPrisma.mediaAsset.findFirst.mockResolvedValue(null);
    await expect(
      service.getOwnedAsset('asset-1', 'someone', 'PROOF_DOC'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(mockPrisma.mediaAsset.findFirst).toHaveBeenCalledWith({
      where: { id: 'asset-1', ownerId: 'someone', category: 'PROOF_DOC' },
    });
  });

  it('findAll lists private files without signing a URL', async () => {
    mockPrisma.mediaAsset.findMany.mockResolvedValue([
      {
        id: 'a',
        ownerId: 'u',
        category: 'SIGNATURE',
        provider: 'MINIO',
        storageKey: 'k',
        publicUrl: null,
        originalName: 's.png',
        mimeType: 'image/png',
        sizeBytes: 1,
        createdAt: new Date(),
        owner: { id: 'u', fullName: 'U', email: 'u@test.et', role: 'BUYER' },
      },
    ]);
    mockPrisma.mediaAsset.count.mockResolvedValue(1);

    const result = await service.findAll({ category: 'SIGNATURE' });

    expect(result.items[0]).toMatchObject({ url: null, owner: { id: 'u' } });
    expect(minio.signedUrl).not.toHaveBeenCalled();
    expect(mockPrisma.mediaAsset.findMany.mock.calls[0][0].where).toEqual({
      category: 'SIGNATURE',
    });
  });
});
