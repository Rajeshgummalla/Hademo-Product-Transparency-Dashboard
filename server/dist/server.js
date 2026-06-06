"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const db_1 = require("./config/db");
const env_1 = require("./config/env");
const seeder_1 = require("./seed/seeder");
const error_middleware_1 = require("./middleware/error.middleware");
const start = async () => {
    try {
        // Connect to database
        await (0, db_1.connectDatabase)();
        // Seed database with mock/default values if empty
        await (0, seeder_1.seedDatabase)();
        // Start server listener
        app_1.default.listen(env_1.env.PORT, () => {
            error_middleware_1.logger.info(`Enterprise Server running in ${env_1.env.NODE_ENV} mode on port ${env_1.env.PORT}`);
        });
    }
    catch (error) {
        error_middleware_1.logger.error(`Critical error during server initialization: ${error.message}`);
        process.exit(1);
    }
};
start();
//# sourceMappingURL=server.js.map