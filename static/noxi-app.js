
// ==================== FIREBASE IMPORTS ====================

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";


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


// ==================== INITIALIZE FIREBASE ====================

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);


// ==================== DOM ELEMENTS ====================

const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");

const recentChatsList = document.getElementById("recentChatsList");

const shortNotesBtn = document.getElementById("shortNotesBtn");
const shortNotesModal = document.getElementById("shortNotesModal");
const shortNotesInput = document.getElementById("shortNotesInput");
const cancelShortNotesBtn = document.getElementById("cancelShortNotesBtn");
const generateShortNotesBtn = document.getElementById("generateShortNotesBtn");

const chatActionOverlay = document.getElementById("chatActionOverlay");
const chatActionIcon = document.getElementById("chatActionIcon");
const chatActionTitle = document.getElementById("chatActionTitle");
const chatActionText = document.getElementById("chatActionText");
const chatActionInput = document.getElementById("chatActionInput");
const chatActionCancel = document.getElementById("chatActionCancel");
const chatActionConfirm = document.getElementById("chatActionConfirm");

const noxiSidebar = document.getElementById("noxiSidebar");
const openSidebarBtn = document.getElementById("openSidebarBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

const logoutBtn = document.getElementById("logoutBtn");


// ==================== CURRENT USER ====================

let currentUser = null;
let userStoragePrefix = "";
let currentChatId = null;
let enterToSendEnabled = true;

// ==================== BACKEND URL ====================

const API_URL = "https://noxi-backend-y813.onrender.com";


// ==================== FIREBASE AUTH CHECK ====================

onAuthStateChanged(auth, (user) => {

    if (!user) {
        window.location.href = "/noxi-login";
        return;
    }

    currentUser = user;
    userStoragePrefix = "noxi_" + user.uid + "_";

    currentChatId =
        localStorage.getItem(userStoragePrefix + "currentChatId") || null;

        loadChatHistory();
        normalizeSavedChats();
        loadRecentChats();
        renderPinnedChats();

    const userEmail = document.getElementById("userEmail");

    if (userEmail) {
        userEmail.textContent = user.email || "User";
    }

    console.log("Noxi AI started");

});


// ==================== CHAT HISTORY ====================

function loadChatHistory() {

    if (!userStoragePrefix || !chatMessages) return;

    const savedChatHistory = localStorage.getItem(
        userStoragePrefix + "chatHistory"
    );

    if (savedChatHistory) {
        chatMessages.innerHTML = savedChatHistory;
        scrollChatToBottom();
    }

}


function saveChatHistory() {

    if (!userStoragePrefix || !chatMessages) return;

    localStorage.setItem(
        userStoragePrefix + "chatHistory",
        chatMessages.innerHTML
    );

}


// ==================== SAVED CHATS STORAGE ====================

function getSavedChats() {

    if (!userStoragePrefix) return [];

    try {

        return JSON.parse(
            localStorage.getItem(userStoragePrefix + "savedChats") || "[]"
        );

    } catch (error) {

        console.error("Saved Chats Error:", error);
        return [];

    }

}


function setSavedChats(chats) {

    if (!userStoragePrefix) return;

    localStorage.setItem(
        userStoragePrefix + "savedChats",
        JSON.stringify(chats)
    );

}


// ==================== UNIQUE CHAT ID ====================

function createChatId() {

    return Date.now().toString() + "-" +
        Math.random().toString(36).substring(2, 8);

}


// ==================== NORMALIZE OLD CHATS ====================

function normalizeSavedChats() {

    const chats = getSavedChats();
    let changed = false;

    chats.forEach(chat => {

        if (!chat.id) {
            chat.id = createChatId();
            changed = true;
        }

        if (typeof chat.active !== "boolean") {
            chat.active = false;
            changed = true;
        }

        // Old chats ke liye default pin status
        if (typeof chat.pinned !== "boolean") {
            chat.pinned = false;
            changed = true;
        }

    });

    if (!currentChatId) {

        const activeChat = chats.find(chat => chat.active);

        if (activeChat) {

            currentChatId = activeChat.id;

            localStorage.setItem(
                userStoragePrefix + "currentChatId",
                currentChatId
            );

        }

    }

    if (changed) setSavedChats(chats);

}

// ==================== SAVE CURRENT CHAT ====================

function saveCurrentChatToSidebar() {

    if (!chatMessages || !userStoragePrefix) return;

    const messages = chatMessages.innerHTML.trim();

    if (!messages) return;

    const chats = getSavedChats();

    if (!currentChatId) {

        currentChatId = createChatId();

        localStorage.setItem(
            userStoragePrefix + "currentChatId",
            currentChatId
        );

    }

    const firstUserMessage =
        chatMessages.querySelector(".user-message");

    const firstExistingChat = chats.find(
        chat => chat.id === currentChatId
    );

    const chatTitle = firstExistingChat?.title ||
        (firstUserMessage
            ? firstUserMessage.textContent
                .replace("You: ", "")
                .trim()
                .slice(0, 35)
            : "New Chat");

    chats.forEach(chat => {
        chat.active = chat.id === currentChatId;
    });

    const index = chats.findIndex(
        chat => chat.id === currentChatId
    );

    const chatData = {
        id: currentChatId,
        title: chatTitle,
        messages: messages,
        date: new Date().toLocaleString(),
        active: true
    };

    if (index !== -1) {
        chats[index] = {
            ...chats[index],
            ...chatData
        };
    } else {
        chats.unshift(chatData);
    }

    setSavedChats(chats);
    loadRecentChats();

}


// ==================== FORMAT NOXI REPLY ====================

function formatNoxiReply(text) {

    text = String(text || "");

    text = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    text = text.replace(/^### (.*)$/gm, "<h3>$1</h3>");
    text = text.replace(/^## (.*)$/gm, "<h2>$1</h2>");
    text = text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

    text = text.replace(/^[-•] (.*)$/gm, "<li>$1</li>");

    text = text.replace(
        /(<li>.*<\/li>)/gs,
        "<ul>$1</ul>"
    );

    text = text.replace(/\n/g, "<br>");

    return text;

}


// ==================== AUTO SCROLL ====================

function scrollChatToBottom() {

    if (!chatMessages) return;

    requestAnimationFrame(() => {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    });

}


// ==================== TYPING INDICATOR ====================

function createTypingIndicator(label = "") {

    const typing = document.createElement("p");

    typing.className = "noxi-message typing-message";

    typing.innerHTML = `
        ${label ? `<span class="typing-label">${label}</span>` : ""}
        <span class="typing-dots">
            <span></span>
            <span></span>
            <span></span>
        </span>
    `;

    return typing;

}


// ==================== ADD NOXI MESSAGE ====================

function addNoxiMessage(text) {

    const reply = document.createElement("p");

    reply.className = "noxi-message";
    reply.innerHTML = "Noxi: " + formatNoxiReply(text);

    chatMessages.appendChild(reply);

    return reply;

}


// ==================== BACKEND REQUEST ====================

async function askNoxi(message) {

    const response = await fetch(API_URL + "/ask", {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({ message })

    });

    if (!response.ok) {
        throw new Error("Backend response error");
    }

    const data = await response.json();

    if (!data.reply) {
        throw new Error("Empty backend reply");
    }

    return data.reply;

}


// ==================== EXPLAIN UNTIL IT CLICKS ====================

function addExplanationButton(originalMessage) {

    const button = document.createElement("button");

    button.textContent = "🧠 I didn't get it";
    button.className = "click-understand-btn";
    button.type = "button";

    let modeIndex = 0;

    const modes = [

        {
            prompt: "Re-explain the same concept in extremely simple language for a beginner student. Do not repeat the previous explanation word-for-word. Make it easier to understand.",
            button: "💡 Give me an example"
        },

        {
            prompt: "Explain the same concept using a very simple real-life example. Clearly connect the example to the concept.",
            button: "🧠 Give me an analogy"
        },

        {
            prompt: "Explain the same concept using an easy analogy that a student can remember.",
            button: "📌 Explain step by step"
        },

        {
            prompt: "Explain the same concept step by step. Keep every step short, clear and easy for a student.",
            button: "🔄 Explain simply again"
        }

    ];

    button.addEventListener("click", async function () {

        const mode = modes[modeIndex % modes.length];
        modeIndex++;

        const typing = createTypingIndicator();

        chatMessages.appendChild(typing);
        scrollChatToBottom();

        try {

            const reply = await askNoxi(
                mode.prompt +
                "\n\nThe student originally asked:\n" +
                originalMessage
            );

            typing.remove();

            addNoxiMessage(reply);

            button.textContent = mode.button;

            saveChatHistory();
            saveCurrentChatToSidebar();

            scrollChatToBottom();

        } catch (error) {

            console.error("Explanation Error:", error);

            typing.remove();

            addNoxiMessage("Explanation load nahi ho payi.");

            scrollChatToBottom();
            saveChatHistory();

        }

    });

    chatMessages.appendChild(button);

}


// ==================== SEND MESSAGE ====================

if (sendBtn && userInput && chatMessages) {

    sendBtn.addEventListener("click", async function () {

        const message = userInput.value.trim();

        if (!message || !userStoragePrefix) return;

        const userMessage = document.createElement("p");

        userMessage.className = "user-message";
        userMessage.textContent = "You: " + message;

        chatMessages.appendChild(userMessage);

        userInput.value = "";

        const typing = createTypingIndicator();

        chatMessages.appendChild(typing);

        scrollChatToBottom();
        saveChatHistory();

        try {

            const reply = await askNoxi(message);

            typing.remove();

            addNoxiMessage(reply);

            addExplanationButton(message);

            scrollChatToBottom();

            saveChatHistory();
            saveCurrentChatToSidebar();

        } catch (error) {

            console.error("Backend Error:", error);

            typing.remove();

            addNoxiMessage("Backend se connection nahi ho paya.");

            scrollChatToBottom();
            saveChatHistory();

        }

    });


    userInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter" && enterToSendEnabled) {
            event.preventDefault();
            sendBtn.click();
        }

    });

}


