
 // =========================================================
 // NOTEX AUTHENTICATION
 // =========================================================

 import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";

import {
    getAuth,
    signOut,
    setPersistence,
    browserLocalPersistence,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

console.log("NOTEX AUTH FILE LOADED");


// ==================== FIREBASE CONFIG ====================

const firebaseConfig = {

    apiKey: "AIzaSyBJwpmz-jhUIjhGtppjMr5lpoHPPb3YAHI",

    authDomain: "noxi-fd090.firebaseapp.com",

    projectId: "noxi-fd090",

    storageBucket: "noxi-fd090.firebasestorage.app",

    messagingSenderId: "417528220149",

    appId: "1:417528220149:web:21125c4001b7a5257438bc",

    measurementId: "G-970WVZZ8GC"

};


// ==================== FIREBASE INITIALIZATION ====================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);


// ==================== PERSISTENT LOGIN ====================

setPersistence(auth, browserLocalPersistence)

.then(() => {

    console.log("NoteX persistence ready");

    onAuthStateChanged(auth, (user) => {

        console.log(
            "AUTH STATE:",
            user ? user.uid : "NO USER"
        );

        // ==================== LOGIN PROTECTION ====================

        if (!user && window.location.pathname === "/notex") {

            window.location.replace("/");

        }

        // ==================== LOGIN PAGE AUTO REDIRECT ====================

        if (user && window.location.pathname === "/") {

            window.location.replace("/notex");

        }

    });

})

.catch(error => {

    console.error("PERSISTENCE ERROR:", error);

});


// ==================== LOGOUT ====================

const logoutBtn = document.getElementById("notexLogoutBtn");

console.log("LOGOUT BUTTON:", logoutBtn);

if (logoutBtn) {

    logoutBtn.addEventListener("click", async function () {

        console.log("LOGOUT CLICKED");

        try {

            await signOut(auth);

            console.log("LOGOUT SUCCESS");

            window.location.replace("/");

        } catch (error) {

            console.error("LOGOUT ERROR:", error);

            alert("Logout failed: " + error.message);

        }

    });

}
