// تعريف العناصر
const chatContainer = document.getElementById('chat-container');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menu-btn');
const closeSidebarBtn = document.getElementById('close-sidebar');

// إدارة القائمة الجانبية (Hamburger Menu)
menuBtn.addEventListener('click', () => {
    sidebar.classList.add('active');
});

closeSidebarBtn.addEventListener('click', () => {
    sidebar.classList.remove('active');
});

// إغلاق القائمة عند النقر خارجها
document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && !menuBtn.contains(e.target)) {
        sidebar.classList.remove('active');
    }
});

// وظيفة بدء محادثة جديدة
function startNewChat() {
    chatContainer.innerHTML = ''; // مسح المحادثة
    addMessage("مرحباً بك! أنا هنا لمساعدتك، اسألني ما تشاء.", 'bot');
    sidebar.classList.remove('active');
}

// إضافة رسالة للواجهة
function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', `${sender}-message`);

    const avatar = document.createElement('div');
    avatar.classList.add('avatar');
    avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';

    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    // تحويل الأسطر الجديدة إلى <br> للعرض الصحيح
    bubble.innerHTML = text.replace(/\n/g, '<br>');

    if (sender === 'bot') {
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(bubble);
    } else {
        messageDiv.appendChild(bubble);
        messageDiv.appendChild(avatar);
    }

    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// دالة الإرسال والاتصال بالـ API (جوهر التحويل من بايثون)
async function sendMessage() {
    const message = userInput.value.trim();
    if (!message) return;

    // 1. عرض رسالة المستخدم
    addMessage(message, 'user');
    userInput.value = '';
    userInput.style.height = 'auto'; // إعادة تعيين ارتفاع النص
    sendBtn.disabled = true; // تعطيل الزر أثناء الإرسال

    // مؤشر انتظار بسيط
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message bot-message';
    loadingDiv.innerHTML = `<div class="avatar"><i class="fas fa-robot"></i></div><div class="bubble">جاري الكتابة...</div>`;
    chatContainer.appendChild(loadingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    try {
        // 2. الاتصال بالـ API
        // ملاحظة: المتصفحات تمنع تعديل User-Agent يدوياً لأسباب أمنية، لذا تم حذفه
        const response = await fetch("https://gemma3.cc/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "gemma-3-27b",
                messages: [{ role: "user", content: message }]
            })
        });

        if (!response.ok) throw new Error("فشل الاتصال بالخادم");

        const rawText = await response.text();

        // 3. معالجة الرد (Regex Parsing) - تحويل منطق البايثون
        // Python Logic: t="".join(re.findall(r'\d+:"([^"]*)"',r.text))
        // JS Logic equivalent:
        let cleanText = "";
        const regex = /\d+:"([^"]*)"/g;
        let match;

        while ((match = regex.exec(rawText)) !== null) {
            // match[1] هو النص داخل الأقواس (المحتوى)
            let segment = match[1];
            
            // معالجة الرموز الخاصة مثل البايثون .replace
            // فك ترميز الأحرف الهاربة (escaped characters)
            segment = segment.replace(/\\n/g, '\n').replace(/\\"/g, '"');
            
            cleanText += segment;
        }

        // إزالة مؤشر الانتظار
        chatContainer.removeChild(loadingDiv);

        // 4. عرض الرد النهائي
        if (cleanText) {
            addMessage(cleanText, 'bot');
        } else {
            addMessage("عذراً، لم أتمكن من قراءة الرد بشكل صحيح.", 'bot');
        }

    } catch (error) {
        chatContainer.removeChild(loadingDiv);
        addMessage(`حدث خطأ: ${error.message}`, 'bot');
        console.error(error);
    } finally {
        sendBtn.disabled = false;
    }
}

// تفعيل زر الإرسال وزر Enter
sendBtn.addEventListener('click', sendMessage);

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// تكبير مربع النص تلقائياً
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});
