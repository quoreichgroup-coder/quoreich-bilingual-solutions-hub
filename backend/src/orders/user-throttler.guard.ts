import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** Rate limits by account. Must run after JwtAuthGuard. */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(request: {
    user: { userId: number };
  }): Promise<string> {
    return `user-${request.user.userId}`;
  }
}
