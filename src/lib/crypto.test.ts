import { describe, it, expect } from "vitest";
import { encrypt, decrypt } from "@/lib/crypto";

describe("crypto", () => {
  const passphrase = "team-secret-2026";

  it("encrypt → decrypt roundtrip returns original plaintext", async () => {
    const plaintext = "sk-ant-api03-test-key-1234567890";
    const encrypted = await encrypt(plaintext, passphrase);
    const decrypted = await decrypt(encrypted, passphrase);
    expect(decrypted).toBe(plaintext);
  });

  it("produces different ciphertext each time (random IV/salt)", async () => {
    const plaintext = "sk-test-key";
    const a = await encrypt(plaintext, passphrase);
    const b = await encrypt(plaintext, passphrase);
    expect(a).not.toBe(b);
  });

  it("rejects wrong passphrase", async () => {
    const encrypted = await encrypt("secret-key", passphrase);
    await expect(decrypt(encrypted, "wrong-passphrase")).rejects.toThrow();
  });

  it("rejects corrupted data", async () => {
    await expect(decrypt("not-valid-base64!!!", passphrase)).rejects.toThrow();
  });

  it("rejects too-short data", async () => {
    const short = btoa("tooshort");
    await expect(decrypt(short, passphrase)).rejects.toThrow("Invalid encrypted data");
  });

  it("handles empty plaintext", async () => {
    const encrypted = await encrypt("", passphrase);
    const decrypted = await decrypt(encrypted, passphrase);
    expect(decrypted).toBe("");
  });

  it("handles unicode plaintext", async () => {
    const plaintext = "密钥-🔑-key";
    const encrypted = await encrypt(plaintext, passphrase);
    const decrypted = await decrypt(encrypted, passphrase);
    expect(decrypted).toBe(plaintext);
  });
});
