import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyArrmsbpL9sJmH1Uop_QeBrlMJKzIBC0dk",
  authDomain: "my-vocab-5d849.firebaseapp.com",
  projectId: "my-vocab-5d849",
  storageBucket: "my-vocab-5d849.firebasestorage.app",
  messagingSenderId: "22651819261",
  appId: "1:22651819261:web:c0a5eeeb1677bcef265a94",
  measurementId: "G-ZY3ZHT0HCV"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);
