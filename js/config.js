/**
 * Firebase and Worker Configuration
 */

const CONFIG = {
    // 1. Cloudflare Worker Target
    WORKER_URL: "https://deluxbackup.sohelahammad.workers.dev/".replace(/\/$/, '') + '/',

    // 2. Firebase Configuration
    firebase: {
        apiKey: "AIzaSyDJpN--qYjGFSJExRNUig8BCzXaJJXh4J0",
        authDomain: "delux-telecom-27127.firebaseapp.com",
        databaseURL: "https://delux-telecom-27127-default-rtdb.asia-southeast1.firebasedatabase.app",
        projectId: "delux-telecom-27127",
        storageBucket: "delux-telecom-27127.firebasestorage.app",
        messagingSenderId: "782175478423",
        appId: "1:782175478423:web:e2965b43dced22f2d6ffd2",
        measurementId: "G-3NXB7GNG66"
    }
};

// Initialize Firebase
firebase.initializeApp(CONFIG.firebase);
const auth = firebase.auth();

/**
 * Persistence.LOCAL ব্যবহার করা হয়েছে যেন রিফ্রেশ করলে লগআউট না হয়।
 */
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
