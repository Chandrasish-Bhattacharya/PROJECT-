import React, { useState } from 'react';
import axios from 'axios';
import { auth } from '../firebase'; // Import your Firebase config

const Auth = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        // Login logic
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const idToken = await userCredential.user.getIdToken();

        // Send token to backend
        const response = await axios.post('http://localhost:5000/api/auth/login', { idToken });
        console.log('User logged in:', response.data);
      } else {
        // Registration logic
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const response = await axios.post('http://localhost:5000/api/auth/register', {
          email,
          password,
          name
        });
        console.log('User registered:', response.data);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  return (
    <form onSubmit={handleAuthSubmit}>
      {!isLogin && (
        <div className="form-group">
          <label htmlFor="name">Full Name</label>
          <input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
      )}
      <div className="form-group">
        <label htmlFor="email">Email Address</label>
        <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </div>
      <div className="form-group">
        <label htmlFor="password">Password</label>
        <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </div>
      <button type="submit" className="cta-btn">{isLogin ? 'Login' : 'Sign Up'}</button>
      <button type="button" onClick={() => setIsLogin(!isLogin)}>
        {isLogin ? 'Create an account' : 'Already have an account?'}
      </button>
    </form>
  );
};

export default Auth;
