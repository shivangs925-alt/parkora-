/**
 * Secure Server-Side Admin Setup Script
 *
 * Usage:
 *   1. Download a Firebase Service Account key from:
 *      Firebase Console -> Project Settings -> Service Accounts -> Generate new private key
 *   2. Save it outside git (e.g. ./serviceAccountKey.json, which is in .gitignore)
 *   3. Run:
 *      npx ts-node scripts/setAdmin.ts <user-email-or-uid>
 *
 * This sets the Firebase Auth custom claim { admin: true } and updates the user's
 * Firestore profile role to 'admin'. Users cannot grant this claim from the client.
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

async function main(): Promise<void> {
  const identifier = process.argv[2];
  if (!identifier) {
    console.error('Usage: npx ts-node scripts/setAdmin.ts <email-or-uid>');
    process.exit(1);
  }

  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.resolve(__dirname, '../serviceAccountKey.json');
  if (!fs.existsSync(keyPath)) {
    console.error(`Service account key not found at ${keyPath}`);
    console.error('Set GOOGLE_APPLICATION_CREDENTIALS or place serviceAccountKey.json in functions/');
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  const user = identifier.includes('@')
    ? await admin.auth().getUserByEmail(identifier)
    : await admin.auth().getUser(identifier);

  await admin.auth().setCustomUserClaims(user.uid, { admin: true });
  await admin.firestore().collection('users').doc(user.uid).set(
    {
      uid: user.uid,
      email: user.email || '',
      role: 'admin',
    },
    { merge: true }
  );

  console.log(`Successfully granted admin privileges to ${user.email || user.uid} (UID: ${user.uid}).`);
  console.log('The user must sign out and sign back in (or refresh their ID token) for claims to take effect.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed to set admin claim:', err);
  process.exit(1);
});
