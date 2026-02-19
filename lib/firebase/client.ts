import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBvgeZeOdkfETaq49f9xn-TW-IaYA2QMIY",
  authDomain: "jiwara-1f8e8.firebaseapp.com",
  projectId: "jiwara-1f8e8",
  storageBucket: "jiwara-1f8e8.firebasestorage.app",
  messagingSenderId: "1009946387193",
  appId: "1:1009946387193:web:e62fea56745496e991b828",
  measurementId: "G-38B43K3ZJX",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { app, auth, db, googleProvider, analytics };
