import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  EventSubscriber,
  EntitySubscriberInterface,
  InsertEvent,
} from 'typeorm';
import { Certificate, User } from '../../database/entities';
import { IsHexColor, IsInt, Min, Max, IsString, Length, Matches } from 'class-validator';
import QRCode from 'qrcode';
const PDFDocument = require('pdfkit');

// Each edit adds a version. The certificate also keeps its issued copy.
export class Design {
  @IsString() @Length(2, 54) heading = 'Certificate of achievement';
  @IsString() @Length(2, 105) statement = 'has demonstrated proficiency in';
  @IsString() @Length(2, 48) signer = 'Examination Board';
  @IsString() @Length(2, 48) position = 'Skills Director';
  @IsString() @Length(2, 56) issuer = 'SkillAssess';
  @IsHexColor() color = '#385A53';
  @IsInt() @Min(1) @Max(3650) days = 365;
  @IsInt() @Min(18) @Max(48) nameSize = 34;
  @Matches(/^(data:image\/png;base64,[a-zA-Z0-9+/=]{1,44000})?$/) signature = '';
  @Matches(/^(data:image\/png;base64,[a-zA-Z0-9+/=]{1,44000})?$/) logo = '';
}
@Entity('award_designs')
export class AwardDesign {
  @PrimaryGeneratedColumn() id: number;
  @Column('jsonb') design: Design;
}
@EventSubscriber()
export class FreezeAward implements EntitySubscriberInterface<Certificate> {
  listenTo() {
    return Certificate;
  }
  // Freeze the name and wording in the same transaction as issuance.
  async beforeInsert(event: InsertEvent<Certificate>) {
    const version = await event.manager.findOne(AwardDesign, { where: {}, order: { id: 'DESC' } });
    const user = await event.manager.findOneByOrFail(User, { id: event.entity.candidateId });
    const design = version?.design || new Design();
    event.entity.snapshot = { ...design, holder: user.fullName };
    event.entity.expiresAt = new Date(Date.now() + design.days * 86400000);
  }
}

// Render exactly one award using the saved design.
export async function awardPdf(c: Certificate, res: any) {
  const t = c.snapshot || new Design();
  const qr = await QRCode.toBuffer(
    (process.env.PUBLIC_URL || 'http://localhost:5173') + '/verify/' + c.certificateCode,
  );
  const d = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
  res.type('application/pdf').attachment(c.certificateCode + '.pdf');
  d.pipe(res);
  d.rect(0, 0, 842, 596).fill('#faf7f1');
  d.lineWidth(3).rect(24, 24, 794, 547).stroke(t.color);
  d.lineWidth(1).rect(30, 30, 782, 535).stroke('#b5673e');
  function center(label: string, y: number, size: number, font = 'Helvetica') {
    d.fillColor(t.color).font(font).fontSize(size);
    while (d.widthOfString(label) > 655 && size > 7) d.fontSize(--size);
    d.text(label, 61, y, { width: 720, align: 'center', lineBreak: false });
  }
  if (t.logo) d.image(t.logo, 48, 46, { fit: [66, 60] });
  center(t.issuer, 66, 16);
  center(t.heading, 111, 41, 'Times-Bold');
  center(t.holder || c.candidate.fullName, 197, t.nameSize, 'Times-Italic');
  center(t.statement, 256, 16);
  center(c.title, 294, 25, 'Helvetica-Bold');
  center(
    'Issued ' +
      c.issuedAt.toISOString().slice(0, 10) +
      (c.expiresAt ? '   /   Expires ' + c.expiresAt.toISOString().slice(0, 10) : ''),
    350,
    13,
  );
  if (t.signature) d.image(t.signature, 351, 381, { fit: [140, 62], align: 'center' });
  center(t.signer, 446, 19, 'Times-Italic');
  center(t.position, 472, 12);
  center(c.certificateCode, 526, 11);
  d.image(qr, 670, 409, { width: 110 });
  d.end();
}
