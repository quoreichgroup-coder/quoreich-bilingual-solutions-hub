import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateProductDto } from '../products/dto/update-product.dto';
import { UpdateSolutionDto } from '../solutions/dto/create-solution.dto';
import { ParseIdPipe } from './parse-id.pipe';
import { RejectNulBytesPipe } from './reject-nul-bytes.pipe';

describe('input guards', () => {
  it('accepts database identifiers only', () => {
    const pipe = new ParseIdPipe();
    expect(pipe.transform('2147483647')).toBe(2147483647);
    for (const bad of ['0', '-1', '1.5', 'x', '2147483648', '99999999999']) {
      expect(() => pipe.transform(bad)).toThrow('Invalid identifier');
    }
  });

  it('refuses NUL characters at any depth', () => {
    const pipe = new RejectNulBytesPipe();
    const body = { type: 'body' } as const;
    expect(pipe.transform({ a: ['ok'] }, body)).toEqual({ a: ['ok'] });
    expect(() => pipe.transform({ a: ['x\0'] }, body)).toThrow('invalid');
  });

  it('refuses null for required columns but allows clearing optional ones', () => {
    const errors = (value: object) =>
      validateSync(plainToInstance(UpdateSolutionDto, value));
    expect(errors({ nameFr: null })).toHaveLength(1);
    expect(errors({ imageUrl: null })).toHaveLength(0);
    expect(errors({})).toHaveLength(0);
  });

  it('refuses blank product names', () => {
    const errors = (value: object) =>
      validateSync(plainToInstance(UpdateProductDto, value));
    expect(errors({ name: '  ' })).toHaveLength(1);
    expect(errors({ price: 5 })).toHaveLength(0);
  });
});
