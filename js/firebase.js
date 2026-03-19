'use strict';

/* ────────────────────────────────────────────
   FIREBASE INIT + HELPERS
   ──────────────────────────────────────────── */

if (typeof firebase === 'undefined') {
  console.error('[FB] Firebase SDK not loaded! Check CDN scripts.');
}

firebase.initializeApp({
  apiKey: "AIzaSyCeAHrf4u5_yQX4IzXaHYFdKCEtBPU5GUQ",
  authDomain: "chernogolovkagang.firebaseapp.com",
  projectId: "chernogolovkagang",
  storageBucket: "chernogolovkagang.firebasestorage.app",
  messagingSenderId: "532203750642",
  appId: "1:532203750642:web:d33d23aeecc18afa99fc6b"
});

// eslint-disable-next-line no-unused-vars
var FB = {
  auth: firebase.auth(),
  db:   firebase.firestore(),
  ready: true,

  init() {
    console.log('[FB] Firebase initialized, project:', 'chernogolovkagang');
  },

  /* ── Admin Auth ── */
  signInAdmin(email, password) {
    return FB.auth.signInWithEmailAndPassword(email, password);
  },

  signOutAdmin() {
    return FB.auth.signOut();
  },

  onAuthChanged(cb) {
    return FB.auth.onAuthStateChanged(cb);
  },

  /* ── Invite Codes ── */
  generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  },

  async generateUniqueInviteCode() {
    let code, exists = true;
    while (exists) {
      code = FB.generateInviteCode();
      const snap = await FB.db.collection('guests')
        .where('inviteCode', '==', code).limit(1).get();
      exists = !snap.empty;
    }
    return code;
  },

  /* ── Guests CRUD ── */
  async getGuests() {
    const snap = await FB.db.collection('guests').orderBy('name').get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getGuestByInviteCode(code) {
    const snap = await FB.db.collection('guests')
      .where('inviteCode', '==', code).limit(1).get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { id: doc.id, ...doc.data() };
  },

  async addGuest(data) {
    if (!data.inviteCode) {
      data.inviteCode = await FB.generateUniqueInviteCode();
    }
    const defaults = {
      status: 'noob',
      note: '',
      invitedBy: null,
      inviteCount: 0,
      inviteLimit: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSeen: null,
    };
    const merged = { ...defaults, ...data };
    const ref = await FB.db.collection('guests').add(merged);
    return { id: ref.id, ...merged };
  },

  async updateGuest(docId, fields) {
    await FB.db.collection('guests').doc(docId).update(fields);
  },

  async deleteGuest(docId) {
    await FB.db.collection('guests').doc(docId).delete();
  },

  /* ── Guest invite by another guest ── */
  async createGuestInvite(inviterDocId, newGuestName) {
    // Check inviter's remaining invites
    const inviterDoc = await FB.db.collection('guests').doc(inviterDocId).get();
    if (!inviterDoc.exists) throw new Error('inviter not found');
    const inviter = inviterDoc.data();
    if (inviter.inviteCount >= inviter.inviteLimit) {
      throw new Error('invite limit reached');
    }

    // Create new guest (no invites by default — admin can grant later)
    const guest = await FB.addGuest({
      name: newGuestName,
      invitedBy: inviterDocId,
      inviteLimit: 0,
    });

    // Increment inviter's count
    await FB.db.collection('guests').doc(inviterDocId).update({
      inviteCount: firebase.firestore.FieldValue.increment(1),
    });

    return guest;
  },

  /* ── Update lastSeen ── */
  touchLastSeen(docId) {
    FB.db.collection('guests').doc(docId).update({
      lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
    }).catch(() => {});
  },

  /* ── Orders CRUD ── */
  async addOrder(data) {
    const merged = {
      ...data,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    };
    const ref = await FB.db.collection('orders').add(merged);
    return { id: ref.id, ...merged };
  },

  async getOrders() {
    const snap = await FB.db.collection('orders').orderBy('createdAt', 'desc').get();
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async deleteOrder(docId) {
    await FB.db.collection('orders').doc(docId).delete();
  },
};

FB.init();