// ==================== LIBRARY STORAGE ====================

function getLibraryData() {

    if (!userStoragePrefix) return [];

    try {

        return JSON.parse(
            localStorage.getItem(userStoragePrefix + "libraryItems") || "[]"
        );

    } catch (error) {

        console.error("Library Read Error:", error);
        return [];

    }

}


function setLibraryData(items) {

    if (!userStoragePrefix) return;

    localStorage.setItem(
        userStoragePrefix + "libraryItems",
        JSON.stringify(items)
    );

}


// ==================== SAVE ITEM TO LIBRARY ====================

function saveItemToLibrary(item) {

    if (!userStoragePrefix) {
        alert("Please wait until your account loads.");
        return false;
    }

    const items = getLibraryData();

    items.unshift({
        id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
        title: item.title || "Untitled",
        content: item.content || "",
        type: item.type,
        date: new Date().toLocaleString()
    });

    setLibraryData(items);

    return true;

}


// ==================== SHORT NOTES POPUP ====================

function openShortNotesPopup() {

    if (!shortNotesModal || !shortNotesInput) return;

    shortNotesModal.style.display = "flex";
    shortNotesInput.focus();

}


if (shortNotesBtn) {
    shortNotesBtn.addEventListener("click", openShortNotesPopup);
}


const sidebarShortNotesBtn =
    document.getElementById("sidebarShortNotesBtn");

