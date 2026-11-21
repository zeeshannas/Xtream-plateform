/** @type {import('next').NextConfig} */
const nextConfig = {
  // Native / Node-only packages stay out of the bundle and are required at runtime.
  serverExternalPackages: ["mysql2", "bcryptjs", "nodemailer", "firebase-admin", "jsonwebtoken", "@aws-sdk/client-s3", "@aws-sdk/s3-request-presigner"],
  poweredByHeader: false,
};

export default nextConfig;
