// ==============================================================================
// GOOGLE APPS SCRIPT CODE (BACKEND)
// Instructions:
// 1. Go to your Google Sheet -> Extensions -> Apps Script.
// 2. Paste this code.
// 3. **IMPORTANT**: Select the function `setupDatabase` from the dropdown at the top and click "Run".
//    (This will automatically create the required sheets and columns for you).
// 4. Click Deploy -> New Deployment -> Select "Web App".
//    - Execute as: "Me"
//    - Who has access: "Anyone"
// 5. Copy the Web App URL and paste it in your main.js file.
// ==============================================================================

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // تعريف الجداول والأعمدة المطلوبة
  const requiredSheets = {
    'Teachers': ['Username', 'Password', 'Name'],
    'Students': ['Username', 'Password', 'Name'],
    'Exams': ['ExamID', 'Title', 'QuestionsJSON', 'CreatedBy', 'Date'],
    'Results': ['StudentID', 'StudentName', 'ExamID', 'Score', 'Total', 'Date']
  };

  // إنشاء الجداول إذا لم تكن موجودة
  for (let sheetName in requiredSheets) {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      // إضافة أسماء الأعمدة
      sheet.appendRow(requiredSheets[sheetName]);
      // جعل أسماء الأعمدة بخط عريض
      sheet.getRange(1, 1, 1, requiredSheets[sheetName].length).setFontWeight("bold");
    }
  }
  
  // حذف الورقة الافتراضية "Sheet1" أو "ورقة1" إن وجدت وكانت فارغة لتنظيف الملف
  const defaultSheet1 = ss.getSheetByName('Sheet1');
  const defaultSheet2 = ss.getSheetByName('ورقة1');
  if (defaultSheet1 && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet1);
  if (defaultSheet2 && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet2);
}

function doGet(e) {
  const action = e.parameter.action;
  
  if (action === 'getStudents') {
    return ContentService.createTextOutput(JSON.stringify(getStudents()))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  return ContentService.createTextOutput("System Online. Database is ready.").setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  let response = { success: false, message: "Unknown action" };
  
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;

    if (action === 'login') {
      response = handleLogin(data.username, data.password, data.role);
    } 
    else if (action === 'saveExam') {
      response = saveExam(data.examData);
    }
    else if (action === 'saveStudentResult') {
      response = saveStudentResult(data.resultData);
    }
  } catch (error) {
    response = { success: false, message: error.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==========================================
// Handlers
// ==========================================

function handleLogin(username, password, role) {
  const sheetName = role === 'teacher' ? 'Teachers' : 'Students';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) return { success: false, message: `Sheet '${sheetName}' not found. Please run setupDatabase() first.` };
  
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == username && data[i][1] == password) {
      return { success: true, user: { username: data[i][0], name: data[i][2], role: role } };
    }
  }
  return { success: false, message: "اسم المستخدم أو كلمة المرور غير صحيحة" };
}

function getStudents() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  let students = [];
  for (let i = 1; i < data.length; i++) {
    students.push({ username: data[i][0], name: data[i][2] });
  }
  return students;
}

function saveExam(examData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Exams');
  if (!sheet) return { success: false, message: "Exams sheet not found." };
  
  const examId = 'EXM_' + new Date().getTime();
  sheet.appendRow([examId, examData.title, JSON.stringify(examData.questions), examData.teacherName, new Date()]);
  
  return { success: true, message: "تم حفظ الاختبار بنجاح", examId: examId };
}

function saveStudentResult(resultData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Results');
  if (!sheet) return { success: false, message: "Results sheet not found." };
  
  sheet.appendRow([
    resultData.studentId, 
    resultData.studentName, 
    resultData.examId, 
    resultData.score, 
    resultData.total, 
    new Date()
  ]);
  
  return { success: true, message: "تم حفظ النتيجة بنجاح" };
}