if (sidebarShortNotesBtn) {

    sidebarShortNotesBtn.addEventListener("click", function () {

        openShortNotesPopup();
        closeSidebar();

    });

}


if (cancelShortNotesBtn) {

    cancelShortNotesBtn.addEventListener("click", function () {

        shortNotesModal.style.display = "none";

    });

}


// ==================== GENERATE SHORT NOTES ====================

if (generateShortNotesBtn) {

    generateShortNotesBtn.addEventListener("click", async function () {

        const text = shortNotesInput.value.trim();

        if (!text || !userStoragePrefix) return;

        shortNotesModal.style.display = "none";

        const userMessage = document.createElement("p");

        userMessage.className = "user-message";
        userMessage.textContent = "You: Make short notes";

        chatMessages.appendChild(userMessage);

        const typing = createTypingIndicator("Making short notes");

        chatMessages.appendChild(typing);

        scrollChatToBottom();

        try {

            const response = await fetch(API_URL + "/short-notes", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ text })

            });

            if (!response.ok) {
                throw new Error("Short notes request failed");
            }

            const data = await response.json();

            if (!data.reply) {
                throw new Error("Empty short notes reply");
            }

            typing.remove();

            addNoxiMessage(data.reply);

            // ==================== SAVE SHORT NOTES BUTTON ====================

            const saveShortNoteBtn = document.createElement("button");

            saveShortNoteBtn.textContent = "☆ Save to Library";
            saveShortNoteBtn.className = "save-short-note-btn";
            saveShortNoteBtn.type = "button";

            saveShortNoteBtn.style.cssText = `
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                position: relative;
                z-index: 10;
                margin: 12px;
                padding: 10px 18px;
                color: white;
                background: #7657e8;
                border: 1px solid #a78bfa;
                border-radius: 9px;
                cursor: pointer;
            `;

            saveShortNoteBtn.addEventListener("click", function () {

                const saved = saveItemToLibrary({

                    title: text.slice(0, 40) || "Short Notes",
                    content: data.reply,
                    type: "short"

                });

                if (!saved) return;

                saveShortNoteBtn.textContent = "✓ Saved";
                saveShortNoteBtn.disabled = true;

            });

            chatMessages.appendChild(saveShortNoteBtn);

            scrollChatToBottom();

            saveChatHistory();
            saveCurrentChatToSidebar();

        } catch (error) {

            console.error("Short Notes Error:", error);

            typing.remove();

            addNoxiMessage("Short notes banane me problem hui.");

            scrollChatToBottom();
            saveChatHistory();

        }

    });

}


