// Global Constants
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxadKd9ovf-ZELcONxC18QIsBmYHguRCHXM8_XUrpX6QDoWJTSw5rH1nUjstzskMtId/exec';

// Utility functions
function showLoader() {
    const loader = document.getElementById('loader');
    if(loader) loader.classList.add('active');
}

function hideLoader() {
    const loader = document.getElementById('loader');
    if(loader) loader.classList.remove('active');
}

function logout() {
    sessionStorage.removeItem('authUser');
    window.location.href = 'index.html';
}

// -----------------------------------------------------------------------------
// API CALL FUNCTION
// -----------------------------------------------------------------------------
async function callGAS(payload) {
    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            body: JSON.stringify(payload),
            // Use text/plain to avoid CORS preflight issues with Google Apps Script
            headers: {
                "Content-Type": "text/plain;charset=utf-8",
            }
        });
        return await response.json();
    } catch (error) {
        console.error("API Error:", error);
        return { success: false, message: "حدث خطأ في الاتصال بقاعدة البيانات." };
    }
}

// -----------------------------------------------------------------------------
// LOGIN PAGE LOGIC
// -----------------------------------------------------------------------------
if (document.querySelector('.tabs-container')) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Student Login
    document.getElementById('studentLoginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        showLoader();
        const username = document.getElementById('studentUsername').value;
        const password = document.getElementById('studentPassword').value;

        const res = await callGAS({ action: 'login', username, password, role: 'student' });
        hideLoader();

        if (res.success) {
            sessionStorage.setItem('authUser', JSON.stringify(res.user));
            window.location.href = 'student.html';
        } else {
            alert(res.message);
        }
    });

    // Teacher Login
    document.getElementById('teacherLoginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        showLoader();
        const username = document.getElementById('teacherUsername').value;
        const password = document.getElementById('teacherPassword').value;

        const res = await callGAS({ action: 'login', username, password, role: 'teacher' });
        hideLoader();

        if (res.success) {
            sessionStorage.setItem('authUser', JSON.stringify(res.user));
            window.location.href = 'teacher.html';
        } else {
            alert(res.message);
        }
    });
}

