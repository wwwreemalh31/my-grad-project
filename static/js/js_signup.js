 document.addEventListener('DOMContentLoaded', () => {
            const signupForm = document.getElementById('signupForm');
            const signupEmail = document.getElementById('signupEmail');
            const signupEmailError = document.getElementById('signupEmailError');
            const signupPassword = document.getElementById('signupPassword');
            const signupPasswordHint = document.getElementById('signupPasswordHint');
            const toggleSignupPasswordBtn = document.getElementById('toggleSignupPassword');

            // إظهار/إخفاء كلمة المرور
            toggleSignupPasswordBtn.addEventListener('click', function(e) {
                e.preventDefault();
                const type = signupPassword.getAttribute('type') === 'password' ? 'text' : 'password';
                signupPassword.setAttribute('type', type);
                this.querySelector('i').classList.toggle('fa-eye');
                this.querySelector('i').classList.toggle('fa-eye-slash');
            });

            // التحقق الفوري من قوة كلمة السر
            signupPassword.addEventListener('input', function() {
                const value = this.value;
                // تحقق من وجود حرف ورقم وطول 6 على الأقل
                const isStrong = /^(?=.*[a-zA-Z\u0600-\u06FF])(?=.*[0-9]).{6,}$/.test(value);

                signupPasswordHint.style.display = value.length > 0 ? 'block' : 'none';
                signupPasswordHint.className = 'password-check-hint ' + (isStrong ? 'valid' : 'invalid');
            });

            // إرسال النموذج والتحقق النهائي
            signupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                let isValid = true;
                signupEmailError.style.display = 'none';

                // التحقق من الإيميل
                const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailPattern.test(signupEmail.value.trim())) {
                    signupEmailError.style.display = 'block';
                    isValid = false;
                }

                // التحقق من كلمة السر
                const passwordValue = signupPassword.value;
                const isStrongPass = /^(?=.*[a-zA-Z\u0600-\u06FF])(?=.*[0-9]).{6,}$/.test(passwordValue);
                if (!isStrongPass) {
                    signupPasswordHint.style.display = 'block';
                    signupPasswordHint.classList.add('invalid');
                    isValid = false;
                    // اهتزاز الحقل للدلالة على الخطأ (اختياري)
                    signupPassword.style.borderColor = '#e74c3c';
                } else {
                     signupPassword.style.borderColor = ''; // إعادة تعيين لون الإطار
                }

                if (isValid) {
               alert('جاري إرسال البيانات للسيرفر...');
               signupForm.submit(); // هذا السطر سيقوم بإرسال البيانات لـ Flask
                }
            });
        });