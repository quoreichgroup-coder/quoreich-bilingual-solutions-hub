import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateSolutionDto } from './create-solution.dto';

const validPayload = {
  slug: 'asset-management',
  nameFr: 'Gestion des actifs',
  nameEn: 'Asset management',
  summaryFr: 'Une solution de gestion.',
  summaryEn: 'An asset management solution.',
  audienceFr: 'Équipes de maintenance.',
  audienceEn: 'Maintenance teams.',
  problemFr: 'Les interventions sont difficiles à suivre.',
  problemEn: 'Work is difficult to track.',
  valuePropFr: 'Un meilleur suivi des opérations.',
  valuePropEn: 'Better operational visibility.',
  featuresFr: ['Ordres de travail'],
  featuresEn: ['Work orders'],
  benefitsFr: ['Suivi plus clair'],
  benefitsEn: ['Clearer tracking'],
  status: 'IN_DEVELOPMENT',
  ctaType: 'DEMO',
  featured: false,
  published: false,
};

describe('CreateSolutionDto', () => {
  it('accepts a complete bilingual draft', () => {
    const dto = plainToInstance(CreateSolutionDto, validPayload);
    expect(validateSync(dto)).toHaveLength(0);
  });

  it('reserves the existing QUOREICH EAM page slug', () => {
    const dto = plainToInstance(CreateSolutionDto, {
      ...validPayload,
      slug: 'quoreich-eam',
    });
    expect(validateSync(dto).some((error) => error.property === 'slug')).toBe(
      true,
    );
  });

  it('only accepts HTTPS solution artwork URLs', () => {
    const dto = plainToInstance(CreateSolutionDto, {
      ...validPayload,
      imageUrl: 'http://images.example.test/solution.png',
    });
    expect(
      validateSync(dto).some((error) => error.property === 'imageUrl'),
    ).toBe(true);
  });

  it('does not coerce string values into publication flags', () => {
    const dto = plainToInstance(CreateSolutionDto, {
      ...validPayload,
      published: 'false',
    });
    expect(
      validateSync(dto).some((error) => error.property === 'published'),
    ).toBe(true);
  });
});
