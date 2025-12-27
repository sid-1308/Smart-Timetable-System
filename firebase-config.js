const firebaseConfig = {
  apiKey: "AIzaSyCumSabaDmTJvh-3U6KlDKXlbC7BvFWnaA",
  authDomain: "smart-timetable-system-10e92.firebaseapp.com",
  projectId: "smart-timetable-system-10e92",
  storageBucket: "smart-timetable-system-10e92.firebasestorage.app",
  messagingSenderId: "235668460014",
  appId: "1:235668460014:web:88ec8022d1c5172a5b3eff",
  measurementId: "G-3LLNGZJYPG"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
