import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDDfIjxZ4uruKJ9Ttt6iT5FUrwWO5ktjjQ",
  authDomain: "treasury-class.firebaseapp.com",
  projectId: "treasury-class",
  storageBucket: "treasury-class.firebasestorage.app",
  messagingSenderId: "674066831363",
  appId: "1:674066831363:web:b1db286fc038c1b4425636"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
