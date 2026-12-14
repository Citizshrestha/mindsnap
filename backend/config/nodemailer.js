import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { tlsOptions } from './tls.js';

dotenv.config();

export const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 587,
  secure: false,
  requireTLS: true,
  tls: tlsOptions,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});
