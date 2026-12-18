import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB-3mrj9ca6Qg6waKuWIPR39Fd35Q-WOTM",
  authDomain: "badmynton-fbfb6.firebaseapp.com",
  projectId: "badmynton-fbfb6",
  storageBucket: "badmynton-fbfb6.firebasestorage.app",
  messagingSenderId: "858553863720",
  appId: "1:858553863720:web:3852bdd50f358af20baf1d",
  measurementId: "G-BXMHX7YWKR",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