// ==================== CHAT ACTION POPUP ====================

let chatActionMode = null;
let chatActionChatId = null;


function openChatActionPopup(mode, chat) {

    if (!chatActionOverlay) return;

    chatActionMode = mode;
    chatActionChatId = chat.id;

    if (mode === "rename") {

        chatActionIcon.textContent = "✏️";
        chatActionTitle.textContent = "Rename Chat";
        chatActionText.textContent = "Enter a new name for this chat.";

        chatActionInput.value = chat.title || "New Chat";
        chatActionInput.style.display = "block";

        chatActionConfirm.textContent = "Rename";
        chatActionConfirm.classList.remove("delete-action");

    }

    if (mode === "delete") {

        chatActionIcon.textContent = "🗑️";
        chatActionTitle.textContent = "Delete Chat";
        chatActionText.textContent = "Are you sure you want to delete this chat?";

        chatActionInput.value = "";
        chatActionInput.style.display = "none";

        chatActionConfirm.textContent = "Delete";
        chatActionConfirm.classList.add("delete-action");

    }

    chatActionOverlay.style.display = "flex";

    if (mode === "rename") {
        chatActionInput.focus();
        chatActionInput.select();
    }

}


function closeChatActionPopup() {

    if (chatActionOverlay) {
        chatActionOverlay.style.display = "none";
    }

    chatActionMode = null;
    chatActionChatId = null;

}


if (chatActionCancel) {

    chatActionCancel.addEventListener("click", closeChatActionPopup);

}


if (chatActionConfirm) {

    chatActionConfirm.addEventListener("click", function () {

        const chats = getSavedChats();

        const targetChat = chats.find(
            chat => chat.id === chatActionChatId
        );

        if (!targetChat) {
            closeChatActionPopup();
            return;
        }

        if (chatActionMode === "rename") {

            const newTitle = chatActionInput.value.trim();

            if (!newTitle) {
                chatActionInput.focus();
                return;
            }

            targetChat.title = newTitle;

        }

        if (chatActionMode === "delete") {

            const index = chats.findIndex(
                chat => chat.id === chatActionChatId
            );

            if (index !== -1) {
                chats.splice(index, 1);
            }

            if (chatActionChatId === currentChatId) {

                currentChatId = null;

                localStorage.removeItem(
                    userStoragePrefix + "currentChatId"
                );

                localStorage.removeItem(
                    userStoragePrefix + "chatHistory"
                );

                chatMessages.innerHTML = "";

            }

        }

        chats.forEach(chat => {
            chat.active = chat.id === currentChatId;
        });

        setSavedChats(chats);

        closeChatActionPopup();
        loadRecentChats();

    });

}


if (chatActionInput) {

    chatActionInput.addEventListener("keydown", function (event) {

        if (event.key === "Enter" && chatActionMode === "rename") {
            event.preventDefault();
            chatActionConfirm.click();
        }

        if (event.key === "Escape") {
            closeChatActionPopup();
        }

    });

}


if (chatActionOverlay) {

    chatActionOverlay.addEventListener("click", function (event) {

        if (event.target === chatActionOverlay) {
            closeChatActionPopup();
        }

    });

}

// ==================== PINNED CHATS ====================

const pinnedChatsList = document.getElementById("pinnedChatsList");


