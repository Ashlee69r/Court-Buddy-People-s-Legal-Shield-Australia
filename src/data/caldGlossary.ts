export type CaldLanguageCode = 'ar' | 'zh' | 'vi' | 'pa' | 'hi';

export interface CaldLanguageSpec {
  code: CaldLanguageCode;
  englishName: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  naatiNote: string;
}

export interface CaldGlossaryEntry {
  id: string;
  englishTerm: string;
  category: 'Documents' | 'Procedure' | 'Evidence' | 'People & Support';
  plainEnglish: string;
  courtroomTip: string;
  translations: Record<
    CaldLanguageCode,
    {
      native: string;
      transliteration: string;
      shortMeaning: string;
    }
  >;
}

export const CALD_LANGUAGES: CaldLanguageSpec[] = [
  {
    code: 'ar',
    englishName: 'Arabic',
    nativeLabel: 'العربية',
    dir: 'rtl',
    naatiNote: 'Specify dialect when booking NAATI interpreter (e.g. Modern Standard, Lebanese, Egyptian, Iraqi, Sudanese).',
  },
  {
    code: 'zh',
    englishName: 'Mandarin (Simplified)',
    nativeLabel: '简体中文',
    dir: 'ltr',
    naatiNote: 'Specify Mandarin or Cantonese (and Simplified vs Traditional written materials) when booking NAATI.',
  },
  {
    code: 'vi',
    englishName: 'Vietnamese',
    nativeLabel: 'Tiếng Việt',
    dir: 'ltr',
    naatiNote: 'Confirm Northern or Southern Vietnamese dialect preference with Registry when booking NAATI.',
  },
  {
    code: 'pa',
    englishName: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ',
    dir: 'ltr',
    naatiNote: 'Specify Gurmukhi (Indian) or Shahmukhi (Pakistani) script preference for written translations.',
  },
  {
    code: 'hi',
    englishName: 'Hindi',
    nativeLabel: 'हिन्दी',
    dir: 'ltr',
    naatiNote: 'Request a NAATI Certified Hindi Interpreter at least 7–14 days before your mention or hearing.',
  },
];

