const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const admin = require('../config/firebase');
const { validateFirebaseIdToken } = require('../middleware/auth');

// Create reusable transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});

// Submit contact form
router.post('/submit', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    
    // Store in Firestore
    const contactRef = await admin.firestore().collection('contacts').add({
      name,
      email,
      subject,
      message,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'new'
    });

    // Send email notification
    const mailOptions = {
      from: `"SecureShield Contact" <${process.env.SMTP_FROM_EMAIL}>`,
      to: process.env.CONTACT_FORM_TO_EMAIL,
      subject: `New Contact Form Submission: ${subject}`,
      text: `
        Name: ${name}\n
        Email: ${email}\n
        Subject: ${subject}\n
        Message: ${message}
      `,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <p><strong>Message:</strong> ${message}</p>
      `
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      id: contactRef.id,
      message: 'Contact form submitted successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get contact submissions (protected)
router.get('/submissions', validateFirebaseIdToken, async (req, res) => {
  try {
    // Check if user is admin
    const userDoc = await admin.firestore().collection('users').doc(req.user.uid).get();
    if (!userDoc.data().isAdmin) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const snapshot = await admin.firestore().collection('contacts').get();
    const submissions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.status(200).json(submissions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
