// --- DATA MANAGEMENT ---
function getDonors() {
    return JSON.parse(localStorage.getItem('donors')) || [];
}

function updateDonors(donors) {
    localStorage.setItem('donors', JSON.stringify(donors));
}

function getRequests() {
    return JSON.parse(localStorage.getItem('emergencyRequests')) || [];
}

function saveRequest(request) {
    const reqs = getRequests();
    reqs.push(request);
    localStorage.setItem('emergencyRequests', JSON.stringify(reqs));
    showNotification('New Emergency Request submitted!');
}

function getChats() {
    return JSON.parse(localStorage.getItem('chatMessages')) || {};
}

// --- RECOVERY LOGIC ---
function calculateNextAvailable(dateStr) {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + 90);
    return date.toISOString();
}

function checkAvailability() {
    let donors = getDonors();
    let updated = false;
    const now = new Date();

    donors = donors.map(donor => {
        if (donor.status === 'Recovering' && donor.nextAvailableDate) {
            if (now >= new Date(donor.nextAvailableDate)) {
                donor.status = 'Available';
                updated = true;
                showNotification(`Donor ${donor.name} is now available again!`);
            }
        }
        return donor;
    });

    if (updated) updateDonors(donors);
}

// --- CORE ACTIONS ---
function markAsDonated(donorId) {
    const donors = getDonors();
    const donor = donors.find(d => d.id === donorId);
    if (!donor) return;

    const today = new Date().toISOString();
    donor.lastDonationDate = today;
    donor.nextAvailableDate = calculateNextAvailable(today);
    donor.status = 'Recovering';

    // Add to history
    if (!donor.history) donor.history = [];
    donor.history.push({ date: today, action: 'Donated' });

    updateDonors(donors);
    alert('Marked as donated! Recovery period started (90 days).');
    location.reload(); // Refresh to update UI
}

// --- CHAT SYSTEM ---
let currentChatDonorId = null;

function toggleChat(donorId) {
    const chatBox = document.getElementById('chat-container');
    const donor = getDonors().find(d => d.id === donorId);

    if (chatBox.style.display === 'flex' && currentChatDonorId === donorId) {
        chatBox.style.display = 'none';
        return;
    }

    currentChatDonorId = donorId;
    document.getElementById('chat-with-name').innerText = donor ? donor.name : 'Donor';
    chatBox.style.display = 'flex';
    loadChatHistory(donorId);
}

function loadChatHistory(donorId) {
    const chats = getChats();
    const history = chats[donorId] || [];
    const container = document.getElementById('chat-messages');
    container.innerHTML = '';
    history.forEach(msg => appendMessageUI(msg.text, msg.sender));
}

function sendMessage() {
    const input = document.getElementById('chat-input-field');
    const text = input.value.trim();
    if (!text || !currentChatDonorId) return;

    const chats = getChats();
    if (!chats[currentChatDonorId]) chats[currentChatDonorId] = [];

    const message = { sender: 'user', text, timestamp: new Date().toISOString() };
    chats[currentChatDonorId].push(message);
    localStorage.setItem('chatMessages', JSON.stringify(chats));

    appendMessageUI(text, 'user');
    input.value = '';

    // Simulated reply
    const donorIdToReply = currentChatDonorId;
    setTimeout(() => {
        const chats = getChats();
        if (!chats[donorIdToReply]) chats[donorIdToReply] = [];

        const reply = {
            sender: 'donor',
            text: 'Thank you for contacting me. I will respond as soon as possible.',
            timestamp: new Date().toISOString()
        };
        chats[donorIdToReply].push(reply);
        localStorage.setItem('chatMessages', JSON.stringify(chats));

        // Only append to UI if user is still chatting with THIS donor
        if (currentChatDonorId === donorIdToReply && document.getElementById('chat-container').style.display === 'flex') {
            appendMessageUI(reply.text, 'donor');
        }
    }, 1500);
}

function appendMessageUI(text, sender) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `message ${sender === 'user' ? 'sent' : 'received'}`;
    div.innerText = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

// --- NOTIFICATIONS ---
function showNotification(message) {
    const container = document.getElementById('notification-container') || createNotificationContainer();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function createNotificationContainer() {
    const div = document.createElement('div');
    div.id = 'notification-container';
    document.body.appendChild(div);
    return div;
}

// --- THEME & INITIALIZATION ---
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
}

document.addEventListener('DOMContentLoaded', () => {
    // Theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Availability Check
    checkAvailability();

    // Setup Chat UI HTML if not present
    if (!document.getElementById('chat-container')) {
        const chatHTML = `
            <div id="chat-container">
                <div class="chat-header">
                    <span id="chat-with-name">Chat</span>
                    <button onclick="document.getElementById('chat-container').style.display='none'" style="background:none; border:none; color:white; cursor:pointer;">&times;</button>
                </div>
                <div id="chat-messages" class="chat-messages"></div>
                <div class="chat-input">
                    <input type="text" id="chat-input-field" placeholder="Type a message...">
                    <button onclick="sendMessage()" class="btn btn-primary" style="padding: 0.5rem;">Send</button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', chatHTML);
    }
});
