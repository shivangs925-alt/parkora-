/**
 * Firestore Initial Parking Slots Seed Script
 *
 * Seeds P1 through P6 in the `parkingSlots` collection using Firebase Admin SDK.
 * Usage:
 *   npx ts-node scripts/seedSlots.ts
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const INITIAL_SLOTS = [
  { slotId: 'P1', slotName: 'P1', status: 'Occupied', location: 'Zone A — Ground Entry', hourlyRate: 30 },
  { slotId: 'P2', slotName: 'P2', status: 'Available', location: 'Zone A — Ground Entry', hourlyRate: 30 },
  { slotId: 'P3', slotName: 'P3', status: 'Available', location: 'Zone A — Central Deck', hourlyRate: 30 },
  { slotId: 'P4', slotName: 'P4', status: 'Occupied', location: 'Zone B — Central Deck', hourlyRate: 30 },
  { slotId: 'P5', slotName: 'P5', status: 'Available', location: 'Zone B — EV Ready Bay', hourlyRate: 30 },
  { slotId: 'P6', slotName: 'P6', status: 'Available', location: 'Zone B — Express Exit', hourlyRate: 30 },
];

async function main(): Promise<void> {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.resolve(__dirname, '../serviceAccountKey.json');
  if (!fs.existsSync(keyPath)) {
    console.error(`Service account key not found at ${keyPath}`);
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  const db = admin.firestore();
  const batch = db.batch();

  for (const slot of INITIAL_SLOTS) {
    const ref = db.collection('parkingSlots').doc(slot.slotId);
    batch.set(
      ref,
      {
        ...slot,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  console.log('Successfully seeded parkingSlots P1–P6.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
