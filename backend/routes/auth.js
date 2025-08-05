const express = require('express');
const router = express.Router();
const admin = require('../config/firebase');
const { validateFirebaseIdToken } = require('../middleware/auth');

// User registration endpoint
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    
    // Create user in Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: name
    });

    // Create user document in Firestore
    await admin.firestore().collection('users').doc(userRecord.uid).set({
      email,
      name,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastLogin: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(201).json({
      uid: userRecord.uid,
      email: userRecord.email,
      name: userRecord.displayName
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// User login endpoint
router.post('/login', async (req, res) => {
  try {
    const { idToken } = req.body;
    
    // Verify ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    
    // Update last login in Firestore
    await admin.firestore().collection('users').doc(decodedToken.uid).update({
      lastLogin: admin.firestore.FieldValue.serverTimestamp()
    });

    res.status(200).json({
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name
    });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

// Protected endpoint example
router.get('/profile', validateFirebaseIdToken, async (req, res) => {
  try {
    const userDoc = await admin.firestore().collection('users').doc(req.user.uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.status(200).json(userDoc.data());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
