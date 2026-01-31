document.addEventListener('DOMContentLoaded', () => {

    const btnEmail = document.querySelector("#btnEmail");
    const btnPhone = document.querySelector("#btnPhone");
    const emailInputGroup = document.querySelector("#emailInputGroup");
    const phoneInputGroup = document.querySelector("#phoneInputGroup");
    const emailInput = document.querySelector("#emailInput");
    const phoneInput = document.querySelector("#phoneInput");
    const passwordInput = document.querySelector("#passwordInput");
    const passwordHint = document.querySelector("#passwordHint");
    const loginForm = document.querySelector("#loginForm");
    const emailError = document.querySelector("#emailError");
    const phoneError = document.querySelector("#phoneError");
    const togglePasswordBtn = document.querySelector("#togglePassword");

    let currentMode = 'email';
    let itiInstance = null;

    // دالة تهيئة مكتبة أرقام الهواتف
    function initializeIntlTelInput() {
        if (itiInstance) itiInstance.destroy();
        itiInstance = window.intlTelInput(phoneInput, {
            initialCountry: "auto",
            geoIpLookup: function(callback) {
                fetch('https://ipinfo.io/json?token=YOUR_TOKEN', { headers: { 'Accept': 'application/json' }})
                    .then((resp) => resp.json())
                    .then((resp) => { callback(resp.country); })
                    .catch(() => { callback('sa'); }); // السعودية كـ fallback
            },
            preferredCountries: ['sa', 'eg', 'ae', 'kw', 'bh', 'om', 'qa', 'jo'],
            separateDialCode: true,
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.8/js/utils.js",
        });
    }

    // التبديل بين الإيميل والهاتف
    function switchMode(mode) {
        currentMode = mode;
        if (mode === 'email') {
            btnEmail.classList.add('active');
            btnPhone.classList.remove('active');
            emailInputGroup.style.display = 'block';
            phoneInputGroup.style.display = 'none';
            // تفريغ قيمة الهاتف عند العودة للإيميل لضمان عدم الخلط
            phoneInput.removeAttribute('name');
            emailInput.setAttribute('name', 'email');
        } else {
            btnPhone.classList.add('active');
            btnEmail.classList.remove('active');
            emailInputGroup.style.display = 'none';
            phoneInputGroup.style.display = 'block';
            if (!itiInstance) initializeIntlTelInput();
            // تبديل الأسماء لإرسال القيمة الصحيحة للباك إند
            emailInput.removeAttribute('name');
            phoneInput.setAttribute('name', 'phone');
        }
        emailError.style.display = 'none';
        phoneError.style.display = 'none';
    }

    btnEmail.addEventListener('click', () => switchMode('email'));
    btnPhone.addEventListener('click', () => switchMode('phone'));

    // إظهار/إخفاء كلمة المرور
    togglePasswordBtn.addEventListener('click', function(e) {
        e.preventDefault();
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        this.querySelector('i').classList.toggle('fa-eye');
        this.querySelector('i').classList.toggle('fa-eye-slash');
    });

    // التحقق الفوري من قوة كلمة السر
    passwordInput.addEventListener('input', function() {
        const value = this.value;
        const hasLettersAndNumbers = /^(?=.*[a-zA-Z\u0600-\u06FF])(?=.*[0-9]).+$/.test(value);

        passwordHint.style.display = value.length > 0 ? 'block' : 'none';
        passwordHint.className = 'password-check-hint ' + (hasLettersAndNumbers ? 'valid' : 'invalid');
    });

    // إرسال النموذج
    loginForm.addEventListener('submit', (e) => {
        // نمنع الإرسال مؤقتاً للتحقق من الحقول برمجياً
        e.preventDefault();

        let isValid = true;
        emailError.style.display = 'none';
        phoneError.style.display = 'none';

        // 1. التحقق من الإيميل أو الهاتف
        if (currentMode === 'email') {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailInput.value.trim() || !emailPattern.test(emailInput.value.trim())) {
                emailError.style.display = 'block';
                isValid = false;
            }
        } else {
            if (!itiInstance || !itiInstance.isValidNumber()) {
                phoneError.style.display = 'block';
                isValid = false;
            } else {
                // وضع الرقم الدولي الكامل داخل الحقل قبل الإرسال
                phoneInput.value = itiInstance.getNumber();
            }
        }

        // 2. التحقق من كلمة السر
        const passwordValue = passwordInput.value;
        const hasLettersAndNumbers = /^(?=.*[a-zA-Z\u0600-\u06FF])(?=.*[0-9]).+$/.test(passwordValue);

        if (!hasLettersAndNumbers || passwordValue.length < 6) {
            passwordHint.style.display = 'block';
            passwordHint.classList.add('invalid');
            isValid = false;
        }

        // 3. الإرسال الفعلي للسيرفر في حال نجاح التحقق
if (isValid) {
    // محاكاة عملية تسجيل الدخول (قم بتعديلها لتصبح إرسال حقيقي)
    const loginData = currentMode === 'email' ? emailInput.value : itiInstance.getNumber();
    console.log('Login Attempt:', loginData);


    loginForm.submit();
}
    });
});