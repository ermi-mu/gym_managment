import crypto from 'crypto';

/** Issues a fresh unguessable 64-hex-char QR token for members.qr_access_token /
 * staff.qr_access_token (both CHAR(64)). */
export function generateQrToken(): string {
  return crypto.randomBytes(32).toString('hex');
}
