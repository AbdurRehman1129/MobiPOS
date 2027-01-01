/**
 * PIN hashing utilities.
 * Uses expo-crypto (React Native compatible) instead of Node's crypto.
 * PINs are never stored in plaintext — salted SHA-256 with key stretching.
 */

import * as Crypto from "expo-crypto";

const SALT = "mobipos-default-salt";
const STRETCH_ROUNDS = 1000;

export async function hashPin(pin: string): Promise<string> {
  let digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    SALT + pin
  );
  // Key stretching to slow down brute-force on low-entropy PINs.
  for (let i = 0; i < STRETCH_ROUNDS; i++) {
    digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      digest + SALT
    );
  }
  return digest;
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  const expected = await hashPin(pin);
  return expected === hash;
}
