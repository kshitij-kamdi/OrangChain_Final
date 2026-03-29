import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCo5VIWIzJ6J1NPcq5Q3AWpmnY2k0EIXj0",
  authDomain: "orange-chain.firebaseapp.com",
  projectId: "orange-chain",
  storageBucket: "orange-chain.firebasestorage.app",
  messagingSenderId: "690949078694",
  appId: "1:690949078694:web:2a6fc1037d3689c6923e67",
  measurementId: "G-2MPBCM77DF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