function renderPinnedChats() {

    if (!pinnedChatsList) return;

    pinnedChatsList.innerHTML = "";

    const pinnedChats = getSavedChats().filter(chat => chat.pinned);

    if (pinnedChats.length === 0) {

        pinnedChatsList.innerHTML = `
            <div class="sidebar-empty-text">
                Your pinned chats will appear here
            </div>
        `;

        return;

    }

    pinnedChats.forEach(chat => {

        const item = document.createElement("div");
        item.className = "recent-chat-item pinned-chat-item";

        if (chat.id === currentChatId) {
            item.classList.add("active-chat");
        }

        const title = document.createElement("div");
        title.className = "recent-chat-title";
        title.textContent = "⌖ " + (chat.title || "New Chat");

        const unpinBtn = document.createElement("button");
        unpinBtn.type = "button";
        unpinBtn.className = "chat-options-btn pinned-unpin-btn";
        unpinBtn.textContent = "⋮";
        unpinBtn.title = "Unpin chat";

        unpinBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            const chats = getSavedChats();
            const target = chats.find(saved => saved.id === chat.id);

            if (!target) return;

            target.pinned = false;

            setSavedChats(chats);

            loadRecentChats();

        });

        item.appendChild(title);
        item.appendChild(unpinBtn);

        item.addEventListener("click", async function () {

            currentChatId = chat.id;

            localStorage.setItem(
                userStoragePrefix + "currentChatId",
                currentChatId
            );

            const chats = getSavedChats();

            chats.forEach(saved => {
                saved.active = saved.id === currentChatId;
            });

            setSavedChats(chats);

            chatMessages.innerHTML = chat.messages || "";

            saveChatHistory();
            scrollChatToBottom();

            const backendMessages = [];

            chatMessages.querySelectorAll("p").forEach(element => {

                const messageText = element.textContent.trim();

                if (messageText.startsWith("You: ")) {

                    backendMessages.push({
                        role: "user",
                        text: messageText.replace("You: ", "")
                    });

                } else if (messageText.startsWith("Noxi: ")) {

                    backendMessages.push({
                        role: "model",
                        text: messageText.replace("Noxi: ", "")
                    });

                }

            });

            try {

                await fetch(API_URL + "/load-chat", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        messages: backendMessages
                    })

                });

            } catch (error) {

                console.error("Pinned Chat Load Error:", error);

            }

            loadRecentChats();
            closeSidebar();

        });

        pinnedChatsList.appendChild(item);

    });

}

// ==================== LOAD RECENT CHATS ====================

function loadRecentChats() {

    if (!recentChatsList) return;

    recentChatsList.innerHTML = "";

    const chats = getSavedChats();

    if (chats.length === 0) {

        recentChatsList.innerHTML =
            "<p style='color:#718092;font-size:12px;'>No recent chats</p>";
    
        renderPinnedChats();
        return;
    
    }

    chats.forEach(chat => {

        const chatItem = document.createElement("div");

        chatItem.className = "recent-chat-item";

        if (chat.id === currentChatId) {
            chatItem.classList.add("active-chat");
        }

        const title = document.createElement("div");
        title.className = "recent-chat-title";
        title.textContent = chat.title || "New Chat";

        const date = document.createElement("div");
        date.className = "recent-chat-date";
        date.textContent = chat.date || "";

        chatItem.appendChild(title);
        chatItem.appendChild(date);


        // ==================== OPTIONS MENU ====================

        const optionsWrapper = document.createElement("div");
        optionsWrapper.className = "chat-options-wrapper";

        const optionsBtn = document.createElement("button");
        optionsBtn.type = "button";
        optionsBtn.className = "chat-options-btn";
        optionsBtn.textContent = "⋮";

        const optionsMenu = document.createElement("div");
        optionsMenu.className = "chat-options-menu";
        optionsMenu.style.display = "none";

        const renameBtn = document.createElement("button");
        renameBtn.type = "button";
        renameBtn.className = "chat-option-btn";
        renameBtn.textContent = "✏️ Rename";

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "chat-option-btn delete-option";
        deleteBtn.textContent = "🗑️ Delete";

        // ==================== PIN / UNPIN BUTTON ====================

const pinBtn = document.createElement("button");

pinBtn.type = "button";
pinBtn.className = "chat-option-btn";
pinBtn.textContent = chat.pinned ? "⌖ Unpin Chat" : "⌖ Pin Chat";

pinBtn.addEventListener("click", function (event) {

    event.stopPropagation();

    const chats = getSavedChats();
    const target = chats.find(saved => saved.id === chat.id);

    if (!target) return;

    target.pinned = !target.pinned;

    setSavedChats(chats);

    loadRecentChats();

});

        renameBtn.addEventListener("click", function (event) {

            event.stopPropagation();
            optionsMenu.style.display = "none";

            openChatActionPopup("rename", chat);

        });

        deleteBtn.addEventListener("click", function (event) {

            event.stopPropagation();
            optionsMenu.style.display = "none";

            openChatActionPopup("delete", chat);

        });

        optionsBtn.addEventListener("click", function (event) {

            event.stopPropagation();

            document.querySelectorAll(".chat-options-menu").forEach(menu => {
                if (menu !== optionsMenu) menu.style.display = "none";
            });

            optionsMenu.style.display =
                optionsMenu.style.display === "block" ? "none" : "block";

        });

        optionsMenu.appendChild(renameBtn);
        optionsMenu.appendChild(pinBtn);
        optionsMenu.appendChild(deleteBtn);

        optionsWrapper.appendChild(optionsBtn);
        optionsWrapper.appendChild(optionsMenu);

        chatItem.appendChild(optionsWrapper);


        // ==================== OPEN CHAT ====================

        chatItem.addEventListener("click", async function (event) {

            if (event.target.closest(".chat-options-wrapper")) return;

            currentChatId = chat.id;

            localStorage.setItem(
                userStoragePrefix + "currentChatId",
                currentChatId
            );

            const allChats = getSavedChats();

            allChats.forEach(savedChat => {
                savedChat.active = savedChat.id === currentChatId;
            });

            setSavedChats(allChats);

            chatMessages.innerHTML = chat.messages || "";

            saveChatHistory();
            scrollChatToBottom();

            const backendMessages = [];

            chatMessages.querySelectorAll("p").forEach(element => {

                const messageText = element.textContent.trim();

                if (messageText.startsWith("You: ")) {

                    backendMessages.push({
                        role: "user",
                        text: messageText.replace("You: ", "")
                    });

                } else if (messageText.startsWith("Noxi: ")) {

                    backendMessages.push({
                        role: "model",
                        text: messageText.replace("Noxi: ", "")
                    });

                }

            });

            try {

                const response = await fetch(API_URL + "/load-chat", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        messages: backendMessages
                    })

                });

                if (!response.ok) {
                    throw new Error("Chat memory load failed");
                }

                const data = await response.json();

                console.log("Chat memory loaded:", data.reply);

            } catch (error) {

                console.error("Load Chat Error:", error);

            }

            loadRecentChats();

        });

        recentChatsList.appendChild(chatItem);

    });
    renderPinnedChats();

}


