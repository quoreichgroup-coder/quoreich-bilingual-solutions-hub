import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

/** PostgreSQL text columns cannot store NUL, so refuse it as invalid input. */
@Injectable()
export class RejectNulBytesPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    // Custom parameters are uploaded files and request objects.
    if (metadata.type === 'custom') return value;

    // Iterative so that deeply nested input cannot overflow the stack.
    const pending: unknown[] = [value];
    while (pending.length) {
      const current = pending.pop();
      if (typeof current === 'string' && current.includes('\0')) {
        throw new BadRequestException('Text contains an invalid character');
      }
      if (typeof current === 'object' && current !== null) {
        for (const item of Object.values(current)) pending.push(item);
      }
    }
    return value;
  }
}
