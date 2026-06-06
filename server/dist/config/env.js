"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const nodeEnv = process.env.NODE_ENV || 'development';
if (nodeEnv === 'production') {
    dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), '.env.production') });
}
else {
    dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), '.env.development') });
}
exports.env = {
    PORT: parseInt(process.env.PORT || '5000', 10),
    MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hedamo_dev',
    CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
    JWT_SECRET: process.env.JWT_SECRET || 'hedamo_secret_jwt_access_token_key_2026',
    REFRESH_SECRET: process.env.REFRESH_SECRET || 'hedamo_secret_jwt_refresh_token_key_2026',
    NODE_ENV: nodeEnv
};
//# sourceMappingURL=env.js.map