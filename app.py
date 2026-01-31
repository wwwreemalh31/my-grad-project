from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, session, send_file
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from werkzeug.security import generate_password_hash, check_password_hash
import os
from datetime import datetime

# --- مكتبات الـ PDF ---
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import arabic_reshaper
from bidi.algorithm import get_display

app = Flask(__name__)

# --- إعدادات الأمان وقاعدة البيانات ---
app.config['SECRET_KEY'] = 'you_can_2025_secure_key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///youcan.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'static/uploads/cvs'

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs('static/fonts', exist_ok=True)

db = SQLAlchemy(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# --- Models (النماذج) ---
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    phone = db.Column(db.String(20), unique=True)
    password = db.Column(db.String(255), nullable=False)
    region = db.Column(db.String(50))

class Company(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name_ar = db.Column(db.String(100))
    name_en = db.Column(db.String(100))
    jobs_ar = db.Column(db.String(200))
    jobs_en = db.Column(db.String(200))
    location = db.Column(db.String(100))
    image_file = db.Column(db.String(100), default='company_default.jpg')

class JobApplication(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    company_name = db.Column(db.String(100), nullable=False)
    cv_filename = db.Column(db.String(200), nullable=False)
    date_applied = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(50), default='تم الإرسال')

class Doctor(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name_ar = db.Column(db.String(100))
    name_en = db.Column(db.String(100))
    specialty_ar = db.Column(db.String(100))
    specialty_en = db.Column(db.String(100))
    icon_class = db.Column(db.String(50)) 

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- دوال الـ PDF (معالجة النصوص العربية) ---
def make_text_arabic(text):
    if not text: return ""
    try:
        reshaped_text = arabic_reshaper.reshape(text)
        return get_display(reshaped_text)
    except:
        return text

def generate_professional_cv(user, chat_data):
    # إنشاء اسم ملف فريد
    filename = f"cv_{user.id}_{datetime.now().strftime('%Y%m%d%H%M')}.pdf"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    
    c = canvas.Canvas(filepath, pagesize=A4)
    width, height = A4
    
    # محاولة تحميل الخط العربي (تأكد من وجود ملف arial.ttf في static/fonts)
    font_name = "Helvetica"
    font_path = "static/fonts/arial.ttf" 
    try:
        if os.path.exists(font_path):
            pdfmetrics.registerFont(TTFont('ArabicFont', font_path))
            font_name = 'ArabicFont'
    except:
        pass

    # 1. الهيدر (Header)
    c.setFillColorRGB(0.0, 0.48, 1.0) # أزرق YouCan
    c.rect(0, height - 120, width, 120, fill=1, stroke=0)
    
    c.setFillColorRGB(1, 1, 1) # نص أبيض
    c.setFont(font_name, 26)
    full_name = make_text_arabic(f"{user.first_name} {user.last_name}")
    c.drawRightString(width - 40, height - 70, full_name)
    
    c.setFont(font_name, 14)
    # الحصول على المسمى الوظيفي من الشات
    job_title = make_text_arabic(chat_data.get('job_pref', 'باحث عن عمل'))
    c.drawRightString(width - 40, height - 100, job_title)

    # 2. المعلومات الشخصية (Contact Info)
    c.setFillColorRGB(0.2, 0.2, 0.2)
    c.setFont(font_name, 12)
    y_position = height - 160
    
    contact_info = [
        f"البريد الإلكتروني: {user.email}",
        f"رقم الهاتف: {user.phone or 'غير محدد'}",
        f"المنطقة: {make_text_arabic(user.region) or 'غير محدد'}"
    ]
    
    for item in contact_info:
        c.drawRightString(width - 40, y_position, make_text_arabic(item))
        y_position -= 20

    # 3. خط فاصل
    c.setStrokeColorRGB(0.8, 0.8, 0.8)
    c.line(40, y_position - 10, width - 40, y_position - 10)
    y_position -= 40

    # 4. قسم "عني" (About Me) - يعتمد على الإعاقة المدخلة
    c.setFillColorRGB(0.0, 0.48, 1.0)
    c.setFont(font_name, 16)
    c.drawRightString(width - 40, y_position, make_text_arabic("نبذة تعريفية"))
    y_position -= 25
    
    c.setFillColorRGB(0.2, 0.2, 0.2)
    c.setFont(font_name, 12)
    
    disability = chat_data.get('disability', '')
    about_text = f"شخص طموح ومجتهد، أبحث عن فرصة في مجال {chat_data.get('job_pref', 'العمل')}. "
    if disability:
        about_text += f"لدي القدرة على التكيف مع بيئة العمل مع مراعاة ({disability}). "
    about_text += "أمتلك الإرادة القوية والدافع للنجاح والمساهمة في تحقيق أهداف الشركة."

    # تقسيم النص الطويل
    c.drawRightString(width - 40, y_position, make_text_arabic(about_text))
    y_position -= 40

    # 5. المهارات (Skills)
    c.setFillColorRGB(0.0, 0.48, 1.0)
    c.setFont(font_name, 16)
    c.drawRightString(width - 40, y_position, make_text_arabic("المهارات"))
    y_position -= 25
    
    skills = ["العمل ضمن فريق", "استخدام الحاسب الآلي", "التواصل الفعال", "إدارة الوقت"]
    c.setFillColorRGB(0.2, 0.2, 0.2)
    c.setFont(font_name, 12)
    
    for skill in skills:
        c.drawRightString(width - 50, y_position, make_text_arabic(f"• {skill}"))
        y_position -= 20

    # حفظ الملف
    c.save()
    return filename

# --- المسارات (Routes) ---

@app.route('/')
def index():
    doctors = Doctor.query.all()
    companies = Company.query.all()
    return render_template('index.html', doctors=doctors, companies=companies)

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        phone = request.form.get('phone')
        password = request.form.get('password')
        
        user = None
        if email:
            user = User.query.filter_by(email=email).first()
        elif phone:
            user = User.query.filter_by(phone=phone).first()
        
        if user and check_password_hash(user.password, password):
            login_user(user)
            return redirect(url_for('index'))
        else:
            flash('بيانات الدخول غير صحيحة، يرجى التأكد من البريد وكلمة السر', 'error')
            
    return render_template('login.html')

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        first_name = request.form.get('firstName')
        last_name = request.form.get('lastName')
        email = request.form.get('signupEmail')
        password = request.form.get('signupPassword')
        phone = request.form.get('phone')
        region = request.form.get('region')
        
        hashed_pw = generate_password_hash(password) 
        
        if User.query.filter_by(email=email).first():
            flash('البريد الإلكتروني مسجل مسبقاً', 'error')
            return redirect(url_for('signup'))

        new_user = User(
            first_name=first_name, 
            last_name=last_name, 
            email=email, 
            password=hashed_pw, 
            phone=phone, 
            region=region
        )
        
        try:
            db.session.add(new_user)
            db.session.commit()
            login_user(new_user)
            return redirect(url_for('index'))
        except Exception as e:
            db.session.rollback()
            flash('حدث خطأ أثناء التسجيل، ربما رقم الهاتف مستخدم بالفعل', 'error')

    return render_template('signup.html')

@app.route('/profile')
@login_required
def profile():
    # تمرير start_chat إذا جاء من الصفحة الرئيسية
    start_chat = request.args.get('start_chat', 0)
    my_apps = JobApplication.query.filter_by(user_id=current_user.id).order_by(JobApplication.date_applied.desc()).all()
    return render_template('profile.html', user=current_user, apps=my_apps, start_chat=start_chat)

# --- منطق الشات المطور ---
@app.route('/reset_chat', methods=['POST'])
@login_required
def reset_chat():
    # تصفير الجلسة عند بدء محادثة جديدة
    session.pop('chat_step', None)
    session.pop('cv_disability', None)
    session.pop('cv_job_pref', None)
    session.pop('generated_cv_file', None)
    return jsonify({'status': 'reset'})

@app.route('/chat', methods=['POST'])
@login_required
def chat():
    data = request.get_json()
    user_msg = data.get('message', '').strip()
    
    # تحديد الخطوة الحالية من السيرفر (أكثر أماناً من الفرونت إند)
    step = session.get('chat_step', 0)

    response_text = ""
    next_step = step
    action = None

    if step == 0:
        # بداية المحادثة
        response_text = f"أهلاً بك {current_user.first_name} في مساعد You Can الذكي! 🤖\nأنا هنا لمساعدتك في بناء سيرتك الذاتية وإيجاد الفرص.\n\nللبدء، هل يمكنك إخباري بنوع الإعاقة أو التحدي الصحي الذي لديك؟ (لنتمكن من تكييف بيئة العمل المناسبة لك)."
        next_step = 1

    elif step == 1:
        # استلام نوع الإعاقة
        if user_msg:
            session['cv_disability'] = user_msg
            response_text = "شكراً لك. \nما هو المجال الوظيفي الذي ترغب بالعمل فيه؟ (مثلاً: إدخال بيانات، تصميم، خدمة عملاء عن بعد...)"
            next_step = 2
        else:
            response_text = "يرجى كتابة نوع الإعاقة أو 'لا يوجد' للمتابعة."

    elif step == 2:
        # استلام الوظيفة المفضلة
        if user_msg:
            session['cv_job_pref'] = user_msg
            response_text = f"ممتاز! اخترت مجال: {user_msg}.\nسأقوم الآن بتوليد سيرة ذاتية احترافية بناءً على بياناتك المسجلة وتفضيلاتك.\n\nهل أنت جاهز لإنشاء الـ CV؟ (اكتب 'نعم' للتأكيد)"
            next_step = 3
        else:
            response_text = "يرجى تحديد المجال الوظيفي."

    elif step == 3:
        # التأكيد والتوليد
        response_text = "جاري إعداد السيرة الذاتية... 📄\nتم الانتهاء! يمكنك الآن تحميل السيرة الذاتية أو إرسالها مباشرة للشركات المتاحة لدينا بضغطة زر."
        
        # توليد الملف فعلياً
        chat_data = {
            'disability': session.get('cv_disability', ''),
            'job_pref': session.get('cv_job_pref', '')
        }
        cv_filename = generate_professional_cv(current_user, chat_data)
        session['generated_cv_file'] = cv_filename # حفظ اسم الملف في الجلسة
        
        action = 'download_options' # إشارة للفرونت إند لإظهار الأزرار
        next_step = 4 # انتهاء

    elif step == 4:
        response_text = "يمكنك استخدام الأزرار في الأعلى للتحميل أو التقديم. هل ترغب في بدء محادثة جديدة؟"
        # إذا قال نعم يمكن التصفير، لكن نتركه بسيطاً الآن

    # تحديث الخطوة في الجلسة
    session['chat_step'] = next_step
    
    return jsonify({'reply': response_text, 'next_step': next_step, 'action': action})

@app.route('/download_my_cv')
@login_required
def download_my_cv():
    filename = session.get('generated_cv_file')
    if filename:
        return send_file(os.path.join(app.config['UPLOAD_FOLDER'], filename), as_attachment=True)
    else:
        flash("لم يتم إنشاء سيرة ذاتية بعد.", "error")
        return redirect(url_for('profile'))

@app.route('/apply_to_all', methods=['POST'])
@login_required
def apply_to_all():
    filename = session.get('generated_cv_file')
    if not filename:
        return jsonify({'message': 'عذراً، يجب إنشاء السيرة الذاتية أولاً.'}), 400

    # الحصول على جميع الشركات (في مشروع حقيقي قد نفلتر حسب الوظيفة)
    companies = Company.query.all()
    count = 0
    
    for company in companies:
        # التحقق مما إذا كان قد قدم مسبقاً لهذه الشركة
        existing_app = JobApplication.query.filter_by(user_id=current_user.id, company_name=company.name_ar).first()
        if not existing_app:
            new_app = JobApplication(
                user_id=current_user.id,
                company_name=company.name_ar,
                cv_filename=filename,
                status='تم الإرسال'
            )
            db.session.add(new_app)
            count += 1
    
    db.session.commit()
    
    msg = f"تم إرسال سيرتك الذاتية بنجاح إلى {count} شركة متاحة! 🎉\nيمكنك متابعة حالة الطلب في ملفك الشخصي."
    if count == 0:
        msg = "لقد قمت بالتقديم على جميع الشركات المتاحة مسبقاً."
        
    return jsonify({'message': msg})

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)