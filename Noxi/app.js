// ==================== NOXI START ====================

console.log("Noxi AI started");

// ==================== CHAT INPUT ====================

const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const chatMessages = document.getElementById("chatMessages");

sendBtn.addEventListener("click", function () {
    const message = userInput.value.trim();

    if (message === "") return;

    console.log("User:", message);

// ==================== SHOW USER MESSAGE ====================

const messageElement = document.createElement("p");

messageElement.textContent = "You: " + message;

chatMessages.appendChild(messageElement);

// ==================== SEND TO BACKEND ====================

fetch("http://127.0.0.1:5001/ask", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        message: message
    })
})
.then(response => response.json())
.then(data => {

    const noxiReply = document.createElement("p");

    noxiReply.textContent = "Noxi: " + data.reply;

    chatMessages.appendChild(noxiReply);

    saveChatHistory();
    loadRecentChats();
    saveCurrentChatToSidebar(); 

// ==================== SAVE CURRENT CHAT ====================


})
.catch(error => {

    console.error("Backend Error:", error);

    const noxiReply = document.createElement("p");

    noxiReply.textContent =
        "Noxi: Backend se connection nahi ho paya.";

    chatMessages.appendChild(noxiReply);
    scrollChatToBottom();

});

    userInput.value = "";
});

// ==================== AUTO SCROLL CHAT ====================

function scrollChatToBottom() {

    chatMessages.scrollTop = chatMessages.scrollHeight;

}

// ==================== END ====================