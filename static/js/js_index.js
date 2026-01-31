document.addEventListener('DOMContentLoaded', () => {
    // --- 1. إعدادات اللغة (Language Logic) ---
    const langToggleBtn = document.getElementById('langToggle');
    const body = document.body;
    let currentLang = localStorage.getItem('lang') || 'ar';

    const updateContent = () => {
        // تحديث كلاس الـ body واللغة والاتجاه
        body.className = currentLang;
        document.documentElement.setAttribute('lang', currentLang);
        document.documentElement.setAttribute('dir', (currentLang === 'ar' ? 'rtl' : 'ltr'));

        // تحديث متغيرات CSS للصور والخلفيات
        const htmlRoot = document.documentElement;
        if (currentLang === 'en') {
            htmlRoot.style.setProperty('--hero-bg-image', 'var(--hero-bg-image-en)');
            htmlRoot.style.setProperty('--hero-bg-position', 'center right');
            htmlRoot.style.setProperty('--hero-gradient', 'to right, rgba(255,255,255,0.95) 40%, rgba(255,255,255,0.7) 60%, rgba(255,255,255,0.1) 100%');
        } else {
            htmlRoot.style.setProperty('--hero-bg-image', 'var(--hero-bg-image-ar)');
            htmlRoot.style.setProperty('--hero-bg-position', 'center left');
            htmlRoot.style.setProperty('--hero-gradient', 'to left, rgba(255,255,255,0.95) 40%, rgba(255,255,255,0.7) 60%, rgba(255,255,255,0.1) 100%');
        }

        // تحديث النصوص التي تحمل سمات data-lang
        document.querySelectorAll('[data-lang-ar]').forEach(element => {
            const textAr = element.getAttribute('data-lang-ar');
            const textEn = element.getAttribute('data-lang-en');
            const newText = (currentLang === 'ar' ? textAr : textEn);

            // استثناء الأيقونات من مسح المحتوى
            if (element.tagName.toLowerCase() !== 'i' && !element.classList.contains('arrow-icon')) {
                if (element.classList.contains('ai-chat-btn')) {
                    const textNode = Array.from(element.childNodes).find(node => node.nodeType === 3 && node.nodeValue.trim() !== '');
                    if (textNode) textNode.nodeValue = ' ' + newText;
                } else {
                    element.textContent = newText;
                }
            }
        });
    };

    // تشغيل التحديث فور تحميل الصفحة
    updateContent();

    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', () => {
            currentLang = (currentLang === 'ar' ? 'en' : 'ar');
            localStorage.setItem('lang', currentLang);
            updateContent();
        });
    }


    const menuToggle = document.getElementById('mobile-menu');
    const navList = document.getElementById('nav-list');

    if (menuToggle && navList) {
        menuToggle.addEventListener('click', () => {
            navList.classList.toggle('active');
        });
    }

    // --- 3. منطق المساعد الذكي (Chat Widget Logic) ---
    let currentStep = 1;
    const sendBtn = document.getElementById('send-btn');
    const userInput = document.getElementById('user-input');
    const chatBtn = document.querySelector('.ai-chat-btn');

    if (chatBtn) {
        chatBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.toggleChat();
        });
    }

    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (userInput) {
        userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendMessage();
        });
    }

    async function sendMessage() {
        const message = userInput.value.trim();
        if (!message) return;

        appendMessage(message, 'user');
        userInput.value = '';

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message, step: currentStep })
            });
            const data = await response.json();

            appendMessage(data.reply, 'bot');
            currentStep = data.next_step;
        } catch (error) {
            appendMessage(currentLang === 'ar' ? "عذراً، حدث خطأ في الاتصال." : "Sorry, connection error.", 'bot');
        }
    }

    function appendMessage(text, sender) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}`;

        // تحسين التصميم ليتناسب مع الاتجاه
        msgDiv.style.marginBottom = "10px";
        msgDiv.style.padding = "10px";
        msgDiv.style.borderRadius = "10px";
        msgDiv.style.maxWidth = "80%";
        msgDiv.style.clear = "both";

        if (sender === 'bot') {
            msgDiv.style.backgroundColor = "#f0f0f0";
            msgDiv.style.float = currentLang === 'ar' ? "right" : "left";
            msgDiv.innerHTML = `<i class="fas fa-robot"></i> ${text.replace(/\n/g, '<br>')}`;
        } else {
            msgDiv.style.backgroundColor = "#007bff";
            msgDiv.style.color = "#fff";
            msgDiv.style.float = currentLang === 'ar' ? "left" : "right";
            msgDiv.innerText = text;
        }

        container.appendChild(msgDiv);
        container.scrollTop = container.scrollHeight;
    }

    window.toggleChat = function() {
        const widget = document.getElementById('ai-chat-widget');
        const launcher = document.getElementById('chat-launcher');

        if (!widget || !launcher) return;

        if (widget.style.display === 'none' || widget.style.display === '') {
            widget.style.display = 'flex';
            launcher.style.display = 'none';

            const messagesContainer = document.getElementById('chat-messages');
            if (messagesContainer && messagesContainer.children.length === 0) {
                sendMessageToBackend("", 1);
            }
        } else {
            widget.style.display = 'none';
            launcher.style.display = 'flex';
        }
    };

    function sendMessageToBackend(msg, step) {
        fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: msg, step: step })
        })
        .then(res => res.json())
        .then(data => {
            appendMessage(data.reply, 'bot');
            currentStep = data.next_step;
        });
    }
});