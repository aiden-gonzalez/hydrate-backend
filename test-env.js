// Loaded by mocha (see .mocharc.json) before any test file
const { generateKeyPairSync } = require("crypto");

process.env.RATE_LIMIT_DISABLED = process.env.RATE_LIMIT_DISABLED ?? "true";

// Fake AWS settings so tests sign S3 and CloudFront URLs locally, the same way everywhere, without
// real credentials. Set before dotenv loads, so they win over any real keys in .env.
Object.assign(process.env, {
  AWS_REGION: "us-east-2",
  AWS_ACCESS_KEY_ID: "test-access-key",
  AWS_SECRET_ACCESS_KEY: "test-secret-key",
  AWS_S3_BUCKET_NAME: "test-bucket",
  AWS_CLOUDFRONT_URL: "https://cdn.example.com",
  AWS_CLOUDFRONT_KEY_PAIR_ID: "TESTKEYPAIRID",
  AWS_CLOUDFRONT_PRIVATE_KEY: generateKeyPairSync("rsa", {modulusLength: 2048})
    .privateKey.export({type: "pkcs1", format: "pem"})
});