// ==================== CLOSE MENUS OUTSIDE CLICK ====================

document.addEventListener("click", function () {

    document.querySelectorAll(".chat-options-menu").forEach(menu => {
        menu.style.display = "none";
    });

});


// ==================== NEW CHAT ====================

const newChatBtn = document.getElementById("sidebarNewChatBtn");

if (newChatBtn) {

    newChatBtn.addEventListener("click", async function () {

        if (!confirm("Start a new chat? Current conversation will be cleared.")) {
            return;
        }

        if (chatMessages.innerHTML.trim() !== "") {
            saveCurrentChatToSidebar();
        }

        currentChatId = null;

        localStorage.removeItem(
            userStoragePrefix + "currentChatId"
        );

        const chats = getSavedChats();

        chats.forEach(chat => {
            chat.active = false;
        });

        setSavedChats(chats);

        chatMessages.innerHTML = "";

        localStorage.removeItem(
            userStoragePrefix + "chatHistory"
        );

        loadRecentChats();

        closeSidebar();

        try {

            await fetch(API_URL + "/new-chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                }
            });

        } catch (error) {

            console.error("New Chat Error:", error);

        }

    });

}


// ==================== SIDEBAR ====================

function openSidebar() {

    if (noxiSidebar) noxiSidebar.classList.add("open");
    if (sidebarOverlay) sidebarOverlay.classList.add("open");

}


function closeSidebar() {

    if (noxiSidebar) noxiSidebar.classList.remove("open");
    if (sidebarOverlay) sidebarOverlay.classList.remove("open");

}


if (openSidebarBtn) {
    openSidebarBtn.addEventListener("click", openSidebar);
}

if (closeSidebarBtn) {
    closeSidebarBtn.addEventListener("click", closeSidebar);
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener("click", closeSidebar);
}


document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeSidebar();
    }

});


// ==================== LIBRARY ELEMENTS ====================

const libraryBtn = document.getElementById("libraryBtn");
const libraryModal = document.getElementById("libraryModal");
const closeLibraryBtn = document.getElementById("closeLibraryBtn");

const myNotesTab = document.getElementById("myNotesTab");
const shortNotesTab = document.getElementById("shortNotesTab");

const myNotesPanel = document.getElementById("myNotesPanel");
const libraryItemsContainer = document.getElementById("libraryItems");

const libraryNoteTitle = document.getElementById("libraryNoteTitle");
const libraryNoteContent = document.getElementById("libraryNoteContent");
const saveLibraryNoteBtn = document.getElementById("saveLibraryNoteBtn");

let currentLibraryTab = "notes";


// ==================== OPEN LIBRARY ====================

if (libraryBtn && libraryModal) {

    libraryBtn.addEventListener("click", function () {

        libraryModal.classList.remove("hidden");
        showLibraryTab("notes");

    });

}


// ==================== CLOSE LIBRARY ====================

