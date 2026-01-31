from app import app, db, Doctor, Company

with app.app_context():
    # سطر هام: يقوم بإنشاء الجداول من جديد بناءً على التعديلات الأخيرة في app.py
    db.create_all()

    # إضافة الأطباء إذا لم يكونوا موجودين
    if not Doctor.query.first():
        d1 = Doctor(name_ar="د. أحمد صلاح", name_en="Dr. Ahmad Salah", specialty_ar="متخصص في الدعم النفسي", specialty_en="Psychological Support Specialist", icon_class="fas fa-user-md")
        d2 = Doctor(name_ar="د. سارة فهد", name_en="Dr. Sara Fahad", specialty_ar="مستشارة نفسية ودعم إرشادي", specialty_en="Psychological Consultant", icon_class="fas fa-brain")
        d3 = Doctor(name_ar="د. خالد ناصر", name_en="Dr. Khalid Nasser", specialty_ar="إرشاد مهني وصحي", specialty_en="Professional Guidance", icon_class="fas fa-comment-medical")
        db.session.add_all([d1, d2, d3])
        print("✅ تم إضافة الأطباء بنجاح")
    
    # إضافة الشركات (مع إضافة حقل الموقع location)
    if not Company.query.first():
        c1 = Company(name_ar="شركة التقنية المتقدمة", name_en="Advanced Tech Co.", jobs_ar="إدخال بيانات وتصميم جرافيك", jobs_en="Data Entry & Graphic Design", location="الرياض")
        c2 = Company(name_ar="مجموعة الرعاية الصحية", name_en="Healthcare Group", jobs_ar="استقبال ومساعدة إدارية", jobs_en="Receptionist & Admin", location="جدة")
        c3 = Company(name_ar="شركة آفاق للتسويق", name_en="Afaq Marketing", jobs_ar="تسويق هاتفي وإدارة تواصل", jobs_en="Telemarketing", location="الدمام")
        db.session.add_all([c1, c2, c3])
        print("✅ تم إضافة الشركات بنجاح")
    
    db.session.commit()
    print("✨ تم تحديث قاعدة البيانات بنجاح!")