export const CALD_LEGAL_GLOSSARY: CaldGlossaryEntry[] = [
  {
    id: 'affidavit',
    englishTerm: 'Affidavit',
    category: 'Documents',
    plainEnglish: 'A written statement of facts you sign under oath or affirmation before a JP or lawyer.',
    courtroomTip: 'State only what you directly saw, heard, or did — never arguments or rumours.',
    translations: {
      ar: { native: 'إفادة خطية مشفوعة بالقسم', transliteration: 'Ifada khattiya mashfu’a bil-qasam', shortMeaning: 'Sworn written statement of facts' },
      zh: { native: '宣誓书 / 书面证词', transliteration: 'Xuanshishu / Shumian zhengci', shortMeaning: 'Sworn written statement of facts' },
      vi: { native: 'Bản tuyên thệ bằng văn bản', transliteration: 'Ban tuyen the bang van ban', shortMeaning: 'Sworn written statement of facts' },
      pa: { native: 'ਹਲਫ਼ਨਾਮਾ (ਐਫੀਡੇਵਿਟ)', transliteration: 'Halafnama (Affidavit)', shortMeaning: 'Sworn written statement of facts' },
      hi: { native: 'शपथ पत्र (हलफ़नामा)', transliteration: 'Shapath patra (Halafnama)', shortMeaning: 'Sworn written statement of facts' },
    },
  },
  {
    id: 'subpoena',
    englishTerm: 'Subpoena',
    category: 'Evidence',
    plainEnglish: 'A court order compelling a person or organisation to produce documents to the Registry or attend to give evidence.',
    courtroomTip: 'Subpoenaed records must be sent to the Court Registry, never to your home address.',
    translations: {
      ar: { native: 'أمر استدعاء / إبراز مستندات', transliteration: 'Amr istid’a / Ibraz mustanadat', shortMeaning: 'Court order to attend or produce documents' },
      zh: { native: '法院传票（出庭/提交文件令）', transliteration: 'Fayuan chuanpiao', shortMeaning: 'Court order to produce records or testify' },
      vi: { native: 'Trát đòi hầu tòa / cung cấp tài liệu', transliteration: 'Trat doi hau toa / cung cap tai lieu', shortMeaning: 'Court order to attend or produce documents' },
      pa: { native: 'ਅਦਾਲਤੀ ਸੰਮਨ (ਦਸਤਾਵੇਜ਼/ਗਵਾਹੀ)', transliteration: 'Adalati samman', shortMeaning: 'Court order to attend or produce records' },
      hi: { native: 'न्यायालय का समन (दस्तावेज़/गवाही आदेश)', transliteration: 'Nyayalaya ka saman', shortMeaning: 'Court order to attend or produce records' },
    },
  },
  {
    id: 'adjournment',
    englishTerm: 'Adjournment',
    category: 'Procedure',
    plainEnglish: 'A court order postponing your hearing or mention to a later date.',
    courtroomTip: 'Always ask the other side for consent in writing first and bring medical or documentary proof.',
    translations: {
      ar: { native: 'تأجيل الجلسة', transliteration: 'Ta’jil al-jalsa', shortMeaning: 'Postponing the hearing to a later date' },
      zh: { native: '休庭延期 / 推迟审理', transliteration: 'Xiuting yanqi / Tuichi shenli', shortMeaning: 'Postponing the court date' },
      vi: { native: 'Hoãn phiên tòa', transliteration: 'Hoan phien toa', shortMeaning: 'Postponing the hearing to another date' },
      pa: { native: 'ਸੁਣਵਾਈ ਮੁਲਤਵੀ ਕਰਨਾ', transliteration: 'Sunvai multavi karna', shortMeaning: 'Postponing the court hearing' },
      hi: { native: 'सुनवाई स्थगित करना', transliteration: 'Sunvai sthagit karna', shortMeaning: 'Postponing the hearing date' },
    },
  },
  {
    id: 'mention',
    englishTerm: 'Mention / Directions Hearing',
    category: 'Procedure',
    plainEnglish: 'A short preliminary court appearance to set filing deadlines, check readiness, or list a final hearing date.',
    courtroomTip: 'Witnesses usually do not give full oral evidence at a Mention — bring your 1-page Duty Lawyer Card.',
    translations: {
      ar: { native: 'جلسة إجرائية / توجيهات', transliteration: 'Jalsa ijra’iya / Tawjihat', shortMeaning: 'Short scheduling and timetable hearing' },
      zh: { native: '过堂 / 程序指示听证会', transliteration: 'Guotang / Chengxu zhishi tingzhenghui', shortMeaning: 'Short procedural timetable hearing' },
      vi: { native: 'Phiên điểm danh / hướng dẫn thủ tục', transliteration: 'Phien diem danh / huong dan thu tuc', shortMeaning: 'Short procedural timetable appearance' },
      pa: { native: 'ਪੇਸ਼ੀ / ਦਿਸ਼ਾ-ਨਿਰਦੇਸ਼ ਸੁਣਵਾਈ', transliteration: 'Peshi / Disha-nirdesh sunvai', shortMeaning: 'Short scheduling appearance' },
      hi: { native: 'प्रारंभिक पेशी / निर्देश सुनवाई', transliteration: 'Prarambhik peshi / Nirdesh sunvai', shortMeaning: 'Short procedural scheduling hearing' },
    },
  },
  {
    id: 'hearsay',
    englishTerm: 'Hearsay (s 59 Evidence Act)',
    category: 'Evidence',
    plainEnglish: 'Repeating what someone else told you out of court to prove that what they said is true — usually inadmissible.',
    courtroomTip: 'Get a direct signed affidavit from the actual witness or rely on a contemporaneous business record.',
    translations: {
      ar: { native: 'شهادة سماعية (منقولة عن الغير)', transliteration: 'Shahada sama’iya', shortMeaning: 'Second-hand statement usually excluded' },
      zh: { native: '传闻证据（二手转述）', transliteration: 'Chuanwen zhengju', shortMeaning: 'Second-hand statement generally inadmissible' },
      vi: { native: 'Chứng cứ nghe lại (lời kể gián tiếp)', transliteration: 'Chung cu nghe lai', shortMeaning: 'Second-hand statement generally excluded' },
      pa: { native: 'ਸੁਣੀ-ਸੁਣਾਈ ਗਵਾਹੀ', transliteration: 'Suni-sunai gavahi', shortMeaning: 'Second-hand statement usually inadmissible' },
      hi: { native: 'सुनी-सुनाई गवाही (अप्रत्यक्ष साक्ष्य)', transliteration: 'Suni-sunai gavahi', shortMeaning: 'Second-hand statement generally excluded' },
    },
  },
  {
    id: 'without-prejudice',
    englishTerm: 'Without Prejudice (s 131)',
    category: 'Procedure',
    plainEnglish: 'Confidential settlement negotiations that generally cannot be shown to the Judge deciding who wins the case.',
    courtroomTip: 'Never attach "Without Prejudice" emails to your main trial affidavit unless an exception applies.',
    translations: {
      ar: { native: 'دون المساس بالحقوق (تفاوض سري)', transliteration: 'Duna al-masas bil-huquq', shortMeaning: 'Confidential settlement offer excluded from trial' },
      zh: { native: '无损权益（保密和解谈判）', transliteration: 'Wusun quanyi', shortMeaning: 'Confidential settlement communication' },
      vi: { native: 'Không ảnh hưởng quyền lợi (thương lượng kín)', transliteration: 'Khong anh huong quyen loi', shortMeaning: 'Confidential settlement negotiation' },
      pa: { native: 'ਅਧਿਕਾਰਾਂ ਤੇ ਅਸਰ ਪਾਏ ਬਿਨਾਂ (ਗੁਪਤ ਸਮਝੌਤਾ)', transliteration: 'Adhikaran te asar paye bina', shortMeaning: 'Confidential settlement communication' },
      hi: { native: 'अधिकारों पर प्रतिकूल प्रभाव डाले बिना', transliteration: 'Adhikaron par pratikul prabhav dale bina', shortMeaning: 'Confidential settlement discussion' },
    },
  },
  {
    id: 'calderbank',
    englishTerm: 'Calderbank Offer',
    category: 'Documents',
    plainEnglish: 'A formal written settlement offer marked "Without Prejudice Save as to Costs" that can protect you on legal costs.',
    courtroomTip: 'Give a genuine compromise, explain why it is reasonable, and leave it open for at least 14 days.',
    translations: {
      ar: { native: 'عرض تسوية رسمي متعلق بالتكاليف', transliteration: 'Ard taswiya rasmi lil-takalif', shortMeaning: 'Settlement offer usable on legal costs later' },
      zh: { native: '卡尔德班克和解要约（涉诉讼费）', transliteration: 'Kaerdebangke hejie yaoyue', shortMeaning: 'Written settlement offer affecting costs orders' },
      vi: { native: 'Đề nghị hòa giải Calderbank (về án phí)', transliteration: 'De nghi hoa giai Calderbank', shortMeaning: 'Settlement offer protecting you on costs' },
      pa: { native: 'ਕਾਲਡਰਬੈਂਕ ਸਮਝੌਤਾ ਪੇਸ਼ਕਸ਼', transliteration: 'Calderbank samjhauta peshkash', shortMeaning: 'Formal settlement offer for costs protection' },
      hi: { native: 'काल्डरबैंक समझौता प्रस्ताव', transliteration: 'Calderbank samjhauta prastav', shortMeaning: 'Formal settlement offer affecting legal costs' },
    },
  },
  {
    id: 'cross-exam',
    englishTerm: 'Cross-Examination',
    category: 'Procedure',
    plainEnglish: 'Questioning the opposing party or their witness to test their truthfulness and put your version of facts to them.',
    courtroomTip: 'Ask short closed "yes/no" questions anchored to exhibit page numbers. Note FLA s 102NA bans in family violence.',
    translations: {
      ar: { native: 'الاستجواب المضاد للشاهد', transliteration: 'Al-istijwab al-mudad lil-shahid', shortMeaning: 'Questioning the other side’s witness' },
      zh: { native: '交叉盘问（质证）', transliteration: 'Jiaocha panwen', shortMeaning: 'Questioning the opposing side’s witness' },
      vi: { native: 'Thẩm vấn chéo nhân chứng', transliteration: 'Tham van cheo nhan chung', shortMeaning: 'Questioning the other side’s witness' },
      pa: { native: 'ਜਿਰ੍ਹਾ (ਵਿਰੋਧੀ ਗਵਾਹ ਤੋਂ ਸਵਾਲ)', transliteration: 'Jirah', shortMeaning: 'Questioning the opposing party or witness' },
      hi: { native: 'जिरह (प्रतिपरीक्षण)', transliteration: 'Jirah (Pratiparikshan)', shortMeaning: 'Questioning the opposing witness' },
    },
  },
  {
    id: 'consent-orders',
    englishTerm: 'Consent Orders / Short Minutes',
    category: 'Documents',
    plainEnglish: 'Agreed written orders signed by all parties asking the Court or Tribunal to make their settlement legally binding.',
    courtroomTip: 'Include exact payment amounts, due dates, and what happens if a party defaults.',
    translations: {
      ar: { native: 'أوامر قضائية بالتراضي', transliteration: 'Awamir qada’iya bil-taradi', shortMeaning: 'Binding court orders agreed by both sides' },
      zh: { native: '同意令 / 双方协议裁定', transliteration: 'Tongyiling', shortMeaning: 'Agreed binding court orders' },
      vi: { native: 'Lệnh tòa theo thỏa thuận', transliteration: 'Lenh toa theo thoa thuan', shortMeaning: 'Binding court orders agreed by parties' },
      pa: { native: 'ਸਹਿਮਤੀ ਅਦਾਲਤੀ ਹੁਕਮ', transliteration: 'Sahimati adalati hukam', shortMeaning: 'Agreed binding court orders' },
      hi: { native: 'सहमति न्यायालय आदेश', transliteration: 'Sahmati nyayalaya adesh', shortMeaning: 'Agreed legally binding court orders' },
    },
  },
  {
    id: 'stay-of-execution',
    englishTerm: 'Stay of Execution',
    category: 'Procedure',
    plainEnglish: 'A court order temporarily pausing enforcement of a judgment while an appeal or set-aside motion is decided.',
    courtroomTip: 'Filing an appeal does NOT automatically pause enforcement — you must apply specifically for a Stay.',
    translations: {
      ar: { native: 'وقف تنفيذ الحكم مؤقتاً', transliteration: 'Waqf tanfidh al-hukm mu’aqqatan', shortMeaning: 'Temporary pause on enforcing a judgment' },
      zh: { native: '暂缓执行判决令', transliteration: 'Zanhuan zhixing panjueling', shortMeaning: 'Court order pausing judgment enforcement' },
      vi: { native: 'Tạm hoãn thi hành án', transliteration: 'Tam hoan thi hanh an', shortMeaning: 'Temporary pause on enforcing an order' },
      pa: { native: 'ਫੈਸਲੇ ਦੀ ਕਾਰਵਾਈ ਤੇ ਅਸਥਾਈ ਰੋਕ', transliteration: 'Faisle di karvai te rok', shortMeaning: 'Temporary pause on judgment enforcement' },
      hi: { native: 'निर्णय के निष्पादन पर रोक (स्टे)', transliteration: 'Nirnay ke nishpadan par rok', shortMeaning: 'Temporary pause on enforcing judgment' },
    },
  },
  {
    id: 'harman',
    englishTerm: 'Harman Implied Undertaking',
    category: 'Evidence',
    plainEnglish: 'Strict legal rule forbidding you from using subpoenaed or discovered documents outside this exact court case.',
    courtroomTip: 'Never share subpoenaed documents with employers, media, or social media — breach is contempt of court.',
    translations: {
      ar: { native: 'التعهد الضمني بسرية المستندات (هارمان)', transliteration: 'Ta’ahhud Harman lil-sirriya', shortMeaning: 'Strict rule keeping court-compelled records private' },
      zh: { native: '哈曼默示保密承诺（禁作他用）', transliteration: 'Haman moshi baomi chengnuo', shortMeaning: 'Strict ban on using subpoenaed files outside court' },
      vi: { native: 'Cam kết bảo mật Harman (chỉ dùng cho vụ án)', transliteration: 'Cam ket bao mat Harman', shortMeaning: 'Strict rule against sharing subpoenaed documents' },
      pa: { native: 'ਹਾਰਮਨ ਗੁਪਤਤਾ ਵਚਨਬੱਧਤਾ', transliteration: 'Harman guptata vachanbadhta', shortMeaning: 'Strict rule keeping subpoenaed files only for court' },
      hi: { native: 'हार्मन निहित गोपनीयता वचन', transliteration: 'Harman nihit gopniyata vachan', shortMeaning: 'Strict ban on using compelled files outside case' },
    },
  },
  {
    id: 'exhibit-tender',
    englishTerm: 'Exhibit / Tender (MFI)',
    category: 'Evidence',
    plainEnglish: 'A document formally handed to the Court and accepted into evidence (Exhibit) or marked temporarily (MFI).',
    courtroomTip: 'Keep your Court Book open to the exact tab page number and state clearly: "I seek to tender Tab 4."',
    translations: {
      ar: { native: 'مستند مُبرز / تقديم دليل للمحكمة', transliteration: 'Mustanad mubraz / Taqdim dalil', shortMeaning: 'Document formally admitted as court evidence' },
      zh: { native: '呈堂证物 / 正式提交证据', transliteration: 'Chengtang zhengwu', shortMeaning: 'Document formally entered into court evidence' },
      vi: { native: 'Vật chứng / Xuất trình chứng cứ', transliteration: 'Vat chung / Xuat trinh chung cu', shortMeaning: 'Document formally admitted into evidence' },
      pa: { native: 'ਸਬੂਤ ਦਸਤਾਵੇਜ਼ (ਐਗਜ਼ੀਬਿਟ) ਪੇਸ਼ ਕਰਨਾ', transliteration: 'Sabut dastavez pesh karna', shortMeaning: 'Document formally accepted as evidence' },
      hi: { native: 'प्रदर्श दस्तावेज़ (एग्ज़िबिट) प्रस्तुत करना', transliteration: 'Pradarsh dastavez prastut karna', shortMeaning: 'Document formally admitted as evidence' },
    },
  },
  {
    id: 'duty-lawyer',
    englishTerm: 'Duty Lawyer (Legal Aid / CLC)',
    category: 'People & Support',
    plainEnglish: 'A free lawyer rostered at court on the morning of your listing to give brief urgent advice or assist at a mention.',
    courtroomTip: 'Arrive 45 minutes early, register at the Duty Lawyer desk, and hand over your 1-page Mention Card.',
    translations: {
      ar: { native: 'محامي المناوبة المجاني في المحكمة', transliteration: 'Muhami al-munawaba al-majani', shortMeaning: 'Free on-duty court lawyer for urgent help' },
      zh: { native: '法庭免费值班律师', transliteration: 'Fating mianfei zhiban lushi', shortMeaning: 'Free rostered lawyer available at court' },
      vi: { native: 'Luật sư trực miễn phí tại tòa', transliteration: 'Luat su truc mien phi tai toa', shortMeaning: 'Free rostered lawyer at the courthouse' },
      pa: { native: 'ਅਦਾਲਤ ਵਿੱਚ ਮੁਫ਼ਤ ਡਿਊਟੀ ਵਕੀਲ', transliteration: 'Muft duty vakil', shortMeaning: 'Free rostered lawyer at court' },
      hi: { native: 'न्यायालय में नि:शुल्क ड्यूटी वकील', transliteration: 'Nishulk duty vakil', shortMeaning: 'Free rostered lawyer at court' },
    },
  },
  {
    id: 'mckenzie-friend',
    englishTerm: 'McKenzie Friend',
    category: 'People & Support',
    plainEnglish: 'A non-lawyer support person allowed (with the Judge’s permission) to sit beside you, take notes, and pass papers.',
    courtroomTip: 'Ask permission at the start of the hearing — they cannot speak to the Bench unless special leave is granted.',
    translations: {
      ar: { native: 'شخص داعم بجانب المتقاضي (ماكنزي فريند)', transliteration: 'Shakhs da’im (McKenzie Friend)', shortMeaning: 'Quiet support person beside you with court leave' },
      zh: { native: '麦肯齐之友（法庭协助陪同人）', transliteration: 'Maikenqi zhi you', shortMeaning: 'Non-lawyer support person taking notes beside you' },
      vi: { native: 'Người hỗ trợ tại bàn xử (McKenzie Friend)', transliteration: 'Nguoi ho tro McKenzie Friend', shortMeaning: 'Quiet support person assisting with papers' },
      pa: { native: 'ਅਦਾਲਤੀ ਸਹਾਇਕ ਵਿਅਕਤੀ (ਮੈਕੈਂਜ਼ੀ ਫ੍ਰੈਂਡ)', transliteration: 'Adalati sahayak (McKenzie Friend)', shortMeaning: 'Quiet support person with court permission' },
      hi: { native: 'न्यायालय सहायक व्यक्ति (मैकेंज़ी फ्रेंड)', transliteration: 'Nyayalaya sahayak (McKenzie Friend)', shortMeaning: 'Quiet support person beside you with leave' },
    },
  },
  {
    id: 'naati',
    englishTerm: 'NAATI Certified Interpreter',
    category: 'People & Support',
    plainEnglish: 'An officially accredited Australian interpreter qualified to interpret sworn courtroom testimony accurately and neutrally.',
    courtroomTip: 'Family or friends cannot interpret sworn evidence — book a NAATI interpreter via Registry 7–14 days early.',
    translations: {
      ar: { native: 'مترجم فوري معتمد من ناتي (NAATI)', transliteration: 'Mutarjim fawri mu’tamad NAATI', shortMeaning: 'Accredited neutral court interpreter' },
      zh: { native: 'NAATI 认证专业口译员', transliteration: 'NAATI renzheng kouyiyuan', shortMeaning: 'Accredited neutral Australian court interpreter' },
      vi: { native: 'Thông dịch viên chứng nhận NAATI', transliteration: 'Thong dich vien NAATI', shortMeaning: 'Accredited neutral court interpreter' },
      pa: { native: 'NAATI ਪ੍ਰਮਾਣਿਤ ਦੁਭਾਸ਼ੀਆ', transliteration: 'NAATI pramanit dubhashia', shortMeaning: 'Accredited neutral court interpreter' },
      hi: { native: 'NAATI प्रमाणित न्यायालय दुभाषिया', transliteration: 'NAATI pramanit dubhashiya', shortMeaning: 'Accredited neutral court interpreter' },
    },
  },
  {
    id: 'limitation',
    englishTerm: 'Statutory Limitation Period',
    category: 'Procedure',
    plainEnglish: 'The strict legal time limit to file your claim or appeal — missing it can permanently bar your case.',
    courtroomTip: 'Fair Work dismissal is strictly 21 days; appeals are often 14–28 days; FLA property is 12 months / 2 years.',
    translations: {
      ar: { native: 'مدة التقادم القانونية (المهلة الإلزامية)', transliteration: 'Muddat al-taqadum al-qanuniya', shortMeaning: 'Strict legal deadline to start a case or appeal' },
      zh: { native: '法定诉讼时效（截止期限）', transliteration: 'Fading susong shixiao', shortMeaning: 'Strict statutory time limit to file a claim' },
      vi: { native: 'Thời hiệu khởi kiện theo luật định', transliteration: 'Thoi hieu khoi kien', shortMeaning: 'Strict legal deadline to file a claim or appeal' },
      pa: { native: 'ਕਾਨੂੰਨੀ ਸਮਾਂ ਸੀਮਾ (ਲਿਮਿਟੇਸ਼ਨ ਪੀਰੀਅਡ)', transliteration: 'Kanuni sama seema', shortMeaning: 'Strict legal deadline to file your case' },
      hi: { native: 'वैधानिक समय सीमा (परिसीमा अवधि)', transliteration: 'Vaidhanik samay seema', shortMeaning: 'Strict statutory deadline to file a claim' },
    },
  },
];
