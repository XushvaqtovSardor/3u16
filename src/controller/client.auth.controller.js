import bcrypt from "bcrypt";

import { PrismaClient } from "@prisma/client";

import { AppError, asyncHandler } from "../middleware/errorHandler.js";
import { sendEmail } from "../helpers/sendEmail.js";
import { createAccessToken, createRefreshToken } from "../utils/auth.js";

const prismaClient = new PrismaClient();

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
export const authController = {
  register: async (req, res, next) => {
    try {
      const { full_name, phone_number, address, location, email, password } = req.body;
      const bormi = await prismaClient.client.findUnique({ where: { email } });
      if (bormi) return res.status(409).send({ message: "already exist" });
      const salt = 10;
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      const hash = await bcrypt.hash(password, salt);
      const client = await prismaClient.client.create({
        data: {
          full_name,
          phone_number,
          address,
          location,
          email,
          password: hash,
          otp,
          otpExpires,
        },
      });
      await sendEmail(
        email,
        "Email Verification- OTP Code",
        `<h2>Welcome ${full_name}</h2><p>Your OTP code is:
                <strong>${otp}</strong></p><p>This code will expire in 10 minutes.</p>
            `
      );
      res.status(201).json({
        message: "verify your email",
        clientId: client.id,
      });
    } catch (e) {
      next(e);
    }
  },
  verifyOTP: async (req, res, next) => {
    try {
      const { email, otp } = req.body;
      const client = await prismaClient.client.findUnique({ where: { email } });
      if (!client || !client.otp || !client.otpExpires) {
        throw new AppError("Invalid OTP request", 400);
      }
      if (client.isActive) return res.status(400).json({ message: "Bu email tasdiqlangan" });
      if (client.otp !== otp) {
        throw new AppError("invalid OTP", 400);
      }
      if (new Date() > new Date(client.otpExpires)) {
        throw new AppError("OTP expired");
      }

      await prismaClient.client.update({
        where: { email },
        data: {
          isActive: true,
          otp: null,
          otpExpires: null,
        },
      });
      res.json({
        success: true,
        data: {
          email: client.email,
          message: "email verified",
        },
      });
    } catch (e) {
      next(e);
    }
  },
  resendOTP: async (req, res, next) => {
    try {
      const { clientId } = req.body;
      const client = await prismaClient.client.findUnique({ where: { id: clientId } });
      if (!client) return res.status(404).json({ message: "user not found" });
      if (client.isActive) return res.status(400).json({ message: "user already verified" });
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      await prismaClient.client.update({
        where: { id: clientId },
        data: {
          otp,
          otpExpires,
        },
      });

      await sendEmail(
        client.email,
        "Email Verification - New OTP Code",
        `<h2>Hello ${client.full_name}!</h2><p>Your new OTP code is: <strong>${otp}</strong></p><p>This code will expire in 10 minutes.</p>`
      );

      res.json({ success: true, message: "OTP resent" });
    } catch (e) {
      next(e);
    }
  },
  login: async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const client = await prismaClient.client.findUnique({
        where: { email },
      });
      if (!client ) {
        throw new AppError("Invalid email or password", 401);
      }
      if (!client.isActive) {
        throw new AppError("User not verifyied", 401);
      }
      const isPassword = await bcrypt.compare(password, client.password);
      if (!isPassword) {
        throw new AppError("Invalid email or password", 401);
      }
      const accessToken = createAccessToken({
        email: client.email,
        full_name: client.full_name,
        phone_number: client.phone_number,
        address: client.address,
        location: client.location,
      });
      const refreshToken = createRefreshToken({
        email: client.email,
        full_name: client.full_name,
        phone_number: client.phone_number,
        address: client.address,
        location: client.location,
      });
      await prismaClient.client.update({
        where: { email },
        data: {
          token: refreshToken,
        },
      });
      res.cookie("client_token", token, {
        httpOnly: true,
        secure: false,
        maxAge: 4 * 60 * 60 * 1000,
        sameSite: "lax",
      });
      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          client: {
            full_name: client.full_name,
            email: client.email,
            isActive: client.isActive,
          },
        },
      });
    } catch (e) {
      next(e);
    }
  },
  logout: asyncHandler(async (req, res, next) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ message: "Refresh token required" });
    const client = await prismaClient.client.findUnique({ where: { token: refreshToken } });
    if (!client) return res.status(404).json({ message: "Invalid token" });
    await prismaClient.client.update({
      where: { id: client.id },
      data: { token: null },
    });
    res.json({ success: true, message: "Logged out" });
  }),
};
