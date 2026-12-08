import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import PDFDocument from 'pdfkit';
import { ContractType } from '../../generated/prisma/enums';

export interface ContractPdfParty {
  fullName: string;
  email: string;
  phone: string | null;
}

export interface ContractPdfInput {
  id: string;
  type: ContractType;
  agreedPrice: number;
  currency: string;
  terms: string;
  signedAt: Date;
  listing: {
    title: string;
    propertyType: string;
    city: string;
    subCity: string;
    areaOrAddress: string;
    sizeM2: number;
  };
  buyer: ContractPdfParty;
  agent: ContractPdfParty;
  company: {
    legalName: string;
    registrationNumber: string;
    address: string;
  } | null;
  signatures: Array<{
    signerId: string;
    signerName: string;
    signerRole: string;
    signatureImageRef: string;
    signedAt: Date;
  }>;
}

@Injectable()
export class ContractPdfService {
  private readonly storageRoot = path.resolve(
    process.env.STORAGE_DIR || path.join(process.cwd(), 'storage'),
  );

  async generateAndStore(
    input: ContractPdfInput,
  ): Promise<{ pdfRef: string; pdfHash: string; buffer: Buffer }> {
    const buffer = await this.renderPdfBuffer(input);
    const pdfHash = this.computeSha256(buffer);
    const pdfRef = `contracts/${input.id}.pdf`;
    const filePath = this.resolveStoragePath(pdfRef);

    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, buffer);

    return { pdfRef, pdfHash, buffer };
  }

  async readAndVerify(pdfRef: string, expectedHash: string): Promise<Buffer> {
    const filePath = this.resolveStoragePath(pdfRef);

    let buffer: Buffer;
    try {
      buffer = await fs.readFile(filePath);
    } catch {
      throw new NotFoundException('Contract PDF file could not be found');
    }

    const actualHash = this.computeSha256(buffer);
    const actualBuf = Buffer.from(actualHash, 'utf8');
    const expectedBuf = Buffer.from(expectedHash, 'utf8');

    if (
      actualBuf.length !== expectedBuf.length ||
      !timingSafeEqual(actualBuf, expectedBuf)
    ) {
      throw new InternalServerErrorException(
        'Contract PDF SHA-256 integrity verification failed',
      );
    }

    return buffer;
  }

  computeSha256(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  private resolveStoragePath(relativeRef: string): string {
    const resolved = path.resolve(this.storageRoot, relativeRef);
    const rootWithSep = this.storageRoot.endsWith(path.sep)
      ? this.storageRoot
      : `${this.storageRoot}${path.sep}`;

    if (!resolved.startsWith(rootWithSep)) {
      throw new InternalServerErrorException('Invalid contract PDF path');
    }

    return resolved;
  }

  private renderPdfBuffer(input: ContractPdfInput): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err: Error) => reject(err));

      doc
        .fontSize(18)
        .text('HomeBridge Real Estate Agreement', { align: 'center' });
      doc.moveDown(0.5);
      doc
        .fontSize(11)
        .text(`Agreement Type: ${input.type} | Contract ID: ${input.id}`, {
          align: 'center',
        });
      doc
        .fontSize(10)
        .text(`Executed At (UTC): ${input.signedAt.toISOString()}`, {
          align: 'center',
        });
      doc.moveDown(1.2);

      doc.fontSize(13).text('1. Property Details', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(10).text(`Title: ${input.listing.title}`);
      doc.text(`Property Type: ${input.listing.propertyType}`);
      doc.text(
        `Location: ${input.listing.city}, ${input.listing.subCity} - ${input.listing.areaOrAddress}`,
      );
      doc.text(`Size: ${input.listing.sizeM2} m²`);
      doc.text(
        `Agreed Price: ${input.agreedPrice.toLocaleString('en-US')} ${input.currency}`,
      );
      doc.moveDown(1);

      doc.fontSize(13).text('2. Parties', { underline: true });
      doc.moveDown(0.4);
      doc
        .fontSize(10)
        .text(
          `Buyer: ${input.buyer.fullName} (${input.buyer.email}${input.buyer.phone ? `, ${input.buyer.phone}` : ''})`,
        );
      doc.text(
        `Agent: ${input.agent.fullName} (${input.agent.email}${input.agent.phone ? `, ${input.agent.phone}` : ''})`,
      );
      if (input.company) {
        doc.text(
          `Agency: ${input.company.legalName} (Reg: ${input.company.registrationNumber}, ${input.company.address})`,
        );
      }
      doc.moveDown(1);

      doc.fontSize(13).text('3. Agreement Terms', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(10).text(input.terms, { align: 'left' });
      doc.moveDown(1);

      doc.fontSize(13).text('4. Digital Signatures', { underline: true });
      doc.moveDown(0.4);
      for (const sig of input.signatures) {
        doc
          .fontSize(10)
          .text(
            `${sig.signerRole}: ${sig.signerName} | Signed: ${sig.signedAt.toISOString()}`,
          );
        doc.text(`Signature Ref: ${sig.signatureImageRef}`);
        doc.moveDown(0.4);
      }

      doc.end();
    });
  }
}
