import { InternalServerErrorException } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { ContractType } from '../../generated/prisma/enums';
import { ContractPdfService } from './contract-pdf.service';

describe('ContractPdfService', () => {
  let tmpDir: string;
  let originalStorageDir: string | undefined;
  let service: ContractPdfService;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hb-pdf-test-'));
    originalStorageDir = process.env.STORAGE_DIR;
    process.env.STORAGE_DIR = tmpDir;
    service = new ContractPdfService();
  });

  afterEach(async () => {
    if (originalStorageDir === undefined) {
      delete process.env.STORAGE_DIR;
    } else {
      process.env.STORAGE_DIR = originalStorageDir;
    }
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('generates a PDF, stores it on disk, and verifies SHA-256 integrity', async () => {
    const result = await service.generateAndStore({
      id: 'ctr-123',
      type: ContractType.PURCHASE,
      agreedPrice: 6500000,
      currency: 'ETB',
      terms: 'Full payment on title deed transfer.',
      signedAt: new Date('2026-12-08T10:00:00Z'),
      listing: {
        title: 'Bole Luxury Villa',
        propertyType: 'VILLA',
        city: 'Addis Ababa',
        subCity: 'Bole',
        areaOrAddress: 'Bole Rwanda',
        sizeM2: 300,
      },
      buyer: {
        fullName: 'Abebe Bikila',
        email: 'abebe@test.et',
        phone: '+251911223344',
      },
      agent: {
        fullName: 'Sara Tadesse',
        email: 'sara@agency.et',
        phone: '+251922334455',
      },
      company: {
        legalName: 'Addis Prime PLC',
        registrationNumber: 'TIN-12345',
        address: 'Bole, Addis Ababa',
      },
      signatures: [
        {
          signerId: 'buyer-1',
          signerName: 'Abebe Bikila',
          signerRole: 'BUYER',
          signatureImageRef: 'uploads/signatures/buyer.png',
          signedAt: new Date('2026-12-08T09:50:00Z'),
        },
        {
          signerId: 'agent-user-1',
          signerName: 'Sara Tadesse',
          signerRole: 'AGENT',
          signatureImageRef: 'uploads/signatures/agent.png',
          signedAt: new Date('2026-12-08T10:00:00Z'),
        },
      ],
    });

    expect(result.pdfRef).toBe('contracts/ctr-123.pdf');
    expect(result.pdfHash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.buffer.subarray(0, 4).toString('utf8')).toBe('%PDF');

    const verified = await service.readAndVerify(result.pdfRef, result.pdfHash);
    expect(verified.equals(result.buffer)).toBe(true);

    // Tamper file on disk and ensure SHA-256 verification fails
    await fs.writeFile(path.join(tmpDir, result.pdfRef), 'tampered');
    await expect(
      service.readAndVerify(result.pdfRef, result.pdfHash),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