if (closeLibraryBtn && libraryModal) {

    closeLibraryBtn.addEventListener("click", function () {
        libraryModal.classList.add("hidden");
    });

}


// ==================== LIBRARY TAB SWITCHING ====================

function showLibraryTab(tab) {

    currentLibraryTab = tab;

    if (myNotesTab) {
        myNotesTab.classList.toggle("active", tab === "notes");
    }

    if (shortNotesTab) {
        shortNotesTab.classList.toggle("active", tab === "short");
    }

    if (myNotesPanel) {
        myNotesPanel.style.display = tab === "notes" ? "block" : "none";
    }

    renderLibraryItems();

}


if (myNotesTab) {
    myNotesTab.addEventListener("click", () => showLibraryTab("notes"));
}

if (shortNotesTab) {
    shortNotesTab.addEventListener("click", () => showLibraryTab("short"));
}


// ==================== SAVE NORMAL NOTE ====================

if (saveLibraryNoteBtn) {

    saveLibraryNoteBtn.addEventListener("click", function () {

        const title = libraryNoteTitle.value.trim();
        const content = libraryNoteContent.value.trim();

        if (!title || !content) {
            alert("Please enter note title and content.");
            return;
        }

        const saved = saveItemToLibrary({
            title,
            content,
            type: "notes"
        });

        if (!saved) return;

        libraryNoteTitle.value = "";
        libraryNoteContent.value = "";

        renderLibraryItems();

        alert("Note saved to Library!");

    });

}


// ==================== RENDER LIBRARY ITEMS ====================

