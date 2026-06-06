"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../models/User");
const RefreshToken_1 = require("../models/RefreshToken");
const AuditLog_1 = require("../models/AuditLog");
const env_1 = require("../config/env");
const mongoose_1 = require("mongoose");
// Tokens generation helper
const generateTokens = async (userId, role) => {
    const accessToken = jsonwebtoken_1.default.sign({ id: userId, role }, env_1.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshTokenValue = jsonwebtoken_1.default.sign({ id: userId }, env_1.env.REFRESH_SECRET, { expiresIn: '7d' });
    // Save Refresh Token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await RefreshToken_1.RefreshToken.create({
        userId: new mongoose_1.Types.ObjectId(userId),
        token: refreshTokenValue,
        expiresAt
    });
    return { accessToken, refreshToken: refreshTokenValue };
};
class AuthController {
    static async register(req, res, next) {
        try {
            const { firstName, lastName, email, password, role } = req.body;
            const existingUser = await User_1.User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: 'Email is already registered'
                });
            }
            const salt = await bcryptjs_1.default.genSalt(10);
            const passwordHash = await bcryptjs_1.default.hash(password, salt);
            const user = await User_1.User.create({
                firstName,
                lastName,
                email,
                passwordHash,
                role: role || 'viewer',
                status: 'active'
            });
            // Audit Log registration
            await AuditLog_1.AuditLog.create({
                user: user._id,
                action: 'USER_REGISTER',
                entity: 'User',
                entityId: user._id,
                newData: { email: user.email, role: user.role }
            });
            return res.status(201).json({
                success: true,
                message: 'User registered successfully',
                data: {
                    id: user._id,
                    email: user.email,
                    role: user.role
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async login(req, res, next) {
        try {
            const { email, password } = req.body;
            const user = await User_1.User.findOne({ email });
            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password'
                });
            }
            if (user.status !== 'active') {
                return res.status(403).json({
                    success: false,
                    message: `Your account is ${user.status}`
                });
            }
            const isMatch = await bcryptjs_1.default.compare(password, user.passwordHash);
            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid email or password'
                });
            }
            // Generate tokens
            const { accessToken, refreshToken } = await generateTokens(user._id.toString(), user.role);
            // Set Refresh Token in secure cookie
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: env_1.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            });
            // Log Login Action
            await AuditLog_1.AuditLog.create({
                user: user._id,
                action: 'USER_LOGIN',
                entity: 'User',
                entityId: user._id
            });
            return res.status(200).json({
                success: true,
                message: 'Login successful',
                data: {
                    accessToken,
                    user: {
                        id: user._id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        role: user.role
                    }
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async logout(req, res, next) {
        try {
            const token = req.cookies?.refreshToken;
            if (token) {
                // Delete refresh token from DB
                const deletedToken = await RefreshToken_1.RefreshToken.findOneAndDelete({ token });
                if (deletedToken) {
                    // Log logout
                    await AuditLog_1.AuditLog.create({
                        user: deletedToken.userId,
                        action: 'USER_LOGOUT',
                        entity: 'User',
                        entityId: deletedToken.userId
                    });
                }
            }
            res.clearCookie('refreshToken');
            return res.status(200).json({
                success: true,
                message: 'Logged out successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async refresh(req, res, next) {
        try {
            const token = req.cookies?.refreshToken;
            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: 'Refresh token is missing'
                });
            }
            const storedToken = await RefreshToken_1.RefreshToken.findOne({ token });
            if (!storedToken || storedToken.expiresAt < new Date()) {
                return res.status(403).json({
                    success: false,
                    message: 'Refresh token is invalid or expired'
                });
            }
            const decoded = jsonwebtoken_1.default.verify(token, env_1.env.REFRESH_SECRET);
            const user = await User_1.User.findById(decoded.id);
            if (!user || user.status !== 'active') {
                return res.status(403).json({
                    success: false,
                    message: 'User account is inactive or not found'
                });
            }
            // Generate new Access Token
            const accessToken = jsonwebtoken_1.default.sign({ id: user._id, role: user.role }, env_1.env.JWT_SECRET, { expiresIn: '15m' });
            return res.status(200).json({
                success: true,
                data: { accessToken }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async changePassword(req, res, next) {
        try {
            const { oldPassword, newPassword } = req.body;
            const userId = req.user?.id;
            const user = await User_1.User.findById(userId);
            if (!user) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }
            const isMatch = await bcryptjs_1.default.compare(oldPassword, user.passwordHash);
            if (!isMatch) {
                return res.status(400).json({ success: false, message: 'Incorrect current password' });
            }
            const salt = await bcryptjs_1.default.genSalt(10);
            user.passwordHash = await bcryptjs_1.default.hash(newPassword, salt);
            await user.save();
            await AuditLog_1.AuditLog.create({
                user: user._id,
                action: 'PASSWORD_CHANGE',
                entity: 'User',
                entityId: user._id
            });
            return res.status(200).json({
                success: true,
                message: 'Password changed successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async forgotPassword(req, res, next) {
        try {
            const { email } = req.body;
            const user = await User_1.User.findOne({ email });
            if (!user) {
                return res.status(404).json({ success: false, message: 'No user registered with this email' });
            }
            // Simulated Reset Token
            const resetToken = jsonwebtoken_1.default.sign({ id: user._id }, env_1.env.JWT_SECRET, { expiresIn: '1h' });
            return res.status(200).json({
                success: true,
                message: 'Password reset link sent to your email (simulated)',
                data: {
                    resetLink: `${env_1.env.CLIENT_URL}/reset-password?token=${resetToken}`
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async resetPassword(req, res, next) {
        try {
            const { token, newPassword } = req.body;
            let decoded;
            try {
                decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
            }
            catch (err) {
                return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
            }
            const user = await User_1.User.findById(decoded.id);
            if (!user) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }
            const salt = await bcryptjs_1.default.genSalt(10);
            user.passwordHash = await bcryptjs_1.default.hash(newPassword, salt);
            await user.save();
            await AuditLog_1.AuditLog.create({
                user: user._id,
                action: 'PASSWORD_RESET',
                entity: 'User',
                entityId: user._id
            });
            return res.status(200).json({
                success: true,
                message: 'Password has been reset successfully'
            });
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuthController = AuthController;
//# sourceMappingURL=auth.controller.js.map