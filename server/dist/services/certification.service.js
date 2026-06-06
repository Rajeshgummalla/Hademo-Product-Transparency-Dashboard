"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CertificationService = void 0;
class CertificationService {
    /**
     * Evaluates the validity of a third-party certificate
     */
    static validate(cert) {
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
    static validateAll(certs) {
        if (!certs || certs.length === 0)
            return true;
        return certs.every(cert => this.validate(cert));
    }
}
exports.CertificationService = CertificationService;
//# sourceMappingURL=certification.service.js.map