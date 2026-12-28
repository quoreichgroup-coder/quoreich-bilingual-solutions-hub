import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Largest value a PostgreSQL INTEGER column can hold. */
export const MAX_ID = 2_147_483_647;

@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d{1,10}$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > MAX_ID) {
      throw new BadRequestException('Invalid identifier');
    }
    return id;
  }
}
