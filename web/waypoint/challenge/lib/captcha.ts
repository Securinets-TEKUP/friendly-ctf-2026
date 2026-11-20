import crypto from "crypto";

const SECRET = process.env.CAPTCHA_SECRET || "dev-captcha-secret";

export type Captcha = {
  question: string;
  token: string; 
};

function sign(payload: string) {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

// Generates a small arithmetic question. The answer never leaves the server
// in the clear — only a signed hash of it, valid for 10 minutes.
export function generateCaptcha(): Captcha {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  const ops = ["+", "-"] as const;
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === "+" ? a + b : a - b;
  const expiry = Date.now() + 10 * 60 * 1000;
  const payload = `${expiry}.${answer}`;
  const answerHash = crypto.createHash("sha256").update(payload).digest("hex");
  const signature = sign(`${expiry}.${answerHash}`);
  return {
    question: `${a} ${op} ${b}`,
    token: `${expiry}.${answerHash}.${signature}`,
  };
}

export function verifyCaptcha(token: string, answer: string | number) {
  const [expiryStr, answerHash, signature] = (token || "").split(".");
  if (!expiryStr || !answerHash || !signature) return false;

  const expiry = Number(expiryStr);
  if (!expiry || Date.now() > expiry) return false;

  const expectedSignature = sign(`${expiryStr}.${answerHash}`);
  if (expectedSignature !== signature) return false;

  const candidateHash = crypto
    .createHash("sha256")
    .update(`${expiryStr}.${answer}`)
    .digest("hex");

  return candidateHash === answerHash;
}
