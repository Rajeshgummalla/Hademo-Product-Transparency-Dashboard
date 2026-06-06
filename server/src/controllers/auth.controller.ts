import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { AuditLog } from '../models/AuditLog';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Types } from 'mongoose';

// Tokens generation helper
const generateTokens = async (userId: string, role: string) => {
  const accessToken = jwt.sign(
    { id: userId, role },
    env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshTokenValue = jwt.sign(
    { id: userId },
    env.REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  // Save Refresh Token to database
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await RefreshToken.create({
    userId: new Types.ObjectId(userId),
    token: refreshTokenValue,
    expiresAt
  });

  return { accessToken, refreshToken: refreshTokenValue };
};

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { firstName, lastName, email, password, role } = req.body;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email is already registered'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const user = await User.create({
        firstName,
        lastName,
        email,
        passwordHash,
        role: role || 'viewer',
        status: 'active'
      });

      // Audit Log registration
      await AuditLog.create({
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
    } catch (error) {
      next(error);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email });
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

      const isMatch = await bcrypt.compare(password, user.passwordHash);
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
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Log Login Action
      await AuditLog.create({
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
    } catch (error) {
      next(error);
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken;
      if (token) {
        // Delete refresh token from DB
        const deletedToken = await RefreshToken.findOneAndDelete({ token });
        if (deletedToken) {
          // Log logout
          await AuditLog.create({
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
    } catch (error) {
      next(error);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token is missing'
        });
      }

      const storedToken = await RefreshToken.findOne({ token });
      if (!storedToken || storedToken.expiresAt < new Date()) {
        return res.status(403).json({
          success: false,
          message: 'Refresh token is invalid or expired'
        });
      }

      const decoded = jwt.verify(token, env.REFRESH_SECRET) as { id: string };
      const user = await User.findById(decoded.id);

      if (!user || user.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'User account is inactive or not found'
        });
      }

      // Generate new Access Token
      const accessToken = jwt.sign(
        { id: user._id, role: user.role },
        env.JWT_SECRET,
        { expiresIn: '15m' }
      );

      return res.status(200).json({
        success: true,
        data: { accessToken }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user?.id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Incorrect current password' });
      }

      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(newPassword, salt);
      await user.save();

      await AuditLog.create({
        user: user._id,
        action: 'PASSWORD_CHANGE',
        entity: 'User',
        entityId: user._id
      });

      return res.status(200).json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  public static async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({ success: false, message: 'No user registered with this email' });
      }

      // Simulated Reset Token
      const resetToken = jwt.sign({ id: user._id }, env.JWT_SECRET, { expiresIn: '1h' });

      return res.status(200).json({
        success: true,
        message: 'Password reset link sent to your email (simulated)',
        data: {
          resetLink: `${env.CLIENT_URL}/reset-password?token=${resetToken}`
        }
      });
    } catch (error) {
      next(error);
    }
  }

  public static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, newPassword } = req.body;

      let decoded: any;
      try {
        decoded = jwt.verify(token, env.JWT_SECRET);
      } catch (err) {
        return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
      }

      const user = await User.findById(decoded.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(newPassword, salt);
      await user.save();

      await AuditLog.create({
        user: user._id,
        action: 'PASSWORD_RESET',
        entity: 'User',
        entityId: user._id
      });

      return res.status(200).json({
        success: true,
        message: 'Password has been reset successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}