// -----------------------------------------------------------------------------
// TEACHER DASHBOARD LOGIC
// -----------------------------------------------------------------------------
function loadTeacherDashboard() {
    showLoader();
    callGAS({ action: 'getResults' }).then(res => {
        hideLoader();
        const tbody = document.getElementById('studentsTableBody');
        if (!tbody) return;
        
        if (res.success && res.results && res.results.length > 0) {
            let html = '';
            // Reverse to show latest first
            res.results.reverse().forEach(r => {
                const percentage = (r.score / r.total) * 100;
                const status = percentage >= 50 ? '<span class="badge badge-success">ناجح</span>' : '<span class="badge badge-warning">راسب</span>';
                
                // Try to format date
                let dateStr = r.date;
                try {
                    dateStr = new Date(r.date).toLocaleDateString('ar-EG');
                } catch(e){}

                html += `
                    <tr>
                        <td>${r.studentId}</td>
                        <td>${r.studentName}</td>
                        <td>${r.examId} <br><small style="color:var(--text-muted);">${dateStr}</small></td>
                        <td dir="ltr">${r.score} / ${r.total}</td>
                        <td>${status}</td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
        } else {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">لا يوجد نتائج للطلاب حتى الآن.</td></tr>`;
        }
    });
}

let questionCounter = 0;

function showExamCreator() {
    document.getElementById('studentsSection').style.display = 'none';
    document.getElementById('examCreatorSection').style.display = 'block';
}

function hideExamCreator() {
    document.getElementById('examCreatorSection').style.display = 'none';
    document.getElementById('studentsSection').style.display = 'block';
}

function updateOptionsCount(id) {
    const count = parseInt(document.getElementById(`q${id}_optionsCount`).value);
    
    // Show/Hide inputs
    const wrapperC = document.getElementById(`q${id}_optC_wrapper`);
    const wrapperD = document.getElementById(`q${id}_optD_wrapper`);
    
    if(wrapperC) wrapperC.style.display = count >= 3 ? 'block' : 'none';
    if(wrapperD) wrapperD.style.display = count >= 4 ? 'block' : 'none';

    // Update correct answer dropdown options
    const correctSelect = document.getElementById(`q${id}_correct`);
    if(!correctSelect) return;
    
    const currentValue = correctSelect.value;
    
    let optionsHtml = `
        <option value="A">الخيار (A)</option>
        <option value="B">الخيار (B)</option>
    `;
    if(count >= 3) optionsHtml += `<option value="C">الخيار (C)</option>`;
    if(count >= 4) optionsHtml += `<option value="D">الخيار (D)</option>`;
    
    correctSelect.innerHTML = optionsHtml;
    // Restore previous value if still valid
    const validOptions = ['A','B','C','D'].slice(0, count);
    if(validOptions.includes(currentValue)) {
        correctSelect.value = currentValue;
    }
}

function addQuestion() {
    questionCounter++;
    const container = document.getElementById('questionsContainer');
    if (!container) return;

    const qHtml = `
        <div class="question-item" id="q${questionCounter}">
            <button type="button" class="remove-question" onclick="removeQuestion(${questionCounter})" title="حذف السؤال"><i class="fa-solid fa-trash"></i></button>
            <div class="form-group">
                <label class="form-label">السؤال ${questionCounter}</label>
                <input type="text" class="form-control" id="q${questionCounter}_title" placeholder="اكتب نص السؤال هنا" required>
            </div>
            
            <div class="options-grid">
                <div class="form-group" style="grid-column: span 2;">
                    <label class="form-label" style="color: var(--primary);">عدد الاختيارات المتاحة لهذا السؤال</label>
                    <select class="form-control" id="q${questionCounter}_optionsCount" onchange="updateOptionsCount(${questionCounter})">
                        <option value="2">2 (أ ، ب)</option>
                        <option value="3">3 (أ ، ب ، ج)</option>
                        <option value="4" selected>4 (أ ، ب ، ج ، د)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">الخيار (A)</label>
                    <input type="text" class="form-control" id="q${questionCounter}_optA" placeholder="الخيار الأول" required>
                </div>
                <div class="form-group">
                    <label class="form-label">الخيار (B)</label>
                    <input type="text" class="form-control" id="q${questionCounter}_optB" placeholder="الخيار الثاني" required>
                </div>
                <div class="form-group" id="q${questionCounter}_optC_wrapper">
                    <label class="form-label">الخيار (C)</label>
                    <input type="text" class="form-control" id="q${questionCounter}_optC" placeholder="الخيار الثالث">
                </div>
                <div class="form-group" id="q${questionCounter}_optD_wrapper">
                    <label class="form-label">الخيار (D)</label>
                    <input type="text" class="form-control" id="q${questionCounter}_optD" placeholder="الخيار الرابع">
                </div>
            </div>

            <div class="options-grid">
                <div class="form-group">
                    <label class="form-label" style="color: var(--secondary);">الإجابة الصحيحة</label>
                    <select class="form-control" id="q${questionCounter}_correct" required>
                        <option value="A">الخيار (A)</option>
                        <option value="B">الخيار (B)</option>
                        <option value="C">الخيار (C)</option>
                        <option value="D">الخيار (D)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" style="color: var(--primary);">درجة السؤال</label>
                    <input type="number" class="form-control" id="q${questionCounter}_points" value="1" min="1" required>
                </div>
            </div>
        </div>
    `;
    container.insertAdjacentHTML('beforeend', qHtml);
}

function removeQuestion(id) {
    const q = document.getElementById(`q${id}`);
    if (q) q.remove();
}

// Handle Teacher Exam Submit
document.getElementById('createExamForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const user = JSON.parse(sessionStorage.getItem('authUser'));
    const title = document.getElementById('examTitle').value;
    
    // Gather questions
    const questions = [];
    const questionItems = document.querySelectorAll('.question-item');
    
    if(questionItems.length === 0) {
        alert("الرجاء إضافة سؤال واحد على الأقل.");
        return;
    }

    questionItems.forEach(item => {
        const id = item.id.replace('q', '');
        const count = parseInt(document.getElementById(`q${id}_optionsCount`).value);
        questions.push({
            id: id,
            title: document.getElementById(`q${id}_title`).value,
            options: {
                A: document.getElementById(`q${id}_optA`).value,
                B: document.getElementById(`q${id}_optB`).value,
                C: count >= 3 ? document.getElementById(`q${id}_optC`).value : null,
                D: count >= 4 ? document.getElementById(`q${id}_optD`).value : null
            },
            correct: document.getElementById(`q${id}_correct`).value,
            points: parseInt(document.getElementById(`q${id}_points`).value)
        });
    });

    showLoader();
    
    const res = await callGAS({
        action: 'saveExam',
        examData: {
            title: title,
            questions: questions,
            teacherName: user.name
        }
    });
    
    hideLoader();

    if(res.success) {
        alert('تم حفظ الاختبار بنجاح!');
        document.getElementById('createExamForm').reset();
        document.getElementById('questionsContainer').innerHTML = '';
        questionCounter = 0;
        addQuestion();
        hideExamCreator();
    } else {
        alert(res.message);
    }
});


// -----------------------------------------------------------------------------
// STUDENT EXAM LOGIC
// -----------------------------------------------------------------------------
let currentExamData = null;

async function loadStudentDashboard() {
    const container = document.getElementById('studentQuestionsContainer');
    if (!container) return;

    showLoader();
    const res = await callGAS({ action: 'getExams' });
    hideLoader();

    if (res.success && res.exams && res.exams.length > 0) {
        // Load the latest exam
        const latestExam = res.exams[res.exams.length - 1];
        currentExamData = latestExam.questions;
        
        document.getElementById('examTitleDisplay').innerText = latestExam.title;
        document.getElementById('questionsCount').innerText = currentExamData.length;
        document.getElementById('totalMarks').innerText = currentExamData.reduce((sum, q) => sum + q.points, 0);

        let html = '';
        currentExamData.forEach((q, index) => {
            html += `
                <div class="student-question">
                    <div class="student-question-title">${index + 1}. ${q.title} <span class="badge badge-warning" style="float:left;">${q.points} درجات</span></div>
                    
                    <label class="student-option">
                        <input type="radio" name="ans_${q.id}" value="A" required> ${q.options.A}
                    </label>
                    <label class="student-option">
                        <input type="radio" name="ans_${q.id}" value="B"> ${q.options.B}
                    </label>
                    ${q.options.C ? `<label class="student-option"><input type="radio" name="ans_${q.id}" value="C"> ${q.options.C}</label>` : ''}
                    ${q.options.D ? `<label class="student-option"><input type="radio" name="ans_${q.id}" value="D"> ${q.options.D}</label>` : ''}
                </div>
            `;
        });

        container.innerHTML = html;
        
        // Save current exam ID in global variable for submission
        window.currentExamId = latestExam.id;
    } else {
        container.innerHTML = '<div class="text-center" style="padding: 2rem;">لا يوجد اختبارات متاحة حالياً.</div>';
        document.getElementById('studentExamForm').querySelector('button[type="submit"]').style.display = 'none';
    }
}

// Handle Student Exam Submit
document.getElementById('studentExamForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const user = JSON.parse(sessionStorage.getItem('authUser'));
    if(!currentExamData) return;

    let score = 0;
    let total = 0;

    // Calculate score
    currentExamData.forEach(q => {
        total += q.points;
        const selected = document.querySelector(`input[name="ans_${q.id}"]:checked`);
        if(selected && selected.value === q.correct) {
            score += q.points;
        }
    });

    showLoader();
    
    // Send to GAS
    const res = await callGAS({
        action: 'saveStudentResult',
        resultData: {
            studentId: user.username,
            studentName: user.name,
            examId: window.currentExamId || "EXM_UNKNOWN",
            score: score,
            total: total
        }
    });
    
    hideLoader();

    if(res.success) {
        alert(`تم تسليم الإجابات بنجاح! نتيجتك: ${score} من ${total}`);
        window.location.href = 'index.html'; // back to login
    } else {
        alert(res.message);
    }
});
