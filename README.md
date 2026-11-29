# RILIA v4 — Pairing rules correction

## What changed
- Firestore pairing acceptance now checks both invite document ID orders.
- Pair invite creation is verified against the invite code document and its owner.
- App sends the inviteCode field when creating a pairing request.
- User collection listing remains disabled.

## Deploy
1. Replace the 7 root files in GitHub Pages with these files.
2. Firebase Console > Firestore Database > Rules: replace all rules with `firestore.rules`, then Publish.
3. Wait for GitHub Pages deployment; hard-refresh the RILIA site.
4. Log in on both accounts. Existing account should already have its pairCodes/{inviteCode} document created on login.
5. Account B enters Account A's code. Account A accepts the incoming request.

## Important
This is an MVP. Test with non-sensitive accounts first. Firestore Rules should be validated in Firebase Rules Playground/Emulator before public production use. Keep location sharing disabled until a separate consent and location-security design is implemented.
