import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateContactInquiryDto } from './create-contact-inquiry.dto';

const validInquiry = {
  fullName: 'Awa Ouédraogo',
  company: 'Société Minière du Sahel',
  email: 'awa@example.bf',
  phone: '',
  country: 'Burkina Faso',
  inquiryType: 'demo',
  topic: 'QUOREICH EAM',
  message: 'Nous souhaitons une démonstration de la solution.',
  consent: true,
};

describe('CreateContactInquiryDto', () => {
  it('accepts a complete request and trims input before validation', async () => {
    const dto = plainToInstance(CreateContactInquiryDto, {
      ...validInquiry,
      fullName: '  Awa Ouédraogo  ',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.fullName).toBe('Awa Ouédraogo');
  });

  it('rejects whitespace-only names and missing consent', async () => {
    const dto = plainToInstance(CreateContactInquiryDto, {
      ...validInquiry,
      fullName: '   ',
      consent: false,
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['fullName', 'consent']),
    );
  });
});
