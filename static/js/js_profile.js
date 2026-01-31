const langToggle = document.getElementById('langToggle');

// 1. جلب اللغة المحفوظة
let currentLang = localStorage.getItem('lang') || 'ar';

function updateProfileLanguage() {
    // تحديث الكلاس والاتجاه
    document.body.className = currentLang;
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';

    // تبديل النصوص العادية
    document.querySelectorAll('[data-lang-ar]').forEach(el => {
        const newText = el.getAttribute(`data-lang-${currentLang}`);
        if (newText) el.textContent = newText;
    });


    document.querySelectorAll('[data-lang-ph-ar]').forEach(el => {
        const newPlaceholder = el.getAttribute(`data-lang-ph-${currentLang}`);
        if (newPlaceholder) el.placeholder = newPlaceholder;
    });
}


updateProfileLanguage();

// 3. عند الضغط على زر تغيير اللغة
langToggle.addEventListener('click', () => {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('lang', currentLang);
    updateProfileLanguage();
});

const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('user-input');
const widget = document.getElementById('ai-chat-widget');
const launcher = document.getElementById('chat-launcher');

function toggleChat() {
    if (widget.style.display === 'none' || widget.style.display === '') {
        widget.style.display = 'flex';
        launcher.style.display = 'none';
        if (chatMessages.children.length === 0) startChat();
    } else {
        widget.style.display = 'none';
        launcher.style.display = 'flex';
    }
}

async function startChat() {
    await fetch('/reset_chat', { method: 'POST' });
    sendMessageToServer("");
}

function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;
    appendMessage(text, 'user');
    chatInput.value = '';
    sendMessageToServer(text);
}

async function sendMessageToServer(msgText) {
    const loadingId = 'loading-' + Date.now();
    appendMessage('<i class="fas fa-ellipsis-h fa-pulse"></i>', 'bot', loadingId);
    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: msgText })
        });
        const data = await response.json();
        document.getElementById(loadingId).remove();


        appendMessage(data.reply, 'bot');

        if (data.action === 'download_options') showActionButtons();
    } catch (err) {
        document.getElementById(loadingId).innerText = currentLang === 'ar' ? "خطأ في الاتصال." : "Connection Error.";
    }
}

function appendMessage(text, sender, id = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender}`;
    if (id) msgDiv.id = id;
    msgDiv.innerHTML = text;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showActionButtons() {
    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.gap = '10px';
    container.style.marginTop = '10px';

    // نصوص الأزرار حسب اللغة الحالية
    const txtDownload = currentLang === 'ar' ? 'تحميل الـ CV' : 'Download CV';
    const txtApply = currentLang === 'ar' ? 'تقديم للشركات' : 'Apply to Jobs';
    const txtApplying = currentLang === 'ar' ? 'جاري التقديم...' : 'Applying...';

    const btnDownload = document.createElement('a');
    btnDownload.href = "/download_my_cv";
    btnDownload.style.cssText = "padding: 8px 15px; font-size: 0.9rem; text-decoration: none; background-color: #4caf50; color: #fff; border-radius: 50px;";
    btnDownload.innerHTML = `<i class="fas fa-download"></i> ${txtDownload}`;

    const btnApply = document.createElement('button');
    btnApply.style.cssText = "padding: 8px 15px; font-size: 0.9rem; color: #fff; border: none; border-radius: 50px; cursor: pointer; background-color: #ff9800;";
    btnApply.innerHTML = `<i class="fas fa-paper-plane"></i> ${txtApply}`;

    btnApply.onclick = async () => {
        appendMessage(txtApplying, 'bot');
        const res = await fetch('/apply_to_all', { method: 'POST' });
        const data = await res.json();
        appendMessage(data.message, 'bot');
    };

    container.appendChild(btnDownload);
    container.appendChild(btnApply);
    chatMessages.appendChild(container);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });