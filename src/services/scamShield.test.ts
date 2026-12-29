import test from 'node:test';
import assert from 'node:assert/strict';
import { scanScamShield } from './scamShield';

test('Scam Shield catches Hinglish digital arrest extortion and provides helpline 1930 guidance', () => {
  const res = scanScamShield(
    'Mumbai Police cyber cell digital arrest notice: your Aadhaar parcel is linked to money laundering. Stay on video call and transfer Rs 50,000 to RBI verification account.'
  );
  assert.equal(res.flagged, true);
  assert.equal(res.highest_severity, 'high');
  assert.ok(res.matches.some((m) => m.category === 'digital_arrest'));
  assert.ok(res.primary_safe_step?.includes('1930'));
});

test('Scam Shield catches Hindi and Marathi bank KYC phishing links', () => {
  const marathi = scanScamShield(
    'तत्काळ सूचना: तुमचे खाते बंद होईल. केवायसी अपडेट करण्यासाठी लिंकवर क्लिक करा आणि ओटीपी सांगा.'
  );
  assert.equal(marathi.flagged, true);
  assert.ok(marathi.matches.some((m) => m.category === 'phishing_kyc'));
});

test('Scam Shield enforces mandatory bank-app verification rule for payment screenshots', () => {
  const res = scanScamShield('UPI Payment Successful ₹ 14,500 UTR Ref 431298041122', {
    isPaymentReceiptHint: true,
  });
  assert.equal(res.flagged, true);
  assert.equal(res.is_payment_screenshot, true);
  assert.ok(
    res.matches.some((m) => m.safe_next_step.toLowerCase().includes('bank')),
    'Expected mandatory bank-app check step'
  );
});

test('Scam Shield stays quiet on normal news sentences', () => {
  const res = scanScamShield(
    'Municipal transit authorities reported normal morning rail operations across the central corridor on Tuesday.'
  );
  assert.equal(res.flagged, false);
  assert.equal(res.highest_severity, 'none');
});
