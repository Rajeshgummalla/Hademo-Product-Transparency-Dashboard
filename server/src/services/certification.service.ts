import { ICertification } from '../models/Product';

export class CertificationService {
  /**
   * Evaluates the validity of a third-party certificate
   */
  public static validate(cert: ICertification): boolean {
    const certificationIdRegex = /^(?=.*[0-9])(?=.*[a-zA-Z])[a-zA-Z0-9\s\-]+$/;
    
    if (!cert.id || !certificationIdRegex.test(cert.id)) {
      return false;
    }
    
    if (!cert.issuer || cert.issuer.trim().length === 0) {
      return false;
    }

    return true;
  }

  /**
   * Batch checks an array of certificates
   */
  public static validateAll(certs: ICertification[]): boolean {
    if (!certs || certs.length === 0) return true;
    return certs.every(cert => this.validate(cert));
  }
}
