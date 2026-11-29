// Konfigurasi Firebase Web App RILIA
// Firebase Web API key bukan kredensial admin. Keamanan ditentukan oleh Rules.
const firebaseConfig = {
  apiKey: "AIzaSyBvCyee47KIXFcfYkAdpaKkLvW3F1uH1Wg",
  authDomain: "rilia-81b1d.firebaseapp.com",
  projectId: "rilia-81b1d",
  storageBucket: "rilia-81b1d.firebasestorage.app",
  messagingSenderId: "55328405329",
  appId: "1:55328405329:web:058193b36f0915a87dc570",
  measurementId: "G-GSQJYF2SFH"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();