function renderLibraryItems() {

    if (!libraryItemsContainer) return;

    libraryItemsContainer.innerHTML = "";

    const items = getLibraryData().filter(item => {
        return item.type === currentLibraryTab;
    });

    if (items.length === 0) {

        libraryItemsContainer.textContent =
            currentLibraryTab === "notes"
                ? "No saved notes yet."
                : "No saved short notes yet.";

        return;

    }

    items.forEach(item => {

        const card = document.createElement("div");
        card.className = "library-item";

        const heading = document.createElement("h3");
        heading.textContent = item.title || "Untitled";

        const date = document.createElement("small");
        date.textContent = item.date || "";

        const viewBtn = document.createElement("button");
        viewBtn.type = "button";
        viewBtn.textContent = "View";

        viewBtn.addEventListener("click", function () {
            alert((item.title || "Untitled") + "\n\n" + (item.content || ""));
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-library-item";

        deleteBtn.addEventListener("click", function () {

            if (!confirm("Delete this saved item?")) return;

            const updatedItems = getLibraryData().filter(savedItem => {
                return savedItem.id !== item.id;
            });

            setLibraryData(updatedItems);
            renderLibraryItems();

        });

        card.appendChild(heading);
        card.appendChild(date);
        card.appendChild(viewBtn);
        card.appendChild(deleteBtn);

        libraryItemsContainer.appendChild(card);

    });

}


// ==================== LOGOUT ====================

if (logoutBtn) {

    // Button ko visible rakhna
    logoutBtn.style.setProperty("display", "inline-flex", "important");
    logoutBtn.style.setProperty("visibility", "visible", "important");
    logoutBtn.style.setProperty("opacity", "1", "important");

    logoutBtn.title = "Logout";
    logoutBtn.setAttribute("aria-label", "Logout");

    logoutBtn.addEventListener("click", async function () {

        if (!currentUser) {
            alert("Account abhi load nahi hua. Dobara try karo.");
            return;
        }

        const confirmed = confirm("Are you sure you want to logout?");

        if (!confirmed) return;

        try {

            logoutBtn.disabled = true;
            logoutBtn.textContent = "…";

            await signOut(auth);

            window.location.replace("/noxi-login");

        } catch (error) {

            console.error("Logout Error:", error);

            logoutBtn.disabled = false;
            logoutBtn.textContent = "↗";

            alert("Logout nahi ho paya. Dobara try karo.");

        }

    });

}

// ==================== END NOXI APP ====================

console.log("Noxi App JS Loaded");


// =========================================================
// NOXI SETTINGS + HELP + PROJECTS — FIXED
// =========================================================

// ==================== MODAL HELPERS ====================

function openNoxiModal(modal) {
    if (!modal) return;
    modal.classList.remove("hidden");
    modal.style.display = "flex";
}

function closeNoxiModal(modal) {
    if (!modal) return;
    modal.classList.add("hidden");
    modal.style.display = "none";
}


// ==================== SETTINGS ELEMENTS ====================

const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");

const themeSelect = document.getElementById("themeSelect");
const enterToSendToggle = document.getElementById("enterToSendToggle");

const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const resetSettingsBtn = document.getElementById("resetSettingsBtn");


// ==================== HELP ELEMENTS ====================

const helpBtn = document.getElementById("helpBtn");
const helpModal = document.getElementById("helpModal");
const closeHelpBtn = document.getElementById("closeHelpBtn");


// ==================== PROJECT ELEMENTS ====================

const addProjectBtn = document.getElementById("addProjectBtn");
const projectComingSoonModal =
    document.getElementById("projectComingSoonModal");

const closeProjectModalBtn =
    document.getElementById("closeProjectModalBtn");

const projectGotItBtn =
    document.getElementById("projectGotItBtn");


// ==================== SETTINGS STORAGE ====================

function getNoxiSettings() {
    if (!userStoragePrefix) return {};

    try {
        return JSON.parse(
            localStorage.getItem(userStoragePrefix + "settings") || "{}"
        );
    } catch (error) {
        console.error("Settings Error:", error);
        return {};
    }
}


// ==================== APPLY SETTINGS ====================

function applyNoxiSettings(settings) {

    const theme = settings.theme || "dark";

    document.documentElement.dataset.theme = theme;

    document.body.classList.toggle(
        "light-theme",
        theme === "light"
    );

    enterToSendEnabled = settings.enterToSend !== false;

    if (themeSelect) themeSelect.value = theme;

    if (enterToSendToggle) {
        enterToSendToggle.checked = enterToSendEnabled;
    }
}


// ==================== LOAD SETTINGS ====================

function loadNoxiSettings() {
    applyNoxiSettings(getNoxiSettings());
}


// ==================== OPEN SETTINGS ====================

if (settingsBtn) {
    settingsBtn.addEventListener("click", function () {
        closeSidebar();
        loadNoxiSettings();
        openNoxiModal(settingsModal);
    });
}


// ==================== CLOSE SETTINGS ====================

if (closeSettingsBtn) {
    closeSettingsBtn.addEventListener("click", function () {
        closeNoxiModal(settingsModal);
    });
}


// ==================== SAVE SETTINGS ====================

if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener("click", function () {

        if (!userStoragePrefix) return;

        const settings = {
            theme: themeSelect ? themeSelect.value : "dark",
            enterToSend: enterToSendToggle
                ? enterToSendToggle.checked
                : true
        };

        localStorage.setItem(
            userStoragePrefix + "settings",
            JSON.stringify(settings)
        );

        applyNoxiSettings(settings);
        closeNoxiModal(settingsModal);

        alert("Settings saved!");
    });
}


// ==================== RESET SETTINGS ====================

if (resetSettingsBtn) {
    resetSettingsBtn.addEventListener("click", function () {

        const defaults = {
            theme: "dark",
            enterToSend: true
        };

        localStorage.setItem(
            userStoragePrefix + "settings",
            JSON.stringify(defaults)
        );

        applyNoxiSettings(defaults);
        alert("Settings reset!");
    });
}


// ==================== HELP CENTER ====================

if (helpBtn) {
    helpBtn.addEventListener("click", function () {
        closeSidebar();
        openNoxiModal(helpModal);
    });
}

if (closeHelpBtn) {
    closeHelpBtn.addEventListener("click", function () {
        closeNoxiModal(helpModal);
    });
}


// ==================== PROJECTS COMING SOON ====================

if (addProjectBtn) {
    addProjectBtn.addEventListener("click", function () {
        closeSidebar();
        openNoxiModal(projectComingSoonModal);
    });
}

if (closeProjectModalBtn) {
    closeProjectModalBtn.addEventListener("click", function () {
        closeNoxiModal(projectComingSoonModal);
    });
}

if (projectGotItBtn) {
    projectGotItBtn.addEventListener("click", function () {
        closeNoxiModal(projectComingSoonModal);
    });
}


// ==================== BACKDROP CLICK ====================

[settingsModal, helpModal, projectComingSoonModal].forEach(modal => {

    if (!modal) return;

    modal.addEventListener("click", function (event) {
        if (event.target === modal) {
            closeNoxiModal(modal);
        }
    });

});


// ==================== ESCAPE KEY ====================

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        closeNoxiModal(settingsModal);
        closeNoxiModal(helpModal);
        closeNoxiModal(projectComingSoonModal);
    }

});


// ==================== LOAD USER SETTINGS ====================

onAuthStateChanged(auth, function (user) {
    if (user) loadNoxiSettings();
});

console.log("Noxi Settings, Help and Projects Fixed");
