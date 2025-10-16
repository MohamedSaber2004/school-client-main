// firebase-messaging-sw.js
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

// Use the same Firebase config as the application (already initialized in main.ts).
firebase.initializeApp({
    apiKey: "AIzaSyAVs24nX-g4oJ73niZFgBK0lRQ8DKzbrss",
    authDomain: "chatdb-85e96.firebaseapp.com",
    databaseURL: "https://chatdb-85e96-default-rtdb.firebaseio.com",
    projectId: "chatdb-85e96",
    storageBucket: "chatdb-85e96.firebasestorage.app",
    messagingSenderId: "83886014919",
    appId: "1:83886014919:web:bdd6c3be505f7fb7b559e2",
    measurementId: "G-C01L1VJDE4"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    const notificationTitle = payload.notification?.title || 'Notification';
    const notificationOptions = {
        body: payload.notification?.body || '',
        icon: '/firebase-logo.png'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
});